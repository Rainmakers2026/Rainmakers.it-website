-- Rollback of 2026-12-02_crm_master_transfer.sql (drops only the registry columns; export them first).
do $$
declare t text;
begin
  foreach t in array array['corporate_innovation_requests','startup_acceleration_requests','giveback_requests'] loop
    execute format('alter table public.%I
      drop column if exists master_record_id,
      drop column if exists master_transferred_at,
      drop column if exists staging_deleted_at', t);
  end loop;
end $$;
