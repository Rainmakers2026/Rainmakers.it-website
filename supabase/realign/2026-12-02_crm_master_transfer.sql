-- Rainmakers.it — Flow C (approval → master RAINMAKERS OS → staging cleanup ≥ 24 h), lib/pipeline/master.ts.
-- ADDITIVE ONLY, re-runnable. Run AFTER 2026-12-01_crm_tracking_columns.sql.
-- Persistent transfer registry on the original rows of the three player tables (HR and newsletter excluded):
--   master_record_id       Airtable id of the player in RAINMAKERS OS, written after a verified transfer
--   master_transferred_at  when the transfer happened
--   staging_deleted_at     when the staging record was removed (the Supabase row is never deleted; the sync never
--                          recreates a staging record once this is set)
-- Rollback: supabase/realign/2026-12-02_crm_master_transfer_down.sql

do $$
declare t text;
begin
  foreach t in array array['corporate_innovation_requests','startup_acceleration_requests','giveback_requests'] loop
    execute format('alter table public.%I
      add column if not exists master_record_id text,
      add column if not exists master_transferred_at timestamptz,
      add column if not exists staging_deleted_at timestamptz', t);
  end loop;
end $$;

-- Verification (expected: 3 rows, 3 columns each)
select table_name, count(*) as registry_columns
from information_schema.columns
where table_schema = 'public'
  and table_name in ('corporate_innovation_requests','startup_acceleration_requests','giveback_requests')
  and column_name in ('master_record_id','master_transferred_at','staging_deleted_at')
group by table_name order by table_name;
