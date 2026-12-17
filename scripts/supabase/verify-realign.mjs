#!/usr/bin/env node
// Post-migration check of the Supabase realign (B2, docs/crm/SUPABASE_REALIGN_HANDOVER_2026-12-16.md §5b).
// READ-ONLY: PostgREST HEAD/SELECT with limit 0 — never inserts, updates or deletes. Never prints keys.
// Usage: npm run -s supabase:verify            (exit 0 = files 1 and 2 applied on the expected project)
//        npm run -s supabase:verify -- --before (exit 0 = nothing applied yet; pre-flight snapshot)
import fs from 'node:fs';

const EXPECTED_REF = 'wxdocfsqonmhkmhokfhf';
const before = process.argv.includes('--before');

function loadEnv() {
  const env = { ...process.env };
  if (fs.existsSync('.env.local')) {
    for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m || env[m[1]]) continue;
      let v = m[2].trim();
      if (/^".*"$|^'.*'$/.test(v)) v = v.slice(1, -1);
      env[m[1]] = v;
    }
  }
  return env;
}

const env = loadEnv();
const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) are required.');
  process.exit(2);
}
const ref = new URL(url).hostname.split('.')[0];
if (ref !== EXPECTED_REF) {
  console.error(`Wrong project: ${ref} (expected ${EXPECTED_REF}). Nothing checked.`);
  process.exit(2);
}

const WELCOME = ['welcome_status', 'welcome_template_id', 'welcome_message_id', 'welcome_claimed_at', 'welcome_sent_at', 'welcome_attempts', 'welcome_error'];
const REQUEST_FILE1 = ['idempotency_key', 'brevo_contact_id', 'brevo_sync_status', 'brevo_sync_attempts', 'brevo_sync_error', 'brevo_synced_at', ...WELCOME, 'next_retry_at', 'is_test'];
const NEWSLETTER_FILE1 = ['airtable_record_id', 'airtable_sync_status', 'airtable_sync_attempts', 'airtable_sync_error', 'airtable_synced_at', 'confirmation_sent_at', 'confirmation_attempts', ...WELCOME, 'next_retry_at', 'is_test'];
const FILE2 = ['master_record_id', 'master_transferred_at', 'staging_deleted_at'];
const TABLES = {
  corporate_innovation_requests: [REQUEST_FILE1, FILE2],
  startup_acceleration_requests: [REQUEST_FILE1, FILE2],
  giveback_requests: [REQUEST_FILE1, FILE2],
  job_applications: [REQUEST_FILE1, []],
  newsletter_subscribers: [NEWSLETTER_FILE1, []],
};

const headers = { apikey: key, Authorization: `Bearer ${key}` };
const hasColumn = async (table, col) => (await fetch(`${url}/rest/v1/${table}?select=${col}&limit=0`, { headers })).status === 200;

console.log(`project ${ref} — mode: ${before ? 'before migration' : 'after migration'}\n`);
let ok = true;
for (const [table, [file1, file2]] of Object.entries(TABLES)) {
  const head = await fetch(`${url}/rest/v1/${table}?select=*`, { method: 'HEAD', headers: { ...headers, Prefer: 'count=exact' } });
  if (head.status !== 200) {
    console.log(` FAIL ${table}: table not readable (HTTP ${head.status})`);
    ok = false;
    continue;
  }
  const rows = (head.headers.get('content-range') || '').split('/')[1] ?? '?';
  const miss1 = [];
  for (const c of file1) if (!(await hasColumn(table, c))) miss1.push(c);
  const miss2 = [];
  for (const c of file2) if (!(await hasColumn(table, c))) miss2.push(c);
  const applied1 = miss1.length === 0;
  const applied2 = file2.length === 0 || miss2.length === 0;
  const good = before ? miss1.length === file1.length && miss2.length === file2.length : applied1 && applied2;
  if (!good) ok = false;
  const f1 = applied1 ? `file1 ${file1.length}/${file1.length}` : `file1 missing ${miss1.length}/${file1.length}`;
  const f2 = file2.length ? (applied2 ? ` · file2 3/3` : ` · file2 missing ${miss2.length}/3`) : '';
  console.log(` ${good ? 'ok  ' : 'FAIL'} ${table.padEnd(30)} rows=${rows} · ${f1}${f2}`);
  if (!good && !before && (miss1.length || miss2.length)) console.log(`      missing: ${[...miss1, ...miss2].join(', ')}`);
}
const reviews = await fetch(`${url}/rest/v1/reviews?select=*`, { method: 'HEAD', headers });
console.log(`\n info reviews table: ${reviews.status === 200 ? 'present' : 'absent'} (review form stays off until it exists)`);
const verdict = before
  ? (ok ? 'no realign column present yet' : 'some realign columns already exist')
  : (ok ? 'realign files 1 and 2 applied' : 'realign not (fully) applied');
console.log(`\n${ok ? 'PASS' : 'FAIL'} — ${verdict}`);
process.exit(ok ? 0 : 1);
