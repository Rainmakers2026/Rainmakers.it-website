-- Rainmakers.it — CRM architecture of 2026-12-01 ("RAINMAKERS CRM INTEGRATIONS AND AUTOMATIONS OVERVIEW").
-- Approved by the team on 2026-12-01. ADDITIVE ONLY: columns, checks and indexes on the five tables that the site
-- writes to (empty when applied). Nothing is dropped or renamed. Re-runnable (IF NOT EXISTS everywhere).
--
--   corporate_innovation_requests / startup_acceleration_requests / giveback_requests / job_applications
--     + idempotency_key (unique): the same form submission (double click, retry) is stored once
--     + Brevo sync state (contact id, status, attempts, error, date)
--     + welcome email state (claimed → sent / error / blocked, Brevo message id, template, attempts)
--     + next_retry_at (backoff of the retry job), is_test (Preview submissions)
--   newsletter_subscribers (Gocce di Innovazione)
--     + Airtable sync state (it had Brevo columns only), welcome email state, confirmation email state,
--       next_retry_at, is_test, case-insensitive unique email
--
-- Rollback: supabase/realign/2026-12-01_crm_tracking_columns_down.sql (drops only these columns).

do $$
declare t text;
begin
  foreach t in array array['corporate_innovation_requests','startup_acceleration_requests','giveback_requests','job_applications'] loop
    execute format('alter table public.%I
      add column if not exists idempotency_key uuid,
      add column if not exists brevo_contact_id bigint,
      add column if not exists brevo_sync_status text not null default %L,
      add column if not exists brevo_sync_attempts integer not null default 0,
      add column if not exists brevo_sync_error text,
      add column if not exists brevo_synced_at timestamptz,
      add column if not exists welcome_status text not null default %L,
      add column if not exists welcome_template_id integer,
      add column if not exists welcome_message_id text,
      add column if not exists welcome_claimed_at timestamptz,
      add column if not exists welcome_sent_at timestamptz,
      add column if not exists welcome_attempts integer not null default 0,
      add column if not exists welcome_error text,
      add column if not exists next_retry_at timestamptz,
      add column if not exists is_test boolean not null default false', t, 'PENDING', 'PENDING');
    execute format('create unique index if not exists %I on public.%I (idempotency_key) where idempotency_key is not null', t || '_idempotency_key', t);
    if not exists (select 1 from pg_constraint where conname = t || '_brevo_sync_status_check') then
      execute format('alter table public.%I add constraint %I check (brevo_sync_status in (''PENDING'',''SYNCED'',''ERROR'',''SKIPPED''))', t, t || '_brevo_sync_status_check');
    end if;
    if not exists (select 1 from pg_constraint where conname = t || '_welcome_status_check') then
      execute format('alter table public.%I add constraint %I check (welcome_status in (''PENDING'',''SENDING'',''SENT'',''ERROR'',''BLOCKED'',''SKIPPED'',''SIMULATED''))', t, t || '_welcome_status_check');
    end if;
  end loop;
end $$;

alter table public.newsletter_subscribers
  add column if not exists airtable_record_id text,
  add column if not exists airtable_sync_status text not null default 'PENDING',
  add column if not exists airtable_sync_attempts integer not null default 0,
  add column if not exists airtable_sync_error text,
  add column if not exists airtable_synced_at timestamptz,
  add column if not exists confirmation_sent_at timestamptz,
  add column if not exists confirmation_attempts integer not null default 0,
  add column if not exists welcome_status text not null default 'PENDING',
  add column if not exists welcome_template_id integer,
  add column if not exists welcome_message_id text,
  add column if not exists welcome_claimed_at timestamptz,
  add column if not exists welcome_sent_at timestamptz,
  add column if not exists welcome_attempts integer not null default 0,
  add column if not exists welcome_error text,
  add column if not exists next_retry_at timestamptz,
  add column if not exists is_test boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'newsletter_subscribers_airtable_sync_status_check') then
    alter table public.newsletter_subscribers add constraint newsletter_subscribers_airtable_sync_status_check
      check (airtable_sync_status in ('PENDING','SYNCED','ERROR','SKIPPED'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'newsletter_subscribers_welcome_status_check') then
    alter table public.newsletter_subscribers add constraint newsletter_subscribers_welcome_status_check
      check (welcome_status in ('PENDING','SENDING','SENT','ERROR','BLOCKED','SKIPPED','SIMULATED'));
  end if;
end $$;

create unique index if not exists newsletter_subscribers_email_lower_key on public.newsletter_subscribers (lower(email));
create unique index if not exists newsletter_subscribers_airtable_record_id_key on public.newsletter_subscribers (airtable_record_id) where airtable_record_id is not null;
