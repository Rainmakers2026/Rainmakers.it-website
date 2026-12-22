# Supabase realign — handover for Tobia (B2, 2026-12-16)

**Done on 2026-12-22 by Charlotte (with Claude), see RAINMAKERS_CRM_IMPLEMENTATION_STATUS.md.** Authorised by the team on 2026-12-16 (execution: **Tobia only**; Claude prepared and checked, executed nothing).
Project **Rainmakers `wxdocfsqonmhkmhokfhf`**. Never Italian Rainforest (`qwdajoztlpisrzieziup`): its go-live is
2026-12-17 09:00 CET — do this work outside 08:00–10:00 CET on the 17th, and nothing here touches Italian Rainforest.

## 0. Why (blocker B2)

The site code writes columns that the database does not have yet, so **every valid form submission fails** today
(Preview and Production use the same project; rows are separated by `is_test`).

Read-only check of 2026-12-16 (REST schema with the service key, no write):

| Table | Rows | Missing columns used by the code |
|---|---|---|
| `corporate_innovation_requests`, `startup_acceleration_requests`, `giveback_requests`, `job_applications` | 0 | `idempotency_key`, `is_test`, `brevo_*`, `welcome_*`, `next_retry_at` (+ `master_*`, `staging_deleted_at` on the first three) |
| `newsletter_subscribers` | 0 | `is_test`, `airtable_*`, `confirmation_*`, `welcome_*`, `next_retry_at` |
| `reviews`, `site_annotations`, `contacts` | — | tables absent (see §7, decision needed) |

Storage: buckets `join-documents` (used), `candidate-cvs`, `startup-pitch-decks` (unused); 0 objects (2026-12-08).
Full pre-analysis: `docs/crm/SUPABASE_SQL_PRECHECK_2026-12-08.md`.

## 1. Files and order

| # | File | Scope | Destructive | Re-runnable | Needed for the first release |
|---|---|---|---|---|---|
| 1 | `supabase/realign/2026-12-01_crm_tracking_columns.sql` | adds columns, checks, unique indexes on the 5 tables | no | yes | **yes** |
| 2 | `supabase/realign/2026-12-02_crm_master_transfer.sql` | adds 3 registry columns on the 3 player tables | no | yes | **yes** |
| 3 | `supabase/realign/2026-12-02_preview_scheduler.sql` | pg_cron + pg_net jobs calling the **Preview** | no | yes | **no — do not run now** (Production uses the Vercel crons of `vercel.json`) |

Do **not** run: `supabase/realign/2026-11-26_01_archive_unmanaged_tables.sql`, `supabase db push`, `migration repair`,
`db reset`, any `supabase/rollback/*` or `*_down.sql` (except §6 on explicit approval). The 2026-11-26 checklist is
superseded for the five forms.

## 2. Pre-flight (read-only, ~10 min)

1. Supabase dashboard → the project URL contains `wxdocfsqonmhkmhokfhf`, name "Rainmakers". Stop if not.
2. SQL editor — snapshot of what exists (copy the result into the ticket):
   ```sql
   select current_database(), now();
   select table_name, count(*) as columns from information_schema.columns
   where table_schema = 'public' group by table_name order by table_name;
   select 'corporate' t, count(*) from public.corporate_innovation_requests union all
   select 'startup', count(*) from public.startup_acceleration_requests union all
   select 'giveback', count(*) from public.giveback_requests union all
   select 'jobs', count(*) from public.job_applications union all
   select 'newsletter', count(*) from public.newsletter_subscribers;            -- expected 0 each
   select version, name from supabase_migrations.schema_migrations order by version; -- expected 0001–0004
   select conname from pg_constraint where conrelid = 'public.newsletter_subscribers'::regclass order by 1;
   ```
   If any count is > 0: stop and tell the team (real data now exists — backup becomes mandatory with data).
3. Read files 1 and 2 end to end (only `add column if not exists`, `add constraint` guarded by `if not exists`,
   `create unique index if not exists`). No `drop`, `update`, `delete`, `grant`, policy change.

## 3. Backup and restore check (~15–25 min)

Option A (recommended, no Docker): Dashboard → Database → Backups → note the latest daily backup timestamp (Pro plan:
daily backups, point-in-time if enabled). Plus a schema dump from the CLI:
```powershell
$B = "C:\Users\charl\rainmakers-backups\2026-12-16"; New-Item -ItemType Directory -Force $B
npx supabase link --project-ref wxdocfsqonmhkmhokfhf          # check the ref printed
npx supabase db dump --linked -f "$B\schema.sql"
npx supabase db dump --linked --data-only --use-copy -f "$B\data.sql"
Get-FileHash "$B\*.sql" -Algorithm SHA256 | Out-File "$B\SHA256SUMS.txt"
```
- `schema.sql` must contain `create table public.newsletter_subscribers` and the four request tables.
- `data.sql`: with 0 rows it contains only COPY headers — that is expected.
- Restore test: on a throwaway database (local `npx supabase start`, or a free scratch project) run
  `psql "<scratch-db-url>" -f schema.sql -f data.sql` → no error, same table list. If no scratch DB is available, the
  schema snapshot of step 2 + the `_down.sql` files are the rollback reference (0 rows: no data to lose).
- Backups stay outside the repo and outside OneDrive sync conflicts; never commit them.

## 4. Execution (~5 min)

SQL editor, one file per run, in this order:
1. paste `2026-12-01_crm_tracking_columns.sql` → Run → "Success. No rows returned".
2. paste `2026-12-02_crm_master_transfer.sql` → Run → its final select returns **3 rows, registry_columns = 3**.

CLI alternative: `psql "<connection string of wxdocfsqonmhkmhokfhf>" -v ON_ERROR_STOP=1 -f <file>` (same order).
Do not register them as migrations (they are not in `supabase/migrations`).

## 5. Validation (~10 min)

```sql
-- 5 rows; the four request tables: 15 new + 5 existing airtable_* = 20, newsletter: 21
select table_name, count(*) from information_schema.columns
where table_schema = 'public' and table_name in ('corporate_innovation_requests','startup_acceleration_requests',
  'giveback_requests','job_applications','newsletter_subscribers')
  and (column_name like 'brevo_%' or column_name like 'welcome_%' or column_name like 'airtable_%'
       or column_name in ('idempotency_key','next_retry_at','is_test','confirmation_sent_at','confirmation_attempts'))
group by table_name order by table_name;

select indexname from pg_indexes where schemaname = 'public'
  and (indexname like '%idempotency_key' or indexname like 'newsletter_subscribers_%_key') order by 1;
-- must include the 6 new ones: 4 × <table>_idempotency_key, newsletter_subscribers_email_lower_key,
-- newsletter_subscribers_airtable_record_id_key (pre-existing unique indexes may also be listed)

select conrelid::regclass, conname from pg_constraint
where conname like '%welcome_status_check' or conname like '%brevo_sync_status_check'
   or conname = 'newsletter_subscribers_airtable_sync_status_check' order by 1, 2;
-- at least 10: welcome_status ×5, brevo_sync_status ×4 (request tables), newsletter airtable_sync_status ×1
-- (a pre-existing newsletter brevo_sync_status check may also appear)

select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' order by 1;          -- RLS still true on all five
select count(*) from pg_policies where schemaname = 'public';       -- unchanged (0 on 2026-12-08)
-- data integrity: the same counts as step 2 (0)
```
Then Dashboard → Advisors → Security: no new error. Then tell Claude/the team: the read-only REST check
(`is_test` and `idempotency_key` readable on the five tables) and the end-to-end plan (docs/release, E2E section) follow.

## 5b. Completion criteria (all must hold)

- [ ] Project ref checked = `wxdocfsqonmhkmhokfhf` (before and after).
- [ ] Backup taken (dashboard timestamp noted and/or `schema.sql` + `data.sql` + SHA256SUMS) and restore checked (or the
      documented reason why not: 0 rows).
- [ ] File 1 then file 2 ran without error; file 3 and every other script NOT run.
- [ ] §5 queries: 20 / 21 tracking columns, the 6 new indexes, ≥ 10 checks, RLS on for the five tables, policies unchanged.
- [ ] Row counts identical to step 2 (0); no Security Advisor error added.
- [ ] Tobia sends the team the output of the §5 queries; Claude then re-runs the read-only REST check
      `npm run -s supabase:verify` (expected PASS; today `--before` passes: nothing applied, 0 rows)
      (`is_test`, `idempotency_key`, `welcome_status` readable on the five tables) before the end-to-end tests.

## 6. Rollback

- Nothing to roll back if a statement fails: each file is re-runnable; fix and re-run.
- Full rollback (explicit approval only, drops the added columns and any tracking data written meanwhile — export first):
  `supabase/realign/2026-12-02_crm_master_transfer_down.sql`, then `supabase/realign/2026-12-01_crm_tracking_columns_down.sql`.
- Last resort: restore from the dashboard backup of step 3 (whole project — would also revert anything written after it).
- After a rollback the site goes back to today's state (valid submissions fail); no code change needed.

## 7. Open decision (not part of B2): review form and annotation tool

`reviews` (migration 0007) depends on the legacy `leads` / `lead_events` / `rm_upsert_person` chain (0001–0003, absent);
`site_annotations` (0006) is the internal review tool. Today a review submission answers 500 (unless the email
notification succeeds). Options: (a) hide the review call-to-action in Production for the first release (small code
switch, needs approval) — recommended; (b) Tobia prepares an additive SQL for 0001–0003 + 0007 on the live schema
(≥ 2 h, analysis needed because 0005 conflicts with the existing `newsletter_subscribers`). Not needed for the 5 forms
and the newsletter.

## 8. Time

| Step | Tobia | Waiting |
|---|---|---|
| Pre-flight + reading SQL | 10 min | — |
| Backup + restore check | 15–25 min | dump ~2 min |
| Execution | 5 min | — |
| Validation | 10 min | — |
| **Total** | **40–50 min** | — |
