// Isolated test of supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql (PGlite, never Supabase): clean run, re-run, duplicate-email guard.
// Same setup as realign-isolated-test.mjs: node b2-bundle-isolated-test.mjs <schema-snapshot.json> <B2_EXECUTE_ALL_IN_ONE.sql>. PASS 2026-12-17.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const [schemaFile, bundleFile] = process.argv.slice(2);
const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
const bundle = fs.readFileSync(bundleFile, 'utf8');
const type = (f) => ({ uuid: 'uuid', 'timestamp with time zone': 'timestamptz', text: 'text', boolean: 'boolean', jsonb: 'jsonb', int32: 'integer', int64: 'bigint' })[f] ?? 'text';
const lit = (v) => (v === 'gen_random_uuid()' || v === 'now()' ? v : typeof v === 'boolean' || typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const fresh = async () => { const db = new PGlite(); await db.exec(Object.entries(schema).map(([t, d]) => `create table public.${t} (${Object.entries(d.props).map(([c, v]) => `${c} ${type(v.f)}${c === 'id' ? ' primary key' : ''}${d.required.includes(c) && c !== 'id' ? ' not null' : ''}${v.d !== undefined ? ' default ' + lit(v.d) : ''}`).join(', ')});`).join('\n')); return db; };
const cols = async (db) => (await db.query(`select count(*)::int n from information_schema.columns where table_schema='public'`)).rows[0].n;
let fail = 0;
const run = async (db, name, expectOk) => { const before = await cols(db); try { await db.exec(bundle); console.log(`${expectOk ? 'ok  ' : 'FAIL'} ${name}: committed, columns ${before} → ${await cols(db)}`); if (!expectOk) fail++; } catch (e) { try { await db.exec('rollback'); } catch {} console.log(`${expectOk ? 'FAIL' : 'ok  '} ${name}: aborted (${e.message.slice(0, 80)}), columns ${before} → ${await cols(db)}`); if (expectOk) fail++; } };
let db = await fresh(); await run(db, 'clean database', true); await run(db, 'second run (re-runnable)', true);
db = await fresh();
await db.exec(`insert into public.newsletter_subscribers (email, newsletter_consent, newsletter_consent_version, privacy_notice_version) values ('a@x.it', true,'v','v'),('A@x.it', true,'v','v');`);
await run(db, 'duplicate e-mails → guard aborts, nothing changed', false);
console.log(fail ? 'RESULT: FAIL' : 'RESULT: PASS');
