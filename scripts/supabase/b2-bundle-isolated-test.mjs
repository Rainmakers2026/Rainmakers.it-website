// Isolated test of supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql (PGlite, never Supabase) and of the read-only queries of
// docs/crm/B2_RUNBOOK_TOBIA.md: pre-checks, clean run, re-run, post-checks, ROLLBACK (the two _down.sql files in one
// transaction, rows kept, schema back to the pre-check values), rollback re-run, bundle again after the rollback,
// duplicate-email guard. The queries below are copied verbatim into the runbook: change both together.
// Same setup as realign-isolated-test.mjs (run it from the folder where pglite is installed, it is not a site dependency):
//   node b2-bundle-isolated-test.mjs <schema-snapshot.json> <B2_EXECUTE_ALL_IN_ONE.sql>   (the _down files are read next to it)
// PASS 2026-12-17.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
const [schemaFile, bundleFile] = process.argv.slice(2);
const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
const bundle = fs.readFileSync(bundleFile, 'utf8');
const dir = path.dirname(bundleFile);
const down2 = fs.readFileSync(path.join(dir, '2026-12-02_crm_master_transfer_down.sql'), 'utf8');
const down1 = fs.readFileSync(path.join(dir, '2026-12-01_crm_tracking_columns_down.sql'), 'utf8');
const rollback = `begin;\n${down2}\n${down1}\ncommit;`; // runbook §8: both files, in this order, one transaction

const type = (f) => ({ uuid: 'uuid', 'timestamp with time zone': 'timestamptz', text: 'text', boolean: 'boolean', jsonb: 'jsonb', int32: 'integer', int64: 'bigint' })[f] ?? 'text';
const lit = (v) => (v === 'gen_random_uuid()' || v === 'now()' ? v : typeof v === 'boolean' || typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const fresh = async () => { const db = new PGlite(); await db.exec(Object.entries(schema).map(([t, d]) => `create table public.${t} (${Object.entries(d.props).map(([c, v]) => `${c} ${type(v.f)}${c === 'id' ? ' primary key' : ''}${d.required.includes(c) && c !== 'id' ? ' not null' : ''}${v.d !== undefined ? ' default ' + lit(v.d) : ''}`).join(', ')});`).join('\n')); return db; };
const cols = async (db) => (await db.query(`select count(*)::int n from information_schema.columns where table_schema='public'`)).rows[0].n;

// ── runbook queries (verbatim) ──
const T5 = `'corporate_innovation_requests','giveback_requests','job_applications','newsletter_subscribers','startup_acceleration_requests'`;
const Q = {
  tables: `select c.relname as table_name, c.relrowsecurity as rls,
  (select count(*) from information_schema.columns i where i.table_schema = 'public' and i.table_name = c.relname) as columns
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and c.relname in (${T5})
order by 1;`,
  rows: `select 'corporate_innovation_requests' as table_name, count(*) as rows from public.corporate_innovation_requests
union all select 'giveback_requests', count(*) from public.giveback_requests
union all select 'job_applications', count(*) from public.job_applications
union all select 'newsletter_subscribers', count(*) from public.newsletter_subscribers
union all select 'startup_acceleration_requests', count(*) from public.startup_acceleration_requests
order by 1;`,
  dup: `select lower(email) as email_lower, count(*) as copies
from public.newsletter_subscribers group by 1 having count(*) > 1;`,
  b2: `select table_name,
  count(*) filter (where (table_name <> 'newsletter_subscribers' and column_name in ('idempotency_key','brevo_contact_id',
      'brevo_sync_status','brevo_sync_attempts','brevo_sync_error','brevo_synced_at','welcome_status','welcome_template_id',
      'welcome_message_id','welcome_claimed_at','welcome_sent_at','welcome_attempts','welcome_error','next_retry_at','is_test'))
    or (table_name = 'newsletter_subscribers' and column_name in ('airtable_record_id','airtable_sync_status',
      'airtable_sync_attempts','airtable_sync_error','airtable_synced_at','confirmation_sent_at','confirmation_attempts',
      'welcome_status','welcome_template_id','welcome_message_id','welcome_claimed_at','welcome_sent_at','welcome_attempts',
      'welcome_error','next_retry_at','is_test'))) as b2_tracking_columns,
  count(*) filter (where column_name in ('master_record_id','master_transferred_at','staging_deleted_at')) as b2_master_columns,
  count(*) as total_columns
from information_schema.columns
where table_schema = 'public'
  and table_name in (${T5})
group by table_name order by table_name;`,
  idx: `select tablename, indexname from pg_indexes
where schemaname = 'public' and indexname in ('corporate_innovation_requests_idempotency_key',
  'startup_acceleration_requests_idempotency_key','giveback_requests_idempotency_key','job_applications_idempotency_key',
  'newsletter_subscribers_email_lower_key','newsletter_subscribers_airtable_record_id_key')
order by 1, 2;`,
  chk: `select conrelid::regclass::text as table_name, conname from pg_constraint
where connamespace = 'public'::regnamespace and conname in (
  'corporate_innovation_requests_brevo_sync_status_check','corporate_innovation_requests_welcome_status_check',
  'startup_acceleration_requests_brevo_sync_status_check','startup_acceleration_requests_welcome_status_check',
  'giveback_requests_brevo_sync_status_check','giveback_requests_welcome_status_check',
  'job_applications_brevo_sync_status_check','job_applications_welcome_status_check',
  'newsletter_subscribers_airtable_sync_status_check','newsletter_subscribers_welcome_status_check')
order by 1, 2;`,
  def: `select table_name, data_type, is_nullable, column_default from information_schema.columns
where table_schema = 'public' and column_name = 'is_test'
  and table_name in (${T5})
order by 1;`,
  policies: `select count(*) as policies from pg_policies where schemaname = 'public';`,
  activity: `select pid, state, now() - xact_start as transaction_age, left(query, 80) as query
from pg_stat_activity
where datname = current_database() and pid <> pg_backend_pid() and state <> 'idle'
order by xact_start nulls last;`,
};

let fail = 0;
const ok = (cond, name, detail = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); if (!cond) fail++; };
const q = async (db, sql) => (await db.query(sql)).rows;
const run = async (db, sql, name, expectOk) => { const before = await cols(db); try { await db.exec(sql); ok(expectOk, `${name}: committed`, `columns ${before} → ${await cols(db)}`); } catch (e) { try { await db.exec('rollback'); } catch {} ok(!expectOk, `${name}: aborted`, `${e.message.slice(0, 90)}; columns ${before} → ${await cols(db)}`); } };
const b2Map = async (db) => Object.fromEntries((await q(db, Q.b2)).map((r) => [r.table_name, `${r.b2_tracking_columns}/${r.b2_master_columns}/${r.total_columns}`]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 1. pre-checks, bundle, post-checks, re-run
let db = await fresh();
for (const t of ['corporate_innovation_requests', 'startup_acceleration_requests', 'giveback_requests', 'job_applications'])
  await db.exec(`insert into public.${t} (email, form_payload) values ('a@example.com','{}'),('b@example.com','{}');`);
await db.exec(`insert into public.newsletter_subscribers (email, newsletter_consent, newsletter_consent_version, privacy_notice_version) values ('x@example.com', true, 'v1', 'v1');`);
const preTables = await q(db, Q.tables);
const preRows = await q(db, Q.rows);
const preB2 = await b2Map(db);
ok(preTables.length === 5, 'pre: 5 tables found', preTables.map((r) => `${r.table_name}=${r.columns}`).join(' '));
ok((await q(db, Q.dup)).length === 0, 'pre: no duplicate newsletter e-mail');
ok(Object.values(preB2).every((v) => v.startsWith('0/0/')), 'pre: B2 columns 0/0 on the 5 tables', JSON.stringify(preB2));
ok((await q(db, Q.idx)).length === 0 && (await q(db, Q.chk)).length === 0 && (await q(db, Q.def)).length === 0, 'pre: B2 indexes / checks / is_test absent');
await q(db, Q.policies); await q(db, Q.activity); ok(true, 'pre: policies and activity queries run');

await run(db, bundle, 'bundle on the snapshot schema (sample rows)', true);
const postB2 = await b2Map(db);
const expectB2 = { corporate_innovation_requests: '15/3/40', giveback_requests: '15/3/42', job_applications: '15/0/36', newsletter_subscribers: '16/0/38', startup_acceleration_requests: '15/3/42' };
ok(same(postB2, expectB2), 'post: tracking/master/total columns', JSON.stringify(postB2));
ok((await q(db, Q.idx)).length === 6, 'post: 6 B2 indexes');
ok((await q(db, Q.chk)).length === 10, 'post: 10 B2 checks');
const def = await q(db, Q.def);
ok(def.length === 5 && def.every((r) => r.data_type === 'boolean' && r.is_nullable === 'NO' && r.column_default === 'false'), 'post: is_test boolean not null default false ×5');
ok(same(await q(db, Q.rows), preRows), 'post: row counts unchanged');
await run(db, bundle, 'bundle second run (re-runnable)', true);
ok(same(await b2Map(db), expectB2), 'post (after re-run): same columns');

// 2. rollback
await run(db, rollback, 'rollback: down 2 then down 1, one transaction', true);
const rbB2 = await b2Map(db);
ok(same(rbB2, preB2), 'rollback: columns back to the pre-check values', JSON.stringify(rbB2));
ok((await q(db, Q.idx)).length === 0 && (await q(db, Q.chk)).length === 0 && (await q(db, Q.def)).length === 0, 'rollback: B2 indexes / checks / is_test gone');
ok(same(await q(db, Q.rows), preRows), 'rollback: rows kept');
await run(db, rollback, 'rollback second run (re-runnable)', true);
await run(db, bundle, 'bundle again after the rollback', true);
ok(same(await b2Map(db), expectB2), 'post (after rollback + bundle): same columns');

// 3. duplicate-email guard: nothing changed
db = await fresh();
await db.exec(`insert into public.newsletter_subscribers (email, newsletter_consent, newsletter_consent_version, privacy_notice_version) values ('a@x.it', true,'v','v'),('A@x.it', true,'v','v');`);
ok((await q(db, Q.dup)).length === 1, 'pre: duplicate query finds the duplicate');
await run(db, bundle, 'duplicate e-mails → guard aborts', false);
ok(Object.values(await b2Map(db)).every((v) => v.startsWith('0/0/')), 'guard: nothing changed');

console.log(fail ? `RESULT: FAIL (${fail})` : `RESULT: PASS (isolated PGlite, Postgres ${(await (await fresh()).query('show server_version')).rows[0].server_version})`);
process.exitCode = fail ? 1 : 0;
