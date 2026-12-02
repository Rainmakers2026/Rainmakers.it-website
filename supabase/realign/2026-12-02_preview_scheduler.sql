-- Rainmakers.it — cloud scheduler for the PREVIEW (Vercel runs crons in Production only).
-- Supabase pg_cron + pg_net call the site's authenticated jobs; nothing runs on a local computer.
--   every 15 min  GET /api/cron/crm-sync    retries of Supabase → Airtable / Brevo / welcome (outbox)
--   every hour    GET /api/cron/crm-master  approved staging → master, staging cleanup ≥ 24 h (dry-run by default)
-- The five internal SMTP notifications are NOT scheduled: they are sent by the site's API routes only.
--
-- Prerequisites (one-off, Supabase dashboard of project wxdocfsqonmhkmhokfhf):
--   1. Database → Extensions: enable pg_cron and pg_net (free, included in every plan).
--   2. SQL Editor, run ONCE and on its own (the value is the Preview CRON_SECRET of Vercel, never commit it):
--        select vault.create_secret('<PREVIEW CRON_SECRET>', 'rm_preview_cron_secret');
--   3. Replace the URL below if the stable Preview alias differs.
-- Re-runnable: cron.schedule replaces a job with the same name. Remove: select cron.unschedule('rm-preview-crm-sync');

create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.rm_preview_call(path text)
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'rm_preview_cron_secret' limit 1);
begin
  if secret is null then raise exception 'rm_preview_cron_secret missing in Vault'; end if;
  return net.http_get(
    url := 'https://rainmakers-preview-rainmakers3.vercel.app' || path,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret),
    timeout_milliseconds := 55000
  );
end $$;
revoke all on function public.rm_preview_call(text) from public, anon, authenticated;

select cron.schedule('rm-preview-crm-sync', '*/15 * * * *', $$select public.rm_preview_call('/api/cron/crm-sync')$$);
select cron.schedule('rm-preview-crm-master', '5 * * * *', $$select public.rm_preview_call('/api/cron/crm-master')$$);

-- Verification: jobs, then (after ≥ 15 min) the real executions and the HTTP answers
select jobname, schedule, active from cron.job where jobname like 'rm-preview-%';
-- select j.jobname, d.status, d.start_time from cron.job_run_details d join cron.job j using (jobid) where j.jobname like 'rm-preview-%' order by d.start_time desc limit 10;
-- select id, status_code, left(content::text, 200) from net._http_response order by created desc limit 10;
