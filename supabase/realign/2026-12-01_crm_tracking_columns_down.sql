-- Rollback of 2026-12-01_crm_tracking_columns.sql: drops ONLY the columns, checks and indexes added there.
-- DESTRUCTIVE for the sync/welcome tracking data: export first, run only on explicit approval.
do $$
declare t text;
begin
  foreach t in array array['corporate_innovation_requests','startup_acceleration_requests','giveback_requests','job_applications'] loop
    execute format('drop index if exists public.%I', t || '_idempotency_key');
    execute format('alter table public.%I
      drop constraint if exists %I, drop constraint if exists %I,
      drop column if exists idempotency_key, drop column if exists brevo_contact_id, drop column if exists brevo_sync_status,
      drop column if exists brevo_sync_attempts, drop column if exists brevo_sync_error, drop column if exists brevo_synced_at,
      drop column if exists welcome_status, drop column if exists welcome_template_id, drop column if exists welcome_message_id,
      drop column if exists welcome_claimed_at, drop column if exists welcome_sent_at, drop column if exists welcome_attempts,
      drop column if exists welcome_error, drop column if exists next_retry_at, drop column if exists is_test',
      t, t || '_brevo_sync_status_check', t || '_welcome_status_check');
  end loop;
end $$;
drop index if exists public.newsletter_subscribers_email_lower_key;
drop index if exists public.newsletter_subscribers_airtable_record_id_key;
alter table public.newsletter_subscribers
  drop constraint if exists newsletter_subscribers_airtable_sync_status_check,
  drop constraint if exists newsletter_subscribers_welcome_status_check,
  drop column if exists airtable_record_id, drop column if exists airtable_sync_status, drop column if exists airtable_sync_attempts,
  drop column if exists airtable_sync_error, drop column if exists airtable_synced_at, drop column if exists confirmation_sent_at,
  drop column if exists confirmation_attempts, drop column if exists welcome_status, drop column if exists welcome_template_id,
  drop column if exists welcome_message_id, drop column if exists welcome_claimed_at, drop column if exists welcome_sent_at,
  drop column if exists welcome_attempts, drop column if exists welcome_error, drop column if exists next_retry_at,
  drop column if exists is_test;
