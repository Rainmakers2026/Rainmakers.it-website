# Supabase — pre-check of the three realign SQL files (2026-12-08, read-only)

Project `wxdocfsqonmhkmhokfhf` (Rainmakers, never Italian Rainforest `qwdajoztlpisrzieziup`). Checked with the
read-only MCP; nothing was written. No secret values in this file.

## Remote state found

| Item | State |
|---|---|
| `public` tables | only the 5 CRM tables: `corporate_innovation_requests`, `startup_acceleration_requests`, `giveback_requests`, `job_applications`, `newsletter_subscribers` |
| Rows | **0 in all five**; `storage.objects` = 0 |
| RLS | on for all five, **0 policies**, no grants to `anon` / `authenticated` (only the service key writes) |
| Triggers | none on the five tables (no webhook / loop risk) |
| Migration history | `0001`–`0004` registered; `0005`+ not registered; no `archive_*` schema |
| Extensions | `supabase_vault` 0.3.1 installed; `pg_cron`, `pg_net` NOT installed |
| Buckets | `join-documents` (private, 4 MB, PDF) — the only one used by the code; `candidate-cvs` (MIME `cv/pdf`, wrong) and `startup-pitch-decks` unused |
| Legacy functions | `submit_lead`, `submit_contact`, `submit_join_application`, `submit_community_request`, `rm_upsert_person` (point to missing tables, not called) |

Existing columns per table (snapshot, for rollback reference):

- 4 request tables: `id uuid pk`, `created_at`, `source` (default `RAINMAKERS WEBSITE`), `locale` (it/en check), `first_name`,
  `last_name`, `email NOT NULL`, `phone`, form fields (corporate: company_name, website, role, industry,
  innovation_challenge · startup: company_name, website, industry, startup_stage, description, pitch_url,
  pitch_storage_path · giveback: company_name, website, role, skills, interests, availability, contribution · jobs:
  linkedin_url, role, message, cv_storage_path), `privacy_acknowledged`, `privacy_notice_version`,
  `privacy_acknowledged_at`, `form_payload jsonb` (object check), `airtable_record_id` (unique), `airtable_sync_status`
  (check PENDING/SYNCED/ERROR), `airtable_synced_at`, `airtable_sync_error`, `airtable_sync_attempts`; index `*_sync_idx`.
- `newsletter_subscribers`: `id`, `created_at`, `updated_at`, `source`, `newsletter_name` (GOCCE), `locale`, `first_name`,
  `last_name`, `email` (non-empty check, index `newsletter_subscribers_email_idx`), `newsletter_consent` (must be true),
  `newsletter_consent_at`, `newsletter_consent_version`, `privacy_notice_version`, `subscription_status`
  (PENDING/SUBSCRIBED/UNSUBSCRIBED/BLOCKED), `double_opt_in_confirmed`, `double_opt_in_confirmed_at`, `unsubscribed_at`,
  `brevo_contact_id` (unique), `brevo_sync_status` (PENDING/SYNCED/ERROR), `brevo_synced_at`, `brevo_sync_error`,
  `brevo_sync_attempts`.

## Analysis of the three files

| | 1 · `2026-12-01_crm_tracking_columns.sql` | 2 · `2026-12-02_crm_master_transfer.sql` | 3 · `2026-12-02_preview_scheduler.sql` |
|---|---|---|---|
| Does | adds idempotency, Brevo, welcome, retry, `is_test` columns (4 request tables) and Airtable / welcome / confirmation / retry / `is_test` columns (newsletter); 2 checks per table; unique indexes `idempotency_key`, `lower(email)`, newsletter `airtable_record_id` | adds `master_record_id`, `master_transferred_at`, `staging_deleted_at` to the 3 player tables (not HR, not newsletter) | installs pg_cron + pg_net, creates `rm_preview_call(path)` (SECURITY DEFINER, reads the Vault secret, revoked from public/anon/authenticated), schedules `crm-sync` every 15 min and `crm-master` hourly on the Preview alias |
| Depends on | nothing | file 1 | file 1 (columns used by the jobs), Vault secret `rm_preview_cron_secret` created first |
| Idempotent | yes (`IF NOT EXISTS`, constraint guarded) | yes | yes (`create or replace`, `cron.schedule` replaces a job with the same name) |
| Destructive | no (no drop / rename / update / delete) | no | no |
| RLS / grants | unchanged (no policy, no grant) | unchanged | only a revoke on the new function |
| Data risk | none: tables empty; new NOT NULL columns have defaults; the `lower(email)` unique index cannot fail (0 rows, 0 duplicates) | none | none on data; outgoing HTTP calls only to the Preview alias with the Bearer secret |
| Code compatibility | the code writes only PENDING / SYNCED / ERROR in the existing Airtable / Brevo checks; duplicates detected through `idempotency_key` (409 / 23505) | used by `lib/pipeline/master.ts` and `process.ts` (`staging_deleted_at` stops any re-sync) | calls the two routes that already answer 401 without the secret |
| Rollback | `2026-12-01_crm_tracking_columns_down.sql` (drops only these columns — export first) | `2026-12-02_crm_master_transfer_down.sql` | `select cron.unschedule('rm-preview-crm-sync'); select cron.unschedule('rm-preview-crm-master');` then optionally `drop function public.rm_preview_call(text);` |

## Backup and the Tobia checklist (2026-11-26)

- No local backup exists (`C:\Users\charl\rainmakers-backups` absent). With 0 rows and 0 storage objects there is no data
  to lose; the schema snapshot above plus the `_down.sql` files are the rollback reference.
- The Tobia checklist (Docker, archive of the 5 tables, `migration repair`, `db push 0001–0013`) predates the CRM
  architecture approved on 2026-12-01, which keeps the five existing tables. **Its steps 1–4 are not needed for the five
  forms** and must NOT be run now (step 4.1 would archive the very tables the site writes to).
- Still open from that checklist, outside the five forms: `reviews` (0007) and `site_annotations` (0006) do not exist
  remotely → the review form and the annotation tool cannot store anything. A separate additive SQL can be prepared on request.

## Order and verification queries

1. File 1, then:
   ```sql
   select table_name, count(*) as new_columns from information_schema.columns
   where table_schema='public' and column_name in ('idempotency_key','is_test','welcome_status','next_retry_at','brevo_sync_status','airtable_sync_status','confirmation_sent_at')
     and table_name in ('corporate_innovation_requests','startup_acceleration_requests','giveback_requests','job_applications','newsletter_subscribers')
   group by table_name order by table_name;
   -- expected: 5 rows, new_columns = 6 each (today, before the file: 1 each)
   ```
2. File 2 → its own final `select` (expected: 3 rows, 3 columns each).
3. Dashboard → Extensions: pg_cron, pg_net. Then the Vault secret (alone, value never in chat or Git), then file 3:
   ```sql
   select jobname, schedule, active from cron.job where jobname like 'rm-preview-%';   -- 2 active jobs
   -- after ≥ 15 min:
   select j.jobname, d.status, d.start_time from cron.job_run_details d join cron.job j using (jobid)
   where j.jobname like 'rm-preview-%' order by d.start_time desc limit 10;
   select id, status_code from net._http_response order by created desc limit 10;      -- expected 200
   ```
