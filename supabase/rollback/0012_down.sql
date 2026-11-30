-- Rollback of 0012_airtable_gate.sql. Drops the approvals table (export it first) and restores the ungated queue of 0010.
-- After this, crm_submit queues every contact / organisation / submission for Airtable again: keep
-- CRM_SYNC_AIRTABLE_ENABLED off.

drop view if exists public.crm_public_metrics;
drop view if exists public.crm_airtable_organizations;
drop view if exists public.crm_airtable_contacts;
drop function if exists public.crm_airtable_revoke(uuid, text);
drop function if exists public.crm_airtable_approve(uuid, text, text);
drop function if exists public.crm_airtable_requeue(text, uuid);

create or replace function public.crm_queue_sync(p_type text, p_id uuid, p_destination text) returns void
language sql security definer set search_path = public as $$
  insert into public.external_sync_status (record_type, record_id, destination)
  values (p_type, p_id, p_destination)
  on conflict (record_type, record_id, destination)
  do update set sync_status = 'pending', attempts = 0, last_error = null
$$;

drop function if exists public.crm_airtable_allowed(text, uuid);
drop table if exists public.airtable_contact_approvals;
