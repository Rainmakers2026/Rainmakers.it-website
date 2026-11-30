-- Rainmakers.it — realignment step 1 of 3 (2026-11-26). Run ONCE, by hand, BEFORE `migration repair` + `db push`.
--
-- Why: on production (wxdocfsqonmhkmhokfhf) migrations 0001–0004 are recorded as applied, but the tables they created
-- (leads, lead_events, communities, content, ecosystem_links, contact_requests, join_applications, community_requests)
-- are gone, and five tables that no migration in this repository creates are in `public`:
--   corporate_innovation_requests, giveback_requests, job_applications, newsletter_subscribers,
--   startup_acceleration_requests  (airtable_* / UPPERCASE status columns; all empty on 2026-11-26).
-- `newsletter_subscribers` collides with 0001/0005 (0005 fails on the missing `status` column).
--
-- What: moves those five tables, unchanged and with their constraints, into schema `archive_20261126`.
-- Nothing is dropped. It refuses to run if any of them holds a row. Not exposed by the API (schema not in PostgREST).
-- Undo: alter table archive_20261126.<name> set schema public;  (before 0001 is re-applied)

begin;

create schema if not exists archive_20261126;
revoke all on schema archive_20261126 from public, anon, authenticated;

do $$
declare
  t text;
  n bigint;
begin
  foreach t in array array['corporate_innovation_requests','giveback_requests','job_applications',
                           'newsletter_subscribers','startup_acceleration_requests'] loop
    if to_regclass('public.' || t) is null then
      raise notice 'skip %: not in public', t;
      continue;
    end if;
    execute format('select count(*) from public.%I', t) into n;
    if n > 0 then
      raise exception 'public.% has % rows: stop, back up and decide by hand', t, n;
    end if;
    execute format('alter table public.%I set schema archive_20261126', t);
    raise notice 'moved public.% -> archive_20261126.%', t, t;
  end loop;
end $$;

commit;
