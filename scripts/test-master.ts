/**
 * Flow C (lib/pipeline/master.ts): approved staging → master RAINMAKERS OS → staging cleanup ≥ 24 h.
 * Airtable and Supabase are in-memory fakes: no network, no credentials. Run: npm run test:master
 */
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://project.supabase.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test_only';
process.env.AIRTABLE_SYNC_PAT = 'pat-sync-test-only';
process.env.CRM_AIRTABLE_PAUSE_MS = '0';
delete process.env.VERCEL_ENV; // Preview rules
delete process.env.CRM_MASTER_TRANSFER_ENABLED;
delete process.env.CRM_MASTER_TARGET_TABLE_ID;
delete process.env.CRM_MASTER_REAL_TARGET_APPROVED;

const BASE = 'appvqTL4nbC6uzOQ6';
const MASTER = 'tblrIdWOLLeGADUuP';
const ISOLATED = 'tblISOLATEDTEST01';
const STAGING = { corporate_innovation_requests: 'tblEqAtJKrziauUJd', startup_acceleration_requests: 'tbl5nT4GMYFWI9zVK', giveback_requests: 'tblUCvnHUpEafb4sO', job_applications: 'tblpvKSsOcEYRclYn' };
const USERS_OUT = 'tblauVDOKjisCAmKb';
const brevoCalls: { path: string; body: unknown }[] = [];
const storageDeletes: unknown[] = [];
type Rec = { id: string; fields: Record<string, unknown> };
const at: Record<string, Rec[]> = {};
const sb: Record<string, Record<string, unknown>[]> = {};
const writes: { method: string; table: string }[] = [];
let n = 0;
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s });
const text = (s: string) => ({ name: s, type: 'singleLineText' });
const masterFields = [
  text('COMPANY NAME'), text('WEBSITE'), text('REFERENCE'), { name: 'SHORT DESCRIPTION', type: 'multilineText' }, text('INFORMATION SOURCE'),
  { name: 'MAIN TYPE', type: 'multipleSelects', options: { choices: [{ name: 'STARTUP' }, { name: 'VC' }, { name: 'CVC' }] } },
  text('SECONDARY TYPE'), text('ADDRESS'), text('REGION'), text('CITY'), text('EMAIL'), text('PHONE'), text('INDUSTRY'), text('STATUS'), text('GOOGLE MAPS LINK'), text('LOGO'),
];
const stagingFields = [
  ...masterFields.map((f) => text(f.name)),
  text('SUPABASE ID'), text('SUPABASE TABLE'), text('FORM'), text('ORGANIZZAZIONE DICHIARATA'), text('SITO WEB DICHIARATO'),
  { name: 'APPROVAZIONE MANUALE', type: 'checkbox' }, { name: 'REVIEW STATUS', type: 'checkbox' }, text('MASTER ACTION'), text('MASTER RECORD ID'),
  text('MASTER SYNC STATUS'), text('MASTER SYNC ERROR'), text('TRANSFERRED AT'), { name: 'DELETE AFTER', type: 'formula' },
];

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(String(input));
  const method = init?.method ?? 'GET';
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
  if (url.host === 'api.brevo.com') {
    brevoCalls.push({ path: url.pathname, body });
    return json({ contacts: { success: [] } });
  }
  if (url.host === 'project.supabase.test') {
    if (url.pathname.startsWith('/storage/')) {
      storageDeletes.push(body);
      return json([]);
    }
    const [, , , table] = url.pathname.split('/');
    const id = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');
    const isTest = url.searchParams.get('is_test');
    const rows = (sb[table] ??= []).filter((r) => r.id === id && (!isTest || String(r.is_test) === isTest.replace(/^eq\./, '')));
    if (method === 'PATCH') rows.forEach((r) => Object.assign(r, body));
    if (method === 'DELETE') sb[table] = sb[table].filter((r) => !rows.includes(r));
    return json(rows);
  }
  assert.equal(url.host, 'api.airtable.com');
  const parts = url.pathname.split('/').filter(Boolean); // v0, base|meta, ...
  if (parts[1] === 'meta')
    return json({ tables: [{ id: MASTER, fields: masterFields }, { id: ISOLATED, fields: masterFields }, ...Object.values(STAGING).map((id) => ({ id, fields: stagingFields }))] });
  assert.equal(parts[1], BASE);
  const table = parts[2];
  const recId = parts[3];
  const recs = (at[table] ??= []);
  if (method !== 'GET') writes.push({ method, table });
  if (method === 'POST') {
    if (Array.isArray(body.records)) {
      const created = body.records.map((x: { fields: Record<string, unknown> }) => ({ id: `rec${String(++n).padStart(14, '0')}`, fields: x.fields }));
      recs.push(...created);
      return json({ records: created });
    }
    const r = { id: `rec${String(++n).padStart(14, '0')}`, fields: body.fields };
    recs.push(r);
    return json(r);
  }
  if (method === 'PATCH') {
    const r = recs.find((x) => x.id === recId);
    if (!r) return json({ error: { type: 'NOT_FOUND' } }, 404);
    Object.assign(r.fields, body.fields);
    return json(r);
  }
  if (method === 'DELETE') {
    const i = recs.findIndex((x) => x.id === recId);
    if (i < 0) return json({ error: { type: 'NOT_FOUND' } }, 404);
    recs.splice(i, 1);
    return json({ id: recId, deleted: true });
  }
  if (recId) {
    const r = recs.find((x) => x.id === recId);
    return r ? json(r) : json({ error: { type: 'NOT_FOUND' } }, 404);
  }
  const f = url.searchParams.get('filterByFormula') ?? '';
  let list = recs;
  const key = /\{OUT KEY\}="([^"]+)"/.exec(f);
  if (key) list = recs.filter((r) => r.fields['OUT KEY'] === key[1]);
  else if (f.includes('"REJECT"')) list = recs.filter((r) => ['REJECT', 'DELETE'].includes(String(r.fields['MASTER ACTION'] ?? '').trim().toUpperCase()));
  else if (f.includes('{MASTER RECORD ID}=""')) list = recs.filter((r) => r.fields['APPROVAZIONE MANUALE'] === true && !r.fields['MASTER RECORD ID']);
  else if (f.includes('{MASTER SYNC STATUS}="SYNCED"'))
    list = recs.filter((r) => r.fields['APPROVAZIONE MANUALE'] === true && r.fields['MASTER SYNC STATUS'] === 'SYNCED' && r.fields['MASTER RECORD ID']);
  return json({ records: list });
}) as typeof fetch;

async function main() {
const m = await import('../lib/pipeline/master');
let passed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
}
const staging = (table: keyof typeof STAGING, fields: Record<string, unknown>): Rec => {
  const r: Rec = { id: `recSTG${String(++n).padStart(11, '0')}`, fields: { 'SUPABASE TABLE': table, FORM: 'Innova la tua azienda', ...fields } };
  (at[STAGING[table]] ??= []).push(r);
  return r;
};
const supa = (table: string, id: string): Record<string, unknown> => {
  const row: Record<string, unknown> = { id };
  (sb[table] ??= []).push(row);
  return row;
};

console.log('master transfer / cleanup');
await test('normalisation of domains and names', () => {
  assert.equal(m.normDomain('HTTPS://www.Acme.it/chi-siamo?x=1'), 'acme.it');
  assert.equal(m.normName('Acme S.r.l.'), m.normName('ACME srl'));
});
await test('transfer is off by default', async () => {
  assert.equal((await m.runMasterTransfer()).enabled, false);
});
process.env.CRM_MASTER_TRANSFER_ENABLED = '1';
await test('Preview: the real master is refused without explicit authorisation', async () => {
  assert.deepEqual((await m.runMasterTransfer()).tables, { error: 'real_master_not_authorised_outside_production' });
});
await test('a staging table can never be the target', async () => {
  process.env.CRM_MASTER_TARGET_TABLE_ID = STAGING.giveback_requests;
  assert.deepEqual((await m.runMasterTransfer()).tables, { error: 'target_not_allowed' });
});
process.env.CRM_MASTER_TARGET_TABLE_ID = ISOLATED;

const existing = { id: 'recEXISTING000001', fields: { 'COMPANY NAME': 'Beta Ventures', WEBSITE: 'https://beta.vc' } };
at[ISOLATED] = [existing];

const notApproved = staging('corporate_innovation_requests', { 'SUPABASE ID': 'u0', 'COMPANY NAME': 'Gamma', 'MASTER ACTION': 'CREATE' });
const noAction = staging('corporate_innovation_requests', { 'SUPABASE ID': 'u1', 'APPROVAZIONE MANUALE': true, 'COMPANY NAME': 'Delta' });
const create = staging('corporate_innovation_requests', {
  'SUPABASE ID': 'u2', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'CREATE', 'ORGANIZZAZIONE DICHIARATA': 'Acme S.r.l.', 'SITO WEB DICHIARATO': 'acme.it', 'MAIN TYPE': 'cvc',
  'NOTE INTERNE': 'never copied',
});
supa('corporate_innovation_requests', 'u2');
const dup = staging('startup_acceleration_requests', { 'SUPABASE ID': 'u3', 'SUPABASE TABLE': 'startup_acceleration_requests', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'CREATE', 'COMPANY NAME': 'Other name', WEBSITE: 'www.beta.vc/' });
const update = staging('giveback_requests', { 'SUPABASE ID': 'u4', 'SUPABASE TABLE': 'giveback_requests', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'UPDATE', 'COMPANY NAME': 'BETA VENTURES', CITY: 'Milano' });
supa('giveback_requests', 'u4');
const badType = staging('giveback_requests', { 'SUPABASE ID': 'u5', 'SUPABASE TABLE': 'giveback_requests', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'CREATE', 'COMPANY NAME': 'Zeta', 'MAIN TYPE': 'UNICORN' });

await test('approved records go to the isolated target; the rules hold', async () => {
  const r = await m.runMasterTransfer();
  assert.equal(r.target, 'isolated');
  assert.equal(notApproved.fields['MASTER SYNC STATUS'], undefined, 'not approved: untouched');
  assert.equal(noAction.fields['MASTER SYNC STATUS'], 'NOT READY');
  // CREATE with declared fallbacks, only master fields, MAIN TYPE as multi-select
  const created = at[ISOLATED].find((x) => x.id === create.fields['MASTER RECORD ID'])!;
  assert.deepEqual(created.fields, { 'COMPANY NAME': 'Acme S.r.l.', WEBSITE: 'acme.it', 'MAIN TYPE': ['CVC'] });
  assert.equal(create.fields['MASTER SYNC STATUS'], 'SYNCED');
  assert.equal(create.fields['REVIEW STATUS'], true, 'checkbox REVIEW STATUS ticked');
  assert.ok(!Number.isNaN(Date.parse(String(create.fields['TRANSFERRED AT']))));
  assert.equal(sb.corporate_innovation_requests[0].master_record_id, created.id, 'Supabase registry');
  // duplicate by domain → no creation
  assert.equal(dup.fields['MASTER SYNC STATUS'], 'ERROR');
  assert.match(String(dup.fields['MASTER SYNC ERROR']), /duplicato.*recEXISTING000001/);
  // UPDATE: exactly one match, only the provided fields
  assert.equal(update.fields['MASTER RECORD ID'], existing.id);
  assert.deepEqual(existing.fields, { 'COMPANY NAME': 'BETA VENTURES', WEBSITE: 'https://beta.vc', CITY: 'Milano' });
  assert.match(String(badType.fields['MASTER SYNC ERROR']), /UNICORN/);
  assert.equal(at[ISOLATED].length, 2, 'one creation only');
  assert.ok(!writes.some((w) => w.table === MASTER), 'real master never written');
});
await test('a second run creates nothing new (idempotent)', async () => {
  const before = writes.filter((w) => w.table === ISOLATED).length;
  await m.runMasterTransfer();
  assert.equal(writes.filter((w) => w.table === ISOLATED).length, before);
});
await test('"[TEST PREVIEW]" records never reach the real master', async () => {
  delete process.env.CRM_MASTER_TARGET_TABLE_ID;
  process.env.CRM_MASTER_REAL_TARGET_APPROVED = '1';
  const t = staging('corporate_innovation_requests', { 'SUPABASE ID': 'u6', FORM: '[TEST PREVIEW] Innova la tua azienda', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'CREATE', 'COMPANY NAME': 'Test Co' });
  await m.runMasterTransfer();
  assert.equal(t.fields['MASTER SYNC STATUS'], 'ERROR');
  assert.ok(!(at[MASTER] ?? []).some((r) => r.fields['COMPANY NAME'] === 'Test Co'), 'test record not in the real master');
  t.fields['APPROVAZIONE MANUALE'] = false;
  delete process.env.CRM_MASTER_REAL_TARGET_APPROVED;
  process.env.CRM_MASTER_TARGET_TABLE_ID = ISOLATED;
});

await test('cleanup: nothing before 24 h, dry-run by default, then delete with the registry', async () => {
  const t0 = Date.parse(String(create.fields['TRANSFERRED AT']));
  const early = await m.runStagingCleanup(t0 + 23 * 3600_000);
  assert.equal(early.mode, 'dry-run');
  assert.ok(JSON.stringify(early).includes('skip:too_early') && !JSON.stringify(early).includes('would_delete'));
  const dry = await m.runStagingCleanup(t0 + 25 * 3600_000);
  const corp = dry.tables.corporate_innovation_requests as { record: string; outcome: string }[];
  assert.equal(corp.find((x) => x.record === create.id)?.outcome, 'would_delete');
  assert.ok(at[STAGING.corporate_innovation_requests].includes(create), 'dry-run deletes nothing');
  // UPDATE record whose Supabase registry is set too → also eligible; HR / newsletter tables are never read
  process.env.CRM_STAGING_CLEANUP = 'delete';
  const del = await m.runStagingCleanup(t0 + 25 * 3600_000);
  assert.equal((del.tables.corporate_innovation_requests as { outcome: string }[])[0].outcome, 'deleted');
  assert.ok(!at[STAGING.corporate_innovation_requests].includes(create));
  assert.ok(sb.corporate_innovation_requests[0].staging_deleted_at, 'Supabase row kept and marked');
  assert.ok(at[STAGING.corporate_innovation_requests].includes(notApproved) && at[STAGING.corporate_innovation_requests].includes(noAction), 'others kept');
});
await test('cleanup refuses without registry, without master record, with an error pending', async () => {
  const t0 = Date.now() - 48 * 3600_000;
  const base = { 'APPROVAZIONE MANUALE': true, 'MASTER SYNC STATUS': 'SYNCED', 'TRANSFERRED AT': new Date(t0).toISOString(), 'SUPABASE TABLE': 'startup_acceleration_requests' };
  const noRegistry = staging('startup_acceleration_requests', { ...base, 'SUPABASE ID': 'u7', 'MASTER RECORD ID': existing.id });
  supa('startup_acceleration_requests', 'u7');
  const noMaster = staging('startup_acceleration_requests', { ...base, 'SUPABASE ID': 'u8', 'MASTER RECORD ID': 'recMISSING0000001' });
  supa('startup_acceleration_requests', 'u8').master_record_id = 'recMISSING0000001';
  const withError = staging('startup_acceleration_requests', { ...base, 'SUPABASE ID': 'u9', 'MASTER RECORD ID': existing.id, 'MASTER SYNC ERROR': 'x' });
  const r = JSON.stringify(await m.runStagingCleanup());
  assert.match(r, /registry_mismatch/);
  assert.match(r, /master_record_not_found/);
  assert.match(r, /error_pending/);
  for (const x of [noRegistry, noMaster, withError]) assert.ok(at[STAGING.startup_acceleration_requests].includes(x));
  delete process.env.CRM_STAGING_CLEANUP;
});

console.log('exits → RM - USERS OUT');
process.env.SUPABASE_URL = 'https://project.supabase.test';
process.env.BREVO_API_KEY = 'xkeysib-test-only';
process.env.CRM_SYNC_BREVO_ENABLED = '1';
const outRecs = () => at[USERS_OUT] ?? [];
const exitStart = writes.length; // earlier tests wrote to the real master on purpose (explicit authorisation)
await test('exits are off by default; the transfer skips REJECT / DELETE without touching them', async () => {
  assert.equal((await m.runUsersOut()).enabled, false);
  const r = staging('giveback_requests', { 'SUPABASE ID': 'x0', 'SUPABASE TABLE': 'giveback_requests', 'APPROVAZIONE MANUALE': true, 'MASTER ACTION': 'reject', REVIEWER: 'Ch' });
  const t = await m.runMasterTransfer();
  assert.match(JSON.stringify(t), /skip:exit_action/);
  assert.equal(r.fields['MASTER SYNC STATUS'], undefined);
  at[STAGING.giveback_requests].splice(at[STAGING.giveback_requests].indexOf(r), 1);
});
process.env.CRM_USERS_OUT_ENABLED = '1';
const T = '[TEST PREVIEW] Innova la tua azienda';
await test('REJECT: OUT record (RIFIUTATA, with notes), staging deleted, Supabase row kept and marked', async () => {
  const row = supa('corporate_innovation_requests', 'r1');
  Object.assign(row, { is_test: true, created_at: '2026-12-01T10:00:00Z', email: 'a@example.com', staging_deleted_at: null });
  const rec = staging('corporate_innovation_requests', { 'SUPABASE ID': 'r1', FORM: T, 'MASTER ACTION': 'REJECT', REVIEWER: 'Charlotte', 'ORGANIZZAZIONE DICHIARATA': 'Acme', EMAIL: 'a@example.com', 'NOTE INTERNE': 'fuori target' });
  const r = await m.runUsersOut(new Date('2026-12-22T09:00:00Z'));
  assert.match(JSON.stringify(r), /moved\(rifiutata\)/);
  const out = outRecs().find((x) => x.fields['OUT KEY'] === 'corporate_innovation_requests:r1')!;
  assert.equal(out.fields.MOTIVO, 'RIFIUTATA');
  assert.equal(out.fields.ORGANIZZAZIONE, 'Acme');
  assert.equal(out.fields['NOTE REVISORE'], 'fuori target');
  assert.equal(out.fields['DATA RICHIESTA'], '2026-12-01T10:00:00Z');
  assert.ok(String(out.fields.Name).startsWith('[TEST PREVIEW] RIFIUTATA'));
  assert.ok(!at[STAGING.corporate_innovation_requests].includes(rec), 'staging deleted');
  assert.ok(sb.corporate_innovation_requests.includes(row) && row.staging_deleted_at, 'Supabase row kept and marked');
  assert.equal(brevoCalls.length, 0, 'REJECT never touches Brevo');
});
await test('DELETE: OUT record without personal data; Brevo list removal, document, Supabase row and staging erased', async () => {
  const row = supa('job_applications', 'd1');
  Object.assign(row, { is_test: true, created_at: '2026-12-02T10:00:00Z', email: 'b@example.com', cv_storage_path: 'job/d1/cv.pdf' });
  const rec = staging('job_applications', { 'SUPABASE ID': 'd1', 'SUPABASE TABLE': 'job_applications', FORM: '[TEST PREVIEW] Lavora con noi', 'MASTER ACTION': 'Delete', REVIEWER: 'Charlotte', EMAIL: 'b@example.com', 'INTERNAL NOTES': 'richiesta via mail' });
  await m.runUsersOut();
  const out = outRecs().find((x) => x.fields['OUT KEY'] === 'job_applications:d1')!;
  assert.equal(out.fields.MOTIVO, 'CANCELLAZIONE');
  const blob = JSON.stringify(out.fields);
  assert.ok(!blob.includes('b@example.com') && !blob.includes('richiesta via mail') && !('EMAIL' in out.fields), 'no personal data');
  assert.deepEqual(brevoCalls.map((c) => c.path), ['/v3/contacts/lists/12/contacts/remove'], 'only the form list (12), contact never deleted');
  assert.deepEqual(storageDeletes, [{ prefixes: ['job/d1/cv.pdf'] }]);
  assert.ok(!sb.job_applications.some((x) => x.id === 'd1'), 'Supabase row deleted');
  assert.ok(!at[STAGING.job_applications].includes(rec), 'staging deleted');
});
await test('idempotent and safe: an OUT record already there is reused; a failed step leaves ERROR and the staging record', async () => {
  // retry after a crash between "OUT created" and "staging deleted": no second OUT record
  const prior = { id: 'recOUTPRIOR000001', fields: { 'OUT KEY': 'giveback_requests:i1', MOTIVO: 'RIFIUTATA' } };
  (at[USERS_OUT] ??= []).push(prior);
  supa('giveback_requests', 'i1').is_test = true;
  const rec = staging('giveback_requests', { 'SUPABASE ID': 'i1', 'SUPABASE TABLE': 'giveback_requests', FORM: T, 'MASTER ACTION': 'REJECT', REVIEWER: 'Ch' });
  const before = outRecs().length;
  await m.runUsersOut();
  assert.equal(outRecs().length, before, 'no duplicate');
  assert.ok(!at[STAGING.giveback_requests].includes(rec));
  // no REVIEWER → NOT READY, nothing written elsewhere
  const noRev = staging('giveback_requests', { 'SUPABASE ID': 'i2', 'SUPABASE TABLE': 'giveback_requests', FORM: T, 'MASTER ACTION': 'DELETE' });
  await m.runUsersOut();
  assert.equal(noRev.fields['MASTER SYNC STATUS'], 'NOT READY');
  assert.equal(outRecs().length, before);
  // Supabase row of the other environment → ERROR, nothing erased
  supa('giveback_requests', 'i3').is_test = false;
  const other = staging('giveback_requests', { 'SUPABASE ID': 'i3', 'SUPABASE TABLE': 'giveback_requests', FORM: T, 'MASTER ACTION': 'DELETE', REVIEWER: 'Ch' });
  await m.runUsersOut();
  assert.equal(other.fields['MASTER SYNC STATUS'], 'ERROR');
  assert.ok(sb.giveback_requests.some((x) => x.id === 'i3'));
});
await test('Preview handles only "[TEST PREVIEW]" records; the master and other tables are never written', async () => {
  const real = staging('startup_acceleration_requests', { 'SUPABASE ID': 'p1', 'SUPABASE TABLE': 'startup_acceleration_requests', FORM: 'Accelera la tua startup', 'MASTER ACTION': 'DELETE', REVIEWER: 'Ch' });
  const r = await m.runUsersOut();
  assert.match(JSON.stringify(r), /skip:other_environment/);
  assert.ok(at[STAGING.startup_acceleration_requests].includes(real));
  const allowed = new Set([...Object.values(STAGING), USERS_OUT, ISOLATED]);
  const mine = writes.slice(exitStart);
  assert.ok(mine.every((w) => allowed.has(w.table)), `writes only to staging, USERS OUT, isolated target: ${[...new Set(mine.map((w) => w.table))]}`);
  assert.ok(!mine.some((w) => w.table === MASTER));
});

console.log(`\n${passed} master tests passed`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
