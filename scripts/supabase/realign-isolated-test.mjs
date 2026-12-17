// B2 dry run in an ISOLATED in-memory Postgres (PGlite = Postgres 16 in WebAssembly): never touches Supabase.
// Rebuilds the five site tables from supabase/realign/schema-snapshot-2026-12-17.json (columns/defaults read from the
// PostgREST OpenAPI of the shared project, no data), adds sample rows, then runs: up 1, up 2, both again (re-runnable),
// behaviour checks (defaults, idempotency_key unique, case-insensitive email unique, status checks), down 2, down 1
// (rows kept), up again. PASS on 2026-12-17.
//
//   mkdir %TEMP%\pgtest && cd %TEMP%\pgtest && npm i @electric-sql/pglite@0.2.17
//   copy <repo>\scripts\supabase\realign-isolated-test.mjs . && node realign-isolated-test.mjs <repo>/supabase/realign/schema-snapshot-2026-12-17.json <repo>/supabase/realign
// (run it from the folder where pglite is installed: it is not a dependency of the site)
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const [schemaFile, dir] = process.argv.slice(2);
const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
const type = (f) => ({ uuid: 'uuid', 'timestamp with time zone': 'timestamptz', text: 'text', boolean: 'boolean', jsonb: 'jsonb', int32: 'integer', int64: 'bigint' })[f] ?? 'text';
const lit = (v) => (v === 'gen_random_uuid()' || v === 'now()' ? v : typeof v === 'boolean' || typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const db = new PGlite();
const ddl = Object.entries(schema).map(([t, d]) => `create table public.${t} (${Object.entries(d.props).map(([c, v]) => `${c} ${type(v.f)}${c === 'id' ? ' primary key' : ''}${d.required.includes(c) && c !== 'id' ? ' not null' : ''}${v.d !== undefined ? ' default ' + lit(v.d) : ''}`).join(', ')});`).join('\n');
await db.exec(ddl);
// sample rows: the shared DB is empty today, but the migration must also work on non-empty tables
for (const t of ['corporate_innovation_requests', 'startup_acceleration_requests', 'giveback_requests', 'job_applications'])
  await db.exec(`insert into public.${t} (email, form_payload) values ('a@example.com','{}'),('b@example.com','{}');`);
await db.exec(`insert into public.newsletter_subscribers (email, newsletter_consent, newsletter_consent_version, privacy_notice_version) values ('x@example.com', true, 'v1', 'v1');`);
const f = (n) => fs.readFileSync(`${dir}/${n}`, 'utf8');
const cols = async () => (await db.query(`select table_name, count(*)::int n from information_schema.columns where table_schema='public' group by 1 order by 1`)).rows.map((r) => `${r.table_name}=${r.n}`).join(' ');
const idx = async () => (await db.query(`select count(*)::int n from pg_indexes where schemaname='public'`)).rows[0].n;
const step = async (name, sql) => { try { await db.exec(sql); console.log(`ok   ${name} | ${await cols()} | indexes ${await idx()}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}`); process.exitCode = 1; } };
console.log(`base ${await cols()} | indexes ${await idx()}`);
await step('up 1 (tracking columns)', f('2026-12-01_crm_tracking_columns.sql'));
await step('up 2 (master transfer)', f('2026-12-02_crm_master_transfer.sql'));
await step('up 1 again (re-runnable)', f('2026-12-01_crm_tracking_columns.sql'));
await step('up 2 again (re-runnable)', f('2026-12-02_crm_master_transfer.sql'));
// behaviour checks after up
const chk = async (name, sql, expectFail) => { try { await db.exec(sql); console.log(`${expectFail ? 'FAIL' : 'ok  '} ${name}${expectFail ? ' (should have been refused)' : ''}`); if (expectFail) process.exitCode = 1; } catch (e) { console.log(`${expectFail ? 'ok  ' : 'FAIL'} ${name}${expectFail ? ' refused: ' + e.message.slice(0, 70) : ': ' + e.message}`); if (!expectFail) process.exitCode = 1; } };
await chk('existing rows got defaults', `do $$ begin if (select count(*) from public.giveback_requests where brevo_sync_status='PENDING' and welcome_status='PENDING' and is_test=false) <> 2 then raise exception 'defaults'; end if; end $$;`);
await chk('same idempotency_key twice refused', `insert into public.job_applications (email, form_payload, idempotency_key) values ('c@example.com','{}','00000000-0000-0000-0000-000000000001'),('d@example.com','{}','00000000-0000-0000-0000-000000000001');`, true);
await chk('newsletter: same email other case refused', `insert into public.newsletter_subscribers (email, newsletter_consent, newsletter_consent_version, privacy_notice_version) values ('X@Example.com', true, 'v1', 'v1');`, true);
await chk('invalid welcome_status refused', `update public.corporate_innovation_requests set welcome_status='WHATEVER';`, true);
await chk('master columns writable', `update public.giveback_requests set master_record_id='recX', master_transferred_at=now();`);
await step('down 2', f('2026-12-02_crm_master_transfer_down.sql'));
await step('down 1', f('2026-12-01_crm_tracking_columns_down.sql'));
await chk('rows kept after rollback', `do $$ begin if (select count(*) from public.giveback_requests) <> 2 then raise exception 'rows lost'; end if; end $$;`);
await step('up 1 after rollback', f('2026-12-01_crm_tracking_columns.sql'));
await step('up 2 after rollback', f('2026-12-02_crm_master_transfer.sql'));
console.log(process.exitCode ? '\nRESULT: FAIL' : '\nRESULT: PASS (isolated PGlite, Postgres ' + (await db.query('show server_version')).rows[0].server_version + ')');
