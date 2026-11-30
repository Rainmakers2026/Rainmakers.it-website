-- Tests for 0012_airtable_gate.sql — run on a TEST / local database only, after 0001–0012. Raises on failure; everything
-- is rolled back at the end.

begin;

do $$
declare r jsonb; v_contact uuid; v_org uuid; m record;
begin
  -- a startup submission with newsletter opt-in
  r := public.crm_submit(jsonb_build_object(
    'idempotency_key', '12121212-1212-4121-8121-121212121212', 'form_id', 'rm_startup_v1', 'form_type', 'startup_application',
    'area', 'open_venture_building', 'language', 'it', 'source_brand', 'rainmakers', 'source_page', '/it', 'privacy_version', 'test-v1',
    'utm', '{}'::jsonb,
    'contact', jsonb_build_object('email', 'gate@example.com', 'first_name', 'Gate', 'last_name', 'Test', 'phone', '+39000', 'job_title', 'CEO'),
    'organization', jsonb_build_object('name', 'Gate S.r.l.', 'website', 'https://gate-test.it', 'industry', 'fintech', 'country', 'IT', 'city', 'Milano'),
    'player_type', 'startup', 'message', 'testo libero riservato', 'data', '{}'::jsonb,
    'newsletter', jsonb_build_object('opt_in', true, 'interests', '[]'::jsonb, 'consent_version', 'nl-test',
                                     'token_hash', repeat('c', 64), 'ttl_hours', 48)));
  v_contact := (r->>'contact_id')::uuid;
  v_org := (r->>'organization_id')::uuid;

  -- 1. nothing for Airtable without approval
  assert not exists (select 1 from public.external_sync_status where destination = 'airtable' and sync_status = 'pending'),
    '1: nothing queued for Airtable before approval';
  assert not exists (select 1 from public.crm_airtable_contacts where id = v_contact), '1: not in the Airtable projection';
  assert not exists (select 1 from public.crm_airtable_organizations where id = v_org), '1: organisation not projected';

  -- 2. approval queues contact + primary organisation only
  r := public.crm_airtable_approve(v_contact, 'team@example.com', 'ok call 26/11');
  assert r->>'action' = 'approved', '2: approved';
  assert (select count(*) from public.external_sync_status where destination = 'airtable' and sync_status = 'pending') = 2, '2: contact + org';
  assert not exists (select 1 from public.external_sync_status where destination = 'airtable'
                     and record_type in ('form_submission', 'newsletter_subscription')), '2: never submissions or subscriptions';
  assert exists (select 1 from public.crm_airtable_contacts where id = v_contact and organization_id = v_org and player_type = 'startup'), '2: projected';
  assert exists (select 1 from public.crm_airtable_organizations where id = v_org and 'startup' = any (player_types)), '2: org projected';

  -- 3. the projection carries no phone / message / UTM
  assert not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'crm_airtable_contacts'
                     and column_name in ('phone', 'message', 'first_utm', 'first_source_page')), '3: minimal columns';

  -- 4. confirming the newsletter does not queue the subscription for Airtable
  perform public.crm_newsletter_confirm(repeat('c', 64));
  assert not exists (select 1 from public.external_sync_status where destination = 'airtable' and record_type = 'newsletter_subscription'),
    '4: subscription never queued';

  -- 5. public metrics: aggregates, no personal columns
  select * into m from public.crm_public_metrics where metric = 'form_submissions' and form_type = 'startup_application' and industry = 'fintech';
  assert m.submissions >= 1 and m.contacts >= 1, '5: counted';
  assert not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'crm_public_metrics'
                     and column_name in ('email', 'first_name', 'last_name', 'name', 'city', 'message', 'contact_id', 'id')), '5: no personal columns';

  -- 6. revoke: re-queued for removal, out of the projections; a second revoke is a no-op
  update public.external_sync_status set sync_status = 'synced', external_id = 'recTEST' where destination = 'airtable' and record_id = v_contact;
  r := public.crm_airtable_revoke(v_contact, 'team@example.com');
  assert r->>'action' = 'revoked', '6: revoked';
  assert exists (select 1 from public.external_sync_status where destination = 'airtable' and record_id = v_contact
                 and sync_status = 'pending' and external_id = 'recTEST'), '6: queued for removal, Airtable id kept';
  assert not exists (select 1 from public.crm_airtable_contacts where id = v_contact), '6: out of projection';
  assert public.crm_airtable_revoke(v_contact, 'team@example.com')->>'action' = 'not_approved', '6: idempotent';

  -- 7. a later form from a revoked contact is not queued
  perform public.crm_submit(jsonb_build_object(
    'idempotency_key', '13131313-1313-4131-8131-131313131313', 'form_id', 'rm_giveback_v1', 'form_type', 'giveback_application',
    'area', 'giveback', 'language', 'it', 'source_brand', 'rainmakers', 'privacy_version', 'test-v1', 'utm', '{}'::jsonb,
    'contact', jsonb_build_object('email', 'gate@example.com', 'first_name', 'Gate'),
    'organization', null, 'player_type', null, 'message', 'x', 'data', '{}'::jsonb, 'newsletter', jsonb_build_object('opt_in', false)));
  update public.external_sync_status set sync_status = 'synced' where destination = 'airtable';  -- the worker processed the removals
  perform public.crm_submit(jsonb_build_object(
    'idempotency_key', '14141414-1414-4141-8141-141414141414', 'form_id', 'rm_startup_v1', 'form_type', 'startup_application',
    'area', 'advisory', 'language', 'it', 'source_brand', 'rainmakers', 'privacy_version', 'test-v1', 'utm', '{}'::jsonb,
    'contact', jsonb_build_object('email', 'gate@example.com', 'first_name', 'Gate'),
    'organization', jsonb_build_object('name', 'Gate S.r.l.', 'website', 'https://gate-test.it'),
    'player_type', 'startup', 'message', 'x', 'data', '{}'::jsonb, 'newsletter', jsonb_build_object('opt_in', false)));
  assert not exists (select 1 from public.external_sync_status where destination = 'airtable' and sync_status = 'pending'),
    '7: revoked contact not re-queued';

  -- 8. anon / authenticated cannot approve or read
  assert not has_function_privilege('anon', 'public.crm_airtable_approve(uuid, text, text)', 'execute'), '8: anon cannot approve';
  assert not has_function_privilege('authenticated', 'public.crm_airtable_revoke(uuid, text)', 'execute'), '8: authenticated cannot revoke';
  assert not has_table_privilege('anon', 'public.crm_airtable_contacts', 'select'), '8: anon cannot read projection';
  assert not has_table_privilege('anon', 'public.crm_public_metrics', 'select'), '8: anon cannot read metrics';
  assert not has_table_privilege('authenticated', 'public.airtable_contact_approvals', 'select'), '8: approvals private';

  raise notice '0012 airtable gate tests passed';
end $$;

rollback;
