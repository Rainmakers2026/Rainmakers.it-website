-- Rainmakers.it — 0012: Airtable "Rainmakers OS" receives ONLY public metrics and manually approved contacts (2026-11-26)
--
-- Additive and re-runnable. Requires 0010. Rollback: supabase/rollback/0012_down.sql. Tests: supabase/tests/0012_airtable_gate.sql
--
-- Before 0012, crm_submit / confirm / unsubscribe queued EVERY contact, organisation, submission and newsletter
-- subscription for Airtable. From now on:
--   • nothing personal is queued for Airtable unless a team member approved that contact (airtable_contact_approvals);
--   • form submissions (free-text messages, answers, documents) and newsletter subscriptions (consent data) are never
--     queued for Airtable: they stay in Supabase;
--   • an approved contact carries only: name, email, job title, language, player type, primary organisation, first
--     source form, dates (view crm_airtable_contacts; no phone, no message, no UTM);
--   • an organisation is sent only while it is the primary organisation of an approved contact (crm_airtable_organizations);
--   • public metrics are aggregates without any personal field (view crm_public_metrics);
--   • revoking an approval re-queues the contact (and its organisation) so the worker REMOVES the Airtable record.
-- Supabase stays the source of truth. Nothing is sent until CRM_SYNC_AIRTABLE_ENABLED=1 (lib/crm/sync.ts).

-- ─────────────────────────────────────────────────────────────
-- Manual approvals
-- ─────────────────────────────────────────────────────────────
create table if not exists public.airtable_contact_approvals (
  contact_id   uuid primary key references public.contacts(id) on delete cascade,
  approved_at  timestamptz not null default now(),
  approved_by  text not null check (char_length(approved_by) between 3 and 254),
  note         text check (char_length(note) <= 300),
  revoked_at   timestamptz,
  revoked_by   text check (char_length(revoked_by) <= 254)
);
alter table public.airtable_contact_approvals enable row level security;
revoke all on public.airtable_contact_approvals from anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- What may be sent to Airtable
-- ─────────────────────────────────────────────────────────────
create or replace function public.crm_airtable_allowed(p_type text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case p_type
    when 'contact' then exists (
      select 1 from public.airtable_contact_approvals a where a.contact_id = p_id and a.revoked_at is null)
    when 'organization' then exists (
      select 1 from public.contact_organizations co
      join public.airtable_contact_approvals a on a.contact_id = co.contact_id and a.revoked_at is null
      where co.organization_id = p_id and co.is_primary)
    else false   -- form_submission, newsletter_subscription, contact_organization: never
  end
$$;

-- Same signature as 0010: every caller (crm_submit, confirm, unsubscribe…) now goes through the gate
create or replace function public.crm_queue_sync(p_type text, p_id uuid, p_destination text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_destination = 'airtable' and not public.crm_airtable_allowed(p_type, p_id) then
    return;
  end if;
  insert into public.external_sync_status (record_type, record_id, destination)
  values (p_type, p_id, p_destination)
  on conflict (record_type, record_id, destination)
  do update set sync_status = 'pending', attempts = 0, last_error = null;
end $$;

-- Queue without the gate: used only by revoke, so the worker can delete what was sent
create or replace function public.crm_airtable_requeue(p_type text, p_id uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.external_sync_status (record_type, record_id, destination)
  values (p_type, p_id, 'airtable')
  on conflict (record_type, record_id, destination)
  do update set sync_status = 'pending', attempts = 0, last_error = null
$$;

-- crm_airtable_approve(contact, approved_by, note) → { action: 'approved' }
create or replace function public.crm_airtable_approve(p_contact uuid, p_by text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  if not exists (select 1 from public.contacts where id = p_contact) then
    raise exception 'contact_not_found' using errcode = 'P0002';
  end if;
  if coalesce(trim(p_by), '') = '' then raise exception 'approved_by_required' using errcode = '22023'; end if;
  insert into public.airtable_contact_approvals (contact_id, approved_by, note)
  values (p_contact, trim(p_by), nullif(trim(p_note), ''))
  on conflict (contact_id) do update
    set approved_at = now(), approved_by = excluded.approved_by, note = excluded.note, revoked_at = null, revoked_by = null;
  perform public.crm_queue_sync('contact', p_contact, 'airtable');
  for v_org in select organization_id from public.contact_organizations where contact_id = p_contact and is_primary loop
    perform public.crm_queue_sync('organization', v_org, 'airtable');
  end loop;
  return jsonb_build_object('action', 'approved');
end $$;

-- crm_airtable_revoke(contact, revoked_by) → { action: 'revoked' | 'not_approved' }
create or replace function public.crm_airtable_revoke(p_contact uuid, p_by text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  update public.airtable_contact_approvals
     set revoked_at = now(), revoked_by = nullif(trim(p_by), '')
   where contact_id = p_contact and revoked_at is null;
  if not found then return jsonb_build_object('action', 'not_approved'); end if;
  perform public.crm_airtable_requeue('contact', p_contact);
  for v_org in select organization_id from public.contact_organizations where contact_id = p_contact and is_primary loop
    perform public.crm_airtable_requeue('organization', v_org);
  end loop;
  return jsonb_build_object('action', 'revoked');
end $$;

-- ─────────────────────────────────────────────────────────────
-- Projections read by the worker (service_role only)
-- ─────────────────────────────────────────────────────────────
create or replace view public.crm_airtable_contacts with (security_invoker = true) as
select
  c.id,
  c.email,
  c.first_name,
  c.last_name,
  c.job_title,
  c.language,
  co.player_type,
  co.organization_id,
  c.first_form_id,
  c.created_at,
  a.approved_at
from public.contacts c
join public.airtable_contact_approvals a on a.contact_id = c.id and a.revoked_at is null
left join public.contact_organizations co on co.contact_id = c.id and co.is_primary;

create or replace view public.crm_airtable_organizations with (security_invoker = true) as
select
  o.id,
  o.name,
  o.website,
  o.industry,
  o.country,
  o.city,
  coalesce((select array_agg(pt.player_type order by pt.player_type)
              from public.organization_player_types pt where pt.organization_id = o.id), '{}') as player_types
from public.organizations o
where public.crm_airtable_allowed('organization', o.id);

-- Aggregates only: no id, email, name, organisation name, city or free text. One row per month × dimension set.
create or replace view public.crm_public_metrics with (security_invoker = true) as
with sub as (
  select to_char(s.submitted_at at time zone 'Europe/Rome', 'YYYY-MM') as month, s.form_type, s.area, s.player_type,
         o.industry, o.country, s.contact_id, s.organization_id
  from public.form_submissions s
  left join public.organizations o on o.id = s.organization_id
), news as (
  select to_char(n.confirmed_at at time zone 'Europe/Rome', 'YYYY-MM') as month, n.language
  from public.newsletter_subscriptions n
  where n.status = 'subscribed' and n.confirmed_at is not null
), metrics as (
  select 'form_submissions'::text as metric, month, form_type, area, player_type, industry, country, null::text as language,
         count(*)::int as submissions, count(distinct contact_id)::int as contacts, count(distinct organization_id)::int as organizations
  from sub group by month, form_type, area, player_type, industry, country
  union all
  select 'newsletter_subscribed', month, null, null, null, null, null, language, 0, count(*)::int, 0
  from news group by month, language
)
select md5(concat_ws('|', metric, month, coalesce(form_type, '-'), coalesce(area, '-'), coalesce(player_type, '-'),
                     coalesce(industry, '-'), coalesce(country, '-'), coalesce(language, '-'))) as metric_key,
       metric, month, form_type, area, player_type, industry, country, language, submissions, contacts, organizations
from metrics;

revoke all on public.crm_airtable_contacts, public.crm_airtable_organizations, public.crm_public_metrics from anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Rows queued before 0012 that are not allowed any more: never sent
-- ─────────────────────────────────────────────────────────────
update public.external_sync_status
   set sync_status = 'skipped', last_error = 'not_approved'
 where destination = 'airtable'
   and sync_status in ('pending', 'failed')
   and external_id is null
   and not public.crm_airtable_allowed(record_type, record_id);

-- ─────────────────────────────────────────────────────────────
-- Execute rights: service_role only
-- ─────────────────────────────────────────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'crm_airtable_allowed(text, uuid)', 'crm_queue_sync(text, uuid, text)', 'crm_airtable_requeue(text, uuid)',
    'crm_airtable_approve(uuid, text, text)', 'crm_airtable_revoke(uuid, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute format('grant execute on function public.%s to service_role', f);
    end if;
  end loop;
end $$;
