/**
 * CRM pipeline of 2026-12-01 (lib/pipeline): website → Supabase (one table per form, newsletter_subscribers) →
 * Airtable staging + Brevo list + welcome template. Real route handlers; Supabase (PostgREST), Airtable and Brevo are
 * in-memory fakes: no network, no credentials, no email sent. Run: npm run test:pipeline
 */
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://project.supabase.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test_only';
process.env.BREVO_API_KEY = 'xkeysib-test-only';
process.env.BREVO_FROM_EMAIL = 'noreply@example.test';
process.env.NEXT_PUBLIC_SITE_URL = 'https://site.example.test';
process.env.AIRTABLE_SYNC_PAT = 'pat-sync-test-only';
process.env.CRM_SYNC_AIRTABLE_ENABLED = '1';
process.env.CRM_SYNC_BREVO_ENABLED = '1';
process.env.CRM_WELCOME_ENABLED = '1';
process.env.CRM_TEST_RECIPIENTS = 'tester@example.com, other@example.com';
process.env.NEWSLETTER_LINK_SECRET = 'x'.repeat(40);
process.env.CRON_SECRET = 'cron-test-only';
delete process.env.VERCEL_ENV; // test environment → Preview rules (allowlist, is_test)

type Row = Record<string, unknown> & { id: string };
const db: Record<string, Row[]> = {};
const calls: { url: string; method: string; body: unknown }[] = [];
let failAirtable = 0;
let failBrevoContacts = 0;
let brevoEmailMode: 'ok' | 'fail' | 'lost' = 'ok';
let brevoDoiMode: 'ok' | 'fail' | 'lost' | 'unauthorized' | 'forbidden' = 'ok';
const brevoEvents: Record<string, string> = {};
let uid = 0;
const newId = () => `00000000-0000-4000-8000-${String(++uid).padStart(12, '0')}`;
const json = (data: unknown, status = 200) => new Response(data === undefined ? '' : JSON.stringify(data), { status });

function filterRows(rows: Row[], params: URLSearchParams) {
  return rows.filter((r) => {
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'or', 'and'].includes(k)) continue;
      const [op, ...rest] = v.split('.');
      const val = rest.join('.');
      if (op === 'eq' && String(r[k]) !== val) return false;
      if (op === 'in' && !val.slice(1, -1).split(',').includes(String(r[k]))) return false;
      if (op === 'is' && val === 'null' && r[k] != null) return false;
    }
    return true;
  });
}

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(String(input));
  const method = init?.method ?? 'GET';
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
  calls.push({ url: url.toString(), method, body });
  // ── Supabase PostgREST ──
  if (url.host === 'project.supabase.test' && url.pathname.startsWith('/rest/v1/')) {
    const table = url.pathname.slice('/rest/v1/'.length);
    const rows = (db[table] ??= []);
    if (method === 'POST') {
      if (body.idempotency_key && rows.some((r) => r.idempotency_key === body.idempotency_key)) return json({ code: '23505' }, 409);
      if (body.email && table === 'newsletter_subscribers' && rows.some((r) => r.email === body.email)) return json({ code: '23505' }, 409);
      const row: Row = {
        id: newId(),
        created_at: new Date().toISOString(),
        airtable_record_id: null,
        airtable_sync_status: 'PENDING',
        airtable_sync_attempts: 0,
        brevo_contact_id: null,
        brevo_sync_status: 'PENDING',
        brevo_sync_attempts: 0,
        welcome_status: 'PENDING',
        welcome_attempts: 0,
        welcome_claimed_at: null,
        welcome_message_id: null,
        next_retry_at: null,
        confirmation_sent_at: null,
        double_opt_in_confirmed: false,
        ...body,
      };
      rows.push(row);
      return json([row], 201);
    }
    const hit = filterRows(rows, url.searchParams);
    if (method === 'PATCH') {
      hit.forEach((r) => Object.assign(r, body));
      return json(hit);
    }
    return json(hit);
  }
  if (url.pathname.startsWith('/storage/v1/')) return json({});
  // ── Airtable ──
  if (url.host === 'api.airtable.com') {
    if (failAirtable > 0) {
      failAirtable--;
      return json({ error: { type: 'SERVER_ERROR' } }, 503);
    }
    if (body?.records) return json({ records: [{ id: `rec${body.records[0].fields['SUPABASE ID'].slice(-6)}` }] });
    // move of an unsubscribed record: read-back, lookup by SUPABASE ID in SUBSCRIBED, delete
    if (method === 'GET' && url.searchParams.has('filterByFormula')) return json({ records: [{ id: 'recSUBSCRIBED0001' }] });
    return json({ id: url.pathname.split('/').at(-1), deleted: method === 'DELETE' });
  }
  // ── Brevo ──
  if (url.host === 'api.brevo.com') {
    if (url.pathname === '/v3/contacts' && method === 'POST') {
      if (failBrevoContacts > 0) {
        failBrevoContacts--;
        return json({ code: 'internal_error' }, 500);
      }
      return json({ id: 4242 }, 201);
    }
    if (url.pathname.endsWith('/contacts/remove')) return json({ contacts: { success: body.emails } }, 201);
    if (url.pathname === '/v3/smtp/email') {
      if (body.templateId === 18) {
        // double opt-in template: 400 = definite refusal, 504 = ambiguous (maybe accepted)
        if (brevoDoiMode === 'fail') return json({ code: 'invalid_parameter' }, 400);
        if (brevoDoiMode === 'lost') return json({ code: 'gateway_timeout' }, 504);
        if (brevoDoiMode === 'unauthorized') return json({ code: 'unauthorized' }, 401);
        if (brevoDoiMode === 'forbidden') return json({ code: 'permission_denied' }, 403);
        return json({ messageId: '<msg-doi@brevo>' }, 201);
      }
      if (body.templateId) {
        if (brevoEmailMode === 'fail') return json({ code: 'invalid_parameter' }, 400);
        brevoEvents[body.tags[0]] = '<msg-welcome@brevo>';
        if (brevoEmailMode === 'lost') return json({ code: 'gateway_timeout' }, 504);
        return json({ messageId: '<msg-welcome@brevo>' }, 201);
      }
      return json({ messageId: '<msg-tx@brevo>' }, 201); // confirmation email / team notification
    }
    if (url.pathname === '/v3/smtp/statistics/events') {
      const tag = url.searchParams.get('tags') ?? '';
      return json({ events: brevoEvents[tag] ? [{ messageId: brevoEvents[tag], event: 'requests' }] : [] });
    }
    if (url.pathname.startsWith('/v3/contacts/')) return json({ id: 4242 });
  }
  throw new Error(`unexpected fetch ${method} ${url}`);
}) as typeof fetch;

const logs: string[] = [];
const origError = console.error;
console.error = (...a: unknown[]) => logs.push(a.map(String).join(' '));
console.info = () => {};

const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
};
let ip = 0;
const startup = (over: Record<string, unknown> = {}) => ({
  form: 'startup', locale: 'it', idempotencyKey: crypto.randomUUID(), sourcePage: '/it', utm: {},
  firstName: 'Marta', lastName: 'Rossi', email: 'tester@example.com', organizationName: 'Acme', organizationWebsite: 'acme.it',
  playerType: 'startup', industry: 'fintech', country: 'IT', startupStage: 'seed', documentLink: 'https://acme.it/deck.pdf',
  privacy: true, newsletterOptIn: false, editorialInterests: [], elapsedMs: 5000, ...over,
});
const form = (payload: unknown) => {
  const fd = new FormData();
  fd.set('payload', JSON.stringify(payload));
  return fd;
};
const post = (path: string, body: BodyInit, h: Record<string, string> = {}) =>
  new Request(`http://localhost${path}`, { method: 'POST', headers: { 'x-real-ip': `10.9.0.${++ip}`, referer: `http://localhost/it`, ...h }, body });
const postJson = (path: string, data: unknown) => post(path, JSON.stringify(data), { 'content-type': 'application/json' });
const of = (host: string, path?: string) => calls.filter((c) => c.url.includes(host) && (!path || c.url.includes(path)));

let n = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  calls.length = 0;
  logs.length = 0;
  failAirtable = 0;
  failBrevoContacts = 0;
  brevoEmailMode = 'ok';
  brevoDoiMode = 'ok';
  await fn();
  n++;
  process.stdout.write(`✓ ${name}\n`);
}

async function main() {
  const join = await import('../app/api/join/route');
  const newsletter = await import('../app/api/newsletter/route');
  const confirmRoute = await import('../app/api/newsletter/confirm/route');
  const unsubRoute = await import('../app/api/newsletter/unsubscribe/route');
  const cron = await import('../app/api/cron/crm-sync/route');
  const links = await import('../lib/crm/links');
  const { AIRTABLE_TABLE, BREVO_LIST, BREVO_TEMPLATE } = await import('../lib/pipeline/config');

  await test('1. startup form → startup_acceleration_requests, then Airtable ACCELERATE + Brevo list 10 + welcome template 7', async () => {
    const r = await join.POST(post('/api/join', form(startup())));
    assert.equal(r.status, 200);
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.email, 'tester@example.com');
    assert.equal(row.company_name, 'Acme');
    assert.equal(row.startup_stage, 'Seed');
    assert.equal(row.is_test, true, 'Preview submissions are test records');
    assert.match(String(row.source), /PREVIEW TEST/);
    assert.equal(row.privacy_acknowledged, true);
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.equal(row.brevo_sync_status, 'SYNCED');
    assert.equal(row.welcome_status, 'SENT');
    const at = of('api.airtable.com')[0];
    assert.ok(at.url.endsWith(`/${AIRTABLE_TABLE.startup_acceleration_requests}`), 'ACCELERATE YOUR STARTUP table');
    const fields = (at.body as { records: { fields: Record<string, unknown> }[] }).records[0].fields;
    assert.equal(fields['SUPABASE ID'], row.id);
    assert.match(String(fields.FORM), /^\[TEST PREVIEW\] Accelera la tua startup/);
    for (const k of ['APPROVAZIONE MANUALE', 'REVIEW STATUS', 'MASTER RECORD ID', 'NOTE INTERNE']) assert.ok(!(k in fields), `${k} never written`);
    assert.deepEqual((of('api.brevo.com', '/v3/contacts')[0].body as { listIds: number[] }).listIds, [BREVO_LIST.startup_acceleration_requests]);
    const mail = of('api.brevo.com', '/smtp/email').find((c) => (c.body as { templateId?: number }).templateId)!;
    assert.equal((mail.body as { templateId: number }).templateId, BREVO_TEMPLATE.startup_acceleration_requests);
    assert.deepEqual((mail.body as { to: { email: string }[] }).to.map((t) => t.email), ['tester@example.com'], 'one recipient only');
  });

  await test('2. the four forms (+ invest) land in their own tables, Airtable tables and Brevo lists', async () => {
    const cases = [
      ['company', 'corporate_innovation_requests', { playerType: 'institution', organizationName: 'Big Co', innovationObjective: 'open_innovation', startupStage: undefined, documentLink: undefined }],
      ['giveback', 'giveback_requests', { contribution: 'mentoring', organizationName: undefined, playerType: undefined, documentLink: undefined }],
      ['job', 'job_applications', { experience: '3_5', jobArea: 'advisory', industry: undefined, playerType: undefined, organizationName: undefined, linkedin: 'https://linkedin.com/in/x' }],
    ] as const;
    for (const [formKey, table, over] of cases) {
      calls.length = 0;
      const r = await join.POST(post('/api/join', form(startup({ form: formKey, ...over }))));
      assert.equal(r.status, 200, `${formKey} ${r.status === 200 ? '' : JSON.stringify(await r.clone().json())}`);
      await settle();
      const row = db[table].at(-1)!;
      assert.equal(row.welcome_status, 'SENT', formKey);
      assert.ok(of('api.airtable.com')[0].url.endsWith(`/${AIRTABLE_TABLE[table]}`), `${formKey} → its Airtable table`);
      assert.deepEqual((of('api.brevo.com', '/v3/contacts')[0].body as { listIds: number[] }).listIds, [BREVO_LIST[table]]);
    }
    assert.equal(db.job_applications.at(-1)!.linkedin_url, 'https://linkedin.com/in/x');
  });

  await test('3. same submission twice (double click / retry): one row, one welcome, duplicate answer', async () => {
    const p = startup();
    await join.POST(post('/api/join', form(p)));
    await settle();
    const before = db.startup_acceleration_requests.length;
    calls.length = 0;
    const r = await join.POST(post('/api/join', form(p)));
    assert.deepEqual(await r.json(), { ok: true, duplicate: true });
    await settle();
    assert.equal(db.startup_acceleration_requests.length, before);
    assert.equal(of('api.brevo.com', '/smtp/email').length, 0, 'no second email');
  });

  await test('4. same person, new legitimate request → new row and a new welcome', async () => {
    const before = db.startup_acceleration_requests.length;
    await join.POST(post('/api/join', form(startup())));
    await settle();
    assert.equal(db.startup_acceleration_requests.length, before + 1);
    assert.equal(db.startup_acceleration_requests.at(-1)!.welcome_status, 'SENT');
  });

  await test('5. Preview: address outside the test allowlist → stored and synced, welcome BLOCKED, no email to it', async () => {
    await join.POST(post('/api/join', form(startup({ email: 'real.person@company.it' }))));
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.equal(row.brevo_sync_status, 'SYNCED');
    assert.equal(row.welcome_status, 'BLOCKED');
    // only the internal notification to the team inbox carries the address (as reply-to); nothing is sent TO it
    assert.ok(!of('api.brevo.com', '/smtp/email').some((c) => (c.body as { to: { email: string }[] }).to.some((t) => t.email === 'real.person@company.it')));
  });

  await test('6. Airtable down → Brevo and welcome still done; the retry job syncs Airtable later', async () => {
    failAirtable = 1;
    await join.POST(post('/api/join', form(startup())));
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.airtable_sync_status, 'ERROR');
    assert.equal(row.brevo_sync_status, 'SYNCED');
    assert.equal(row.welcome_status, 'SENT');
    row.next_retry_at = null;
    const r = await cron.GET(new Request('http://localhost/api/cron/crm-sync', { headers: { authorization: 'Bearer cron-test-only' } }));
    assert.equal(r.status, 200);
    assert.equal(row.airtable_sync_status, 'SYNCED');
  });

  await test('7. Brevo down → Airtable still synced; welcome waits for Brevo; the retry job completes both', async () => {
    failBrevoContacts = 1;
    await join.POST(post('/api/join', form(startup())));
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.equal(row.brevo_sync_status, 'ERROR');
    assert.equal(row.welcome_status, 'PENDING');
    row.next_retry_at = null;
    await cron.GET(new Request('http://localhost/api/cron/crm-sync', { headers: { authorization: 'Bearer cron-test-only' } }));
    assert.equal(row.brevo_sync_status, 'SYNCED');
    assert.equal(row.welcome_status, 'SENT');
  });

  await test('8. welcome answer lost → not re-sent blindly: found in Brevo by its tag and marked SENT', async () => {
    brevoEmailMode = 'lost';
    await join.POST(post('/api/join', form(startup())));
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.welcome_status, 'SENDING', 'a 504 is neither a success nor a failure: outcome unknown');
    // 15+ minutes later the retry job looks the send up in Brevo instead of sending again
    Object.assign(row, { welcome_claimed_at: new Date(Date.now() - 20 * 60_000).toISOString(), next_retry_at: null });
    brevoEmailMode = 'ok';
    calls.length = 0;
    await cron.GET(new Request('http://localhost/api/cron/crm-sync', { headers: { authorization: 'Bearer cron-test-only' } }));
    assert.equal(row.welcome_status, 'SENT');
    assert.equal(of('api.brevo.com', '/smtp/email').filter((c) => (c.body as { templateId?: number }).templateId).length, 0, 'no second send');
  });

  await test('9. retry job requires CRON_SECRET', async () => {
    assert.equal((await cron.GET(new Request('http://localhost/api/cron/crm-sync'))).status, 401);
  });

  await test('10. newsletter: pending + confirmation email (signed link); no Airtable, no Brevo list before confirming', async () => {
    const r = await newsletter.POST(postJson('/api/newsletter', { email: ' Tester@Example.com ', firstName: 'Ada', lastName: 'Bianchi', interests: [], locale: 'it', consent: true, elapsedMs: 5000 }));
    assert.deepEqual(await r.json(), { ok: true, state: 'pending' });
    const row = db.newsletter_subscribers.at(-1)!;
    assert.equal(row.email, 'tester@example.com');
    assert.equal(row.subscription_status, 'PENDING');
    assert.equal(row.newsletter_consent, true);
    const mail = of('api.brevo.com', '/smtp/email')[0].body as { htmlContent: string; templateId?: number };
    assert.ok(!mail.templateId, 'the confirmation is not the welcome template');
    assert.match(mail.htmlContent, /newsletter\/confirm\?token=/);
    assert.equal(of('api.airtable.com').length, 0);
    assert.equal(of('api.brevo.com', '/v3/contacts').length, 0);
  });

  await test('11. newsletter: confirm → SUBSCRIBED → Airtable NEWSLETTER SUBSCRIBED USERS + Brevo list 6 + welcome template 5, once', async () => {
    const row = db.newsletter_subscribers.at(-1)!;
    const token = links.confirmToken(row.id, 48)!;
    const r = await confirmRoute.POST(postJson('/api/newsletter/confirm', { token }));
    const j = await r.json();
    assert.equal(j.state, 'confirmed');
    assert.equal(j.welcomeEmail, true, 'welcome on: the page may announce the welcome email');
    assert.ok(String(j.unsubscribeUrl).includes(`c=${row.id}`));
    await settle();
    assert.equal(row.subscription_status, 'SUBSCRIBED');
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.ok(of('api.airtable.com')[0].url.endsWith(`/${AIRTABLE_TABLE.newsletter_subscribers}`));
    assert.deepEqual((of('api.brevo.com', '/v3/contacts')[0].body as { listIds: number[] }).listIds, [BREVO_LIST.newsletter_subscribers]);
    const welcome = of('api.brevo.com', '/smtp/email').filter((c) => (c.body as { templateId?: number }).templateId === BREVO_TEMPLATE.newsletter_subscribers);
    assert.equal(welcome.length, 1);
    calls.length = 0;
    const again = await confirmRoute.POST(postJson('/api/newsletter/confirm', { token }));
    const againJson = await again.json();
    assert.deepEqual([againJson.state, againJson.welcomeEmail], ['already_confirmed', false]);
    await settle();
    assert.equal(of('api.brevo.com', '/smtp/email').length, 0, 'double click: no second welcome');
  });

  await test('12. newsletter: forged / expired token refused; subscribe again while subscribed → "already"', async () => {
    assert.equal((await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: 'nope' }))).status, 400);
    const row = db.newsletter_subscribers.at(-1)!;
    const forged = `${row.id}.zzzzzz.${'A'.repeat(43)}`;
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: forged }))).json()).state, 'invalid');
    const r = await newsletter.POST(postJson('/api/newsletter', { email: 'tester@example.com', firstName: 'Ada', lastName: 'Bianchi', interests: [], locale: 'it', consent: true, elapsedMs: 5000 }));
    assert.equal((await r.json()).state, 'already');
  });

  await test('13. unsubscribe: signed link → UNSUBSCRIBED, removed from the Gocce list only, Airtable updated', async () => {
    const row = db.newsletter_subscribers.at(-1)!;
    const url = new URL(links.unsubscribeUrl('https://site.example.test', 'it', row.id)!);
    const r = await unsubRoute.POST(postJson('/api/newsletter/unsubscribe', { c: url.searchParams.get('c'), t: url.searchParams.get('t') }));
    assert.equal((await r.json()).state, 'unsubscribed');
    await settle();
    assert.equal(row.subscription_status, 'UNSUBSCRIBED');
    const rm = of('api.brevo.com', '/contacts/remove');
    assert.equal(rm.length, 1);
    assert.ok(rm[0].url.includes(`/lists/${BREVO_LIST.newsletter_subscribers}/`), 'Gocce list only (never Rainforest Radar)');
    assert.equal((of('api.airtable.com')[0].body as { records: { fields: Record<string, unknown> }[] }).records[0].fields['STATUS 2'], 'UNSUBSCRIBED');
  });

  await test('14. request form with the newsletter box: pending subscription + confirmation, never subscribed directly', async () => {
    await join.POST(post('/api/join', form(startup({ email: 'other@example.com', newsletterOptIn: true }))));
    await settle();
    const sub = db.newsletter_subscribers.find((r) => r.email === 'other@example.com')!;
    assert.equal(sub.subscription_status, 'PENDING');
    assert.ok(!of('api.brevo.com', '/v3/contacts').some((c) => (c.body as { listIds?: number[] }).listIds?.includes(6)), 'not in the Gocce list');
  });

  await test('15. validation, honeypot and cross-origin: nothing stored', async () => {
    const before = db.startup_acceleration_requests.length;
    assert.equal((await join.POST(post('/api/join', form(startup({ email: 'x' }))))).status, 422);
    assert.deepEqual(await (await join.POST(post('/api/join', form(startup({ company_website_hp: 'bot' }))))).json(), { ok: true });
    assert.equal((await join.POST(post('/api/join', form(startup()), { origin: 'https://evil.example' }))).status, 403);
    assert.equal(db.startup_acceleration_requests.length, before);
  });

  await test('16. never a write to the master RAINMAKERS OS or to Italian Rainforest lists/templates', async () => {
    const pipe = await import('../lib/pipeline/airtable');
    const brevo = await import('../lib/pipeline/brevo');
    assert.ok(!Object.values(AIRTABLE_TABLE).includes('tblrIdWOLLeGADUuP'));
    assert.deepEqual(await brevo.removeFromList('a@b.it', 7), { ok: false, error: 'list_not_allowed', retryable: false });
    assert.deepEqual(await brevo.sendTemplate({ templateId: 2, email: 'a@b.it', name: null, subject: 's', tag: 't', params: {} }), { ok: false, error: 'template_not_allowed', retryable: false });
    assert.equal(typeof pipe.upsertAirtable, 'function');
  });

  await test('17. no key, token or address in the logs', async () => {
    failAirtable = 1;
    failBrevoContacts = 1;
    await join.POST(post('/api/join', form(startup())));
    await settle();
    const all = logs.join('\n');
    for (const secret of ['pat-sync-test-only', 'xkeysib-test-only', 'sb_secret_test_only', 'tester@example.com']) assert.ok(!all.includes(secret), secret);
  });

  await test('18. simulated sends (CRM_EMAIL_DRY_RUN=1): Supabase, Airtable and Brevo list run for real, no email leaves', async () => {
    process.env.CRM_EMAIL_DRY_RUN = '1';
    const origInfo = console.info;
    console.info = () => {};
    try {
      await join.POST(post('/api/join', form(startup({ email: 'other@example.com', newsletterOptIn: true }))));
      await settle();
      const row = db.startup_acceleration_requests.at(-1)!;
      assert.equal(row.airtable_sync_status, 'SYNCED');
      assert.equal(row.brevo_sync_status, 'SYNCED');
      assert.equal(row.welcome_status, 'SIMULATED');
      assert.match(String(row.welcome_message_id), /^simulated:rm-welcome-/);
      assert.equal(of('api.brevo.com', '/smtp/email').length, 0, 'no welcome, no confirmation, no team notification sent');
      assert.equal(db.newsletter_subscribers.find((r) => r.email === 'other@example.com')!.subscription_status, 'PENDING');
    } finally {
      delete process.env.CRM_EMAIL_DRY_RUN;
      console.info = origInfo;
    }
  });

  await test('19. Brevo attributes: only FIRSTNAME/LASTNAME + RM_* (never Italian Rainforest’s SUPABASE_ID/SOURCE_FORM); welcome sender override', async () => {
    const before = of('api.brevo.com', '/v3/contacts').length;
    assert.equal(before, 0);
    await join.POST(post('/api/join', form(startup())));
    await settle();
    let attrs = (of('api.brevo.com', '/v3/contacts')[0].body as { attributes: Record<string, unknown> }).attributes;
    assert.deepEqual(Object.keys(attrs).sort(), ['FIRSTNAME', 'LASTNAME'], 'RM_* off until created in Brevo');
    calls.length = 0;
    process.env.BREVO_RM_ATTRIBUTES = '1';
    process.env.BREVO_WELCOME_SENDER_EMAIL = 'info@rainmakers.it';
    try {
      await join.POST(post('/api/join', form(startup())));
      await settle();
      attrs = (of('api.brevo.com', '/v3/contacts')[0].body as { attributes: Record<string, unknown> }).attributes;
      const row = db.startup_acceleration_requests.at(-1)!;
      assert.equal(attrs.RM_SUPABASE_ID, `startup_acceleration_requests:${row.id}`);
      assert.equal(attrs.RM_FORM, 'Accelera la tua startup');
      assert.equal(attrs.RM_ORGANIZATION, 'Acme');
      assert.equal(attrs.RM_LANGUAGE, 'it');
      assert.ok(!('RM_NEWSLETTER_CONSENT' in attrs), 'a form request is not a newsletter consent');
      for (const k of ['SUPABASE_ID', 'SOURCE_FORM', 'PLAYER_TYPE', 'INDUSTRY']) assert.ok(!(k in attrs), `${k} never written`);
      const mail = of('api.brevo.com', '/smtp/email').find((c) => (c.body as { templateId?: number }).templateId)!;
      assert.deepEqual((mail.body as { sender: unknown }).sender, { email: 'info@rainmakers.it', name: 'Il team di Rainmakers' });
    } finally {
      delete process.env.BREVO_RM_ATTRIBUTES;
      delete process.env.BREVO_WELCOME_SENDER_EMAIL;
    }
  });

  // ── Double opt-in with Brevo template 18 (BREVO_DOI_TEMPLATE_ID) ──
  process.env.CRM_TEST_RECIPIENTS += ', doi-401@example.com, doi-403@example.com, doi-it@example.com, doi-en@example.com, doi-lost@example.com, doi-fail@example.com, doi-bad@example.com, doi-dry@example.com, doi-sw1@example.com, doi-sw2@example.com';
  type Mail = { templateId?: number; params?: Record<string, string>; htmlContent?: string; subject?: string; to: { email: string }[]; tags: string[] };
  const mails = () => of('api.brevo.com', '/smtp/email').map((c) => c.body as Mail);
  const subscribeAs = async (email: string, locale: 'it' | 'en', firstName = 'Ada') =>
    ({ state: ((await (await newsletter.POST(postJson('/api/newsletter', { email, firstName, lastName: 'Bianchi', interests: [], locale, consent: true, elapsedMs: 5000 }))).json()) as { state: string }).state });
  const rowOf = (email: string) => db.newsletter_subscribers.find((r) => r.email === email)!;
  const tokenOf = (url: string) => new URL(url).searchParams.get('token')!;
  process.env.BREVO_DOI_TEMPLATE_ID = '18';

  await test('20. DOI IT: template 18, DOIurl = IT page, DOIurl_IT / DOIurl_EN with the same token, names; nothing else before confirming', async () => {
    assert.deepEqual(await subscribeAs('doi-it@example.com', 'it'), { state: 'pending' });
    const row = rowOf('doi-it@example.com');
    assert.equal(row.subscription_status, 'PENDING');
    assert.ok(row.confirmation_sent_at, 'confirmation recorded');
    const m = mails();
    assert.equal(m.length, 1, 'one email only');
    assert.equal(m[0].templateId, 18);
    assert.ok(!m[0].htmlContent && !m[0].subject, 'template content and subject, not the HTML fallback');
    assert.equal(m[0].to[0].email, 'doi-it@example.com');
    const p = m[0].params!;
    assert.deepEqual(Object.keys(p).sort(), ['DOIurl', 'DOIurl_EN', 'DOIurl_IT', 'FIRSTNAME', 'LASTNAME']);
    assert.equal(p.DOIurl, p.DOIurl_IT);
    assert.match(p.DOIurl_IT, /^https:\/\/site\.example\.test\/it\/newsletter\/confirm\?token=/);
    assert.match(p.DOIurl_EN, /^https:\/\/site\.example\.test\/en\/newsletter\/confirm\?token=/);
    assert.equal(tokenOf(p.DOIurl_IT), tokenOf(p.DOIurl_EN), 'same signed token for both languages');
    assert.equal(p.FIRSTNAME, 'Ada');
    assert.equal(p.LASTNAME, 'Bianchi');
    await settle();
    assert.equal(of('api.airtable.com').length, 0, 'no Airtable before confirming');
    assert.equal(of('api.brevo.com', '/v3/contacts').length, 0, 'not in list 6 before confirming');
    assert.ok(!mails().some((x) => x.templateId === BREVO_TEMPLATE.newsletter_subscribers), 'no welcome before confirming');
  });

  await test('21. DOI EN: DOIurl = EN page; IT and EN links both present', async () => {
    assert.deepEqual(await subscribeAs('doi-en@example.com', 'en', 'John'), { state: 'pending' });
    const p = mails()[0].params!;
    assert.equal(p.DOIurl, p.DOIurl_EN);
    assert.match(p.DOIurl, /\/en\/newsletter\/confirm\?token=/);
    assert.match(p.DOIurl_IT, /\/it\/newsletter\/confirm\?token=/);
    assert.equal(p.FIRSTNAME, 'John');
  });

  await test('22. DOI tokens: GET never confirms; expired / altered refused; POST from the EN button confirms → Airtable, list 6, welcome 5, team notice; repeat → no duplicate', async () => {
    const row = rowOf('doi-en@example.com');
    calls.length = 0;
    await subscribeAs('doi-en@example.com', 'en', 'John'); // within 10 minutes: no new email
    assert.equal(mails().length, 0, 'pending_recent: no second confirmation');
    const sent = links.confirmToken(row.id, 48)!;
    const get = confirmRoute.GET();
    assert.equal(get.status, 405, 'opening a link (GET) does not confirm');
    assert.equal(row.subscription_status, 'PENDING');
    const expired = links.confirmToken(row.id, -1)!;
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: expired }))).json()).state, 'expired');
    const altered = sent.slice(0, -2) + (sent.endsWith('AA') ? 'BB' : 'AA');
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: altered }))).json()).state, 'invalid');
    assert.equal(row.subscription_status, 'PENDING');
    const r = await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: sent }));
    assert.equal((await r.json()).state, 'confirmed');
    await settle();
    assert.equal(row.subscription_status, 'SUBSCRIBED');
    assert.equal(row.double_opt_in_confirmed, true);
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.deepEqual((of('api.brevo.com', '/v3/contacts')[0].body as { listIds: number[] }).listIds, [6]);
    const welcome = mails().filter((x) => x.templateId === 5);
    assert.equal(welcome.length, 1, 'welcome 5 once');
    assert.ok(mails().some((x) => !x.templateId && x.tags[0] === 'newsletter-team'), 'internal notice of the confirmed subscription');
    calls.length = 0;
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: sent }))).json()).state, 'already_confirmed');
    await settle();
    assert.equal(mails().length, 0, 'second click: no welcome, no notice');
    assert.equal(of('api.brevo.com', '/v3/contacts').length, 0);
  });

  await test('23. DOI ambiguous error (504): no HTML fallback, no duplicate; a new request within 10 min sends nothing', async () => {
    brevoDoiMode = 'lost';
    assert.deepEqual(await subscribeAs('doi-lost@example.com', 'it'), { state: 'email_failed' });
    assert.equal(mails().length, 1, 'only the template attempt');
    assert.equal(mails()[0].templateId, 18);
    assert.ok(rowOf('doi-lost@example.com').confirmation_sent_at, 'maybe delivered: recorded');
    calls.length = 0;
    brevoDoiMode = 'ok';
    assert.deepEqual(await subscribeAs('doi-lost@example.com', 'it'), { state: 'pending_recent' });
    assert.equal(mails().length, 0);
  });

  await test('24. DOI definite refusal (400): HTML confirmation once, same link; unset variable → HTML', async () => {
    brevoDoiMode = 'fail';
    assert.deepEqual(await subscribeAs('doi-fail@example.com', 'en'), { state: 'pending' });
    const m = mails();
    assert.equal(m.length, 2);
    assert.equal(m[0].templateId, 18);
    assert.ok(!m[1].templateId);
    assert.match(m[1].htmlContent!, /\/en\/newsletter\/confirm\?token=/);
    calls.length = 0;
    delete process.env.BREVO_DOI_TEMPLATE_ID;
    try {
      const row = rowOf('doi-fail@example.com');
      row.confirmation_sent_at = new Date(Date.now() - 11 * 60_000).toISOString();
      assert.deepEqual(await subscribeAs('doi-fail@example.com', 'en'), { state: 'pending' });
      assert.equal(mails().length, 1);
      assert.ok(!mails()[0].templateId, 'no variable: HTML built by the code');
    } finally {
      process.env.BREVO_DOI_TEMPLATE_ID = '18';
    }
  });

  await test('24b. DOI 401 / 403 (key, permission): no HTML fallback, nothing else sent, error logged', async () => {
    for (const [mode, email] of [['unauthorized', 'doi-401@example.com'], ['forbidden', 'doi-403@example.com']] as const) {
      calls.length = 0;
      brevoDoiMode = mode;
      assert.deepEqual(await subscribeAs(email, 'it'), { state: 'email_failed' });
      assert.equal(mails().length, 1, `${mode}: the template attempt only`);
      assert.equal(mails()[0].templateId, 18);
      assert.equal(rowOf(email).confirmation_sent_at, null, 'not recorded as sent');
      assert.ok(logs.some((l) => l.includes('no fallback')));
    }
  });

  await test('25. BREVO_DOI_TEMPLATE_ID other than 18 (e.g. Italian Rainforest 10/11) → never sent, HTML used, logged', async () => {
    const brevo = await import('../lib/pipeline/brevo');
    for (const id of [2, 10, 11, 99]) assert.deepEqual(await brevo.sendTemplate({ templateId: id, email: 'a@b.it', name: null, tag: 't', params: {} }), { ok: false, error: 'template_not_allowed', retryable: false });
    calls.length = 0;
    process.env.BREVO_DOI_TEMPLATE_ID = '11';
    try {
      assert.deepEqual(await subscribeAs('doi-bad@example.com', 'it'), { state: 'pending' });
      assert.equal(mails().length, 1);
      assert.ok(!mails()[0].templateId);
      assert.ok(logs.some((l) => l.includes('BREVO_DOI_TEMPLATE_ID refused')));
    } finally {
      process.env.BREVO_DOI_TEMPLATE_ID = '18';
    }
  });

  await test('26. DOI protections: CRM_EMAIL_DRY_RUN → simulated, nothing sent; Preview: address outside CRM_TEST_RECIPIENTS → nothing sent', async () => {
    process.env.CRM_EMAIL_DRY_RUN = '1';
    try {
      assert.deepEqual(await subscribeAs('doi-dry@example.com', 'it'), { state: 'pending' });
      assert.equal(mails().length, 0);
    } finally {
      delete process.env.CRM_EMAIL_DRY_RUN;
    }
    assert.deepEqual(await subscribeAs('stranger@example.org', 'it'), { state: 'email_failed' });
    assert.equal(mails().length, 0, 'never to an address outside the allowlist');
  });

  await test('27. kill switches after confirming: Brevo sync off → no list, no welcome (Airtable still); welcome off → list only', async () => {
    let lastConfirm: { state?: string; welcomeEmail?: boolean } = {};
    const confirmAs = async (email: string) => {
      await subscribeAs(email, 'it');
      const row = rowOf(email);
      calls.length = 0;
      lastConfirm = await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: links.confirmToken(row.id, 48)! }))).json();
      await settle();
      return row;
    };
    process.env.CRM_SYNC_BREVO_ENABLED = '0';
    try {
      const row = await confirmAs('doi-sw1@example.com');
      assert.equal(row.subscription_status, 'SUBSCRIBED');
      assert.deepEqual([lastConfirm.state, lastConfirm.welcomeEmail], ['confirmed', false], 'Brevo off: the page must not announce a welcome email');
      assert.equal(row.airtable_sync_status, 'SYNCED');
      assert.equal(of('api.brevo.com', '/v3/contacts').length, 0);
      assert.ok(!mails().some((x) => x.templateId === 5));
    } finally {
      process.env.CRM_SYNC_BREVO_ENABLED = '1';
    }
    process.env.CRM_WELCOME_ENABLED = '0';
    try {
      await confirmAs('doi-sw2@example.com');
      assert.deepEqual([lastConfirm.state, lastConfirm.welcomeEmail], ['confirmed', false], 'welcome off: no welcome email announced');
      assert.equal(of('api.brevo.com', '/v3/contacts').length, 1);
      assert.ok(!mails().some((x) => x.templateId === 5));
    } finally {
      process.env.CRM_WELCOME_ENABLED = '1';
    }
  });
  delete process.env.BREVO_DOI_TEMPLATE_ID;

  await test('28. request form answer: welcomeEmail only while the welcome emails are on (the page never promises one otherwise)', async () => {
    assert.equal((await (await join.POST(post('/api/join', form(startup())))).json()).welcomeEmail, true);
    await settle();
    for (const [k, v] of [['CRM_WELCOME_ENABLED', '0'], ['CRM_SYNC_BREVO_ENABLED', '0']] as const) {
      process.env[k] = v;
      try {
        const j = await (await join.POST(post('/api/join', form(startup())))).json();
        assert.deepEqual([j.ok, j.welcomeEmail], [true, false], `${k} off → no confirmation email announced`);
        await settle();
      } finally {
        process.env[k] = '1';
      }
    }
  });

  await test('29. shared Supabase: each environment only processes its own rows (is_test = Preview, never Production rows)', async () => {
    failAirtable = 1;
    await join.POST(post('/api/join', form(startup())));
    await settle();
    const row = db.startup_acceleration_requests.at(-1)!;
    assert.equal(row.airtable_sync_status, 'ERROR');
    // calls that concern this row: Airtable record with its SUPABASE ID, or a PATCH of the row itself
    const about = (id: string) => calls.filter((c) => (c.method !== 'GET' && c.url.includes(id)) || JSON.stringify(c.body ?? '').includes(id)).length;
    const cronRun = () => cron.GET(new Request('http://localhost/api/cron/crm-sync', { headers: { authorization: 'Bearer cron-test-only' } }));
    // a Production row (is_test false) seen by the Preview job: not touched, nothing sent anywhere
    Object.assign(row, { is_test: false, next_retry_at: null });
    calls.length = 0;
    await cronRun();
    assert.equal(row.airtable_sync_status, 'ERROR');
    assert.equal(about(row.id), 0, 'no Airtable / Brevo / Supabase update for a Production row');
    // a Preview row seen by the Production job: not touched either
    Object.assign(row, { is_test: true });
    process.env.VERCEL_ENV = 'production';
    try {
      calls.length = 0;
      await cronRun();
      assert.equal(row.airtable_sync_status, 'ERROR');
      assert.equal(about(row.id), 0, 'no Airtable / Brevo / Supabase update for a Preview row from Production');
    } finally {
      delete process.env.VERCEL_ENV;
    }
    // back in its own environment the row is retried normally
    await cronRun();
    assert.equal(row.airtable_sync_status, 'SYNCED');
  });

  await test('31. forms switch: off by default in Production → 503 forms_unavailable with the e-mail contact, nothing stored or sent', async () => {
    const before = Object.values(db).reduce((n, rows) => n + rows.length, 0);
    process.env.VERCEL_ENV = 'production';
    try {
      const rs = [
        await join.POST(post('/api/join', form(startup()))),
        await newsletter.POST(postJson('/api/newsletter', { email: 'tester@example.com', firstName: 'Ada', lastName: 'B', interests: [], locale: 'it', consent: true, elapsedMs: 5000 })),
        await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: 'x' })),
        await unsubRoute.POST(postJson('/api/newsletter/unsubscribe', { token: 'x' })),
      ];
      for (const r of rs) assert.deepEqual([r.status, (await r.json()).error], [503, 'forms_unavailable']);
      process.env.NEXT_PUBLIC_FORMS = 'on';
      assert.equal((await join.POST(post('/api/join', form(startup())))).status, 200, 'NEXT_PUBLIC_FORMS=on re-enables');
      await settle();
    } finally {
      delete process.env.VERCEL_ENV;
      delete process.env.NEXT_PUBLIC_FORMS;
    }
    assert.equal(Object.values(db).reduce((n, rows) => n + rows.length, 0), before + 1, 'only the re-enabled submission is stored');
    const { resolveForms } = await import('../lib/feature-switches');
    assert.deepEqual([resolveForms(undefined, 'production'), resolveForms(undefined, 'preview'), resolveForms('on', 'production'), resolveForms('off', 'preview')], [false, true, true, false]);
  });

  await test('30. Gocce: simultaneous requests for the same address → one row, one confirmation email, never a 500', async () => {
    const addr = 'race@example.com';
    process.env.CRM_TEST_RECIPIENTS += `, ${addr}`;
    const fire = (n: number, email = addr) =>
      Promise.all(Array.from({ length: n }, () => newsletter.POST(postJson('/api/newsletter', { email, firstName: 'Ada', lastName: 'Bianchi', interests: [], locale: 'it', consent: true, elapsedMs: 5000 }))));
    const toAddr = () => of('api.brevo.com', '/smtp/email').filter((c) => (c.body as { to: { email: string }[] }).to[0].email === addr).length;
    // first-ever request, 4 at once (double click + two tabs): the unique email index refuses the extra inserts
    let rs = await fire(4);
    let states = await Promise.all(rs.map(async (r) => [r.status, ((await r.json()) as { state: string }).state].join(' ')));
    assert.ok(rs.every((r) => r.status === 200), `no 500 / 503: ${states.join(', ')}`);
    assert.equal(states.filter((x) => x === '200 pending').length, 1, 'exactly one request sends the confirmation');
    assert.equal(db.newsletter_subscribers.filter((r) => r.email === addr).length, 1, 'one row');
    assert.equal(toAddr(), 1, 'one confirmation email');
    // same address, mixed case, while that confirmation is recent → nothing new
    calls.length = 0;
    rs = await fire(2, 'RACE@Example.com');
    assert.ok(rs.every((r) => r.status === 200));
    assert.equal(toAddr(), 0);
    // existing row (unsubscribed, old confirmation): 3 new requests at once → one claim, one email
    Object.assign(db.newsletter_subscribers.find((r) => r.email === addr)!, { subscription_status: 'UNSUBSCRIBED', confirmation_sent_at: new Date(Date.now() - 86_400_000).toISOString() });
    calls.length = 0;
    rs = await fire(3);
    states = await Promise.all(rs.map(async (r) => [r.status, ((await r.json()) as { state: string }).state].join(' ')));
    assert.ok(rs.every((r) => r.status === 200), states.join(', '));
    assert.equal(states.filter((x) => x === '200 pending').length, 1, `one claim: ${states.join(', ')}`);
    assert.equal(toAddr(), 1, 'one confirmation email');
    const row = db.newsletter_subscribers.find((r) => r.email === addr)!;
    assert.equal(row.subscription_status, 'PENDING');
    assert.equal(db.newsletter_subscribers.filter((r) => r.email === addr).length, 1);
    // a send stopped before Brevo (Preview: address outside the allowlist) releases the claim: no 10-minute lock
    const out = 'race-out@example.com';
    db.newsletter_subscribers.push({ ...row, id: newId(), email: out, subscription_status: 'UNSUBSCRIBED', confirmation_sent_at: null });
    rs = await fire(1, out);
    assert.equal(((await rs[0].json()) as { state: string }).state, 'email_failed');
    assert.equal(db.newsletter_subscribers.find((r) => r.email === out)!.confirmation_sent_at, null, 'claim released');
  });

  await test('32. Brevo webhook "unsubscribed": list 6 → UNSUBSCRIBED + removed from list 6 only; other list, unknown address, other event → nothing', async () => {
    const webhook = await import('../app/api/webhooks/brevo/route');
    process.env.BREVO_WEBHOOK_SECRET = 'webhook-secret-test-only';
    const addr = 'webhook@example.com';
    const sub: Row = { ...db.newsletter_subscribers.at(-1)!, id: newId(), email: addr, subscription_status: 'SUBSCRIBED', brevo_sync_status: 'SYNCED', airtable_record_id: null, airtable_sync_status: 'SYNCED', is_test: true };
    db.newsletter_subscribers.push(sub);
    const hook = (event: unknown) =>
      webhook.POST(new Request('http://localhost/api/webhooks/brevo', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer webhook-secret-test-only' }, body: JSON.stringify(event) }));
    // Italian Rainforest's list (7): ignored, row untouched, no Brevo call
    assert.deepEqual(await (await hook({ event: 'unsubscribed', email: addr, list_id: [7] })).json(), { ok: true, ignored: 'other_list' });
    assert.deepEqual(await (await hook({ event: 'delivered', email: addr, list_id: [6] })).json(), { ok: true, ignored: true });
    assert.deepEqual(await (await hook({ event: 'unsubscribed', email: 'nobody@example.com', list_id: [6] })).json(), { ok: true, state: 'not_found' });
    await settle();
    assert.equal(sub.subscription_status, 'SUBSCRIBED');
    assert.equal(of('api.brevo.com').length, 0);
    // the Gocce list (6), address in another case: unsubscribed, removal queued from list 6 only
    assert.deepEqual(await (await hook({ event: 'unsubscribed', email: 'WebHook@Example.com', list_id: [6] })).json(), { ok: true, state: 'unsubscribed' });
    await settle();
    assert.equal(sub.subscription_status, 'UNSUBSCRIBED');
    const rm = of('api.brevo.com', '/contacts/remove');
    assert.equal(rm.length, 1);
    assert.ok(rm[0].url.includes(`/lists/${BREVO_LIST.newsletter_subscribers}/`));
    assert.equal(of('api.brevo.com', '/smtp/email').length, 0, 'no email on unsubscribe');
    // repeated event (Brevo retries): already, nothing else
    calls.length = 0;
    assert.deepEqual(await (await hook({ event: 'unsubscribed', email: addr, list_id: [6] })).json(), { ok: true, state: 'already' });
    await settle();
    assert.equal(of('api.brevo.com').length, 0);
    delete process.env.BREVO_WEBHOOK_SECRET;
  });

  await test('33. QA real-email plan (docs/release/QA_REAL_EMAIL_PLAN.md) simulated: exact emails per recipient, nobody outside the allowlist', async () => {
    // Same matrix as the plan, with fake Brevo + fake SMTP: A = requester (5 forms, Gocce box), B = Gocce footer EN
    const smtp = await import('../lib/notify/smtp');
    const smtpSent: { to: string; subject: string }[] = [];
    smtp.setTestTransport({
      sendMail: (async (m: { to: string; subject: string }) => {
        smtpSent.push({ to: m.to, subject: m.subject });
        return { accepted: [m.to], rejected: [], messageId: '<qa@smtp>' };
      }) as never,
      verify: (async () => true) as never,
    });
    const saved = { ...process.env };
    Object.assign(process.env, {
      BREVO_SMTP_HOST: 'smtp-relay.example.test', BREVO_SMTP_USER: 'u', BREVO_SMTP_PASSWORD: 'p', BREVO_SMTP_FROM: 'info@rainmakers.it',
      INTERNAL_NOTIFICATION_EMAIL: 'info@rainmakers.it', INTERNAL_NOTIFICATION_DRY_RUN: '0', CRM_EMAIL_DRY_RUN: '0',
      CRM_TEST_RECIPIENTS: 'qa-a@example.com,qa-b@example.com',
    });
    delete process.env.BREVO_DOI_TEMPLATE_ID; // plan: HTML confirmation (template 18 inactive); with 18 the count is the same
    const A = 'qa-a@example.com';
    const B = 'qa-b@example.com';
    const idCompany = crypto.randomUUID();
    const reqs = [
      startup({ form: 'company', email: A, idempotencyKey: idCompany, playerType: 'institution', organizationName: 'RM E2E TEST', innovationObjective: 'open_innovation', startupStage: undefined, documentLink: undefined }),
      startup({ form: 'invest', email: A, playerType: 'vc', investmentTicket: '100k_500k', organizationName: 'RM E2E TEST', industry: 'fintech', country: 'IT', startupStage: undefined, documentLink: undefined }),
      startup({ email: A }),
      startup({ form: 'giveback', email: A, contribution: 'mentoring', organizationName: undefined, playerType: undefined, documentLink: undefined, newsletterOptIn: true }),
      startup({ form: 'job', email: A, experience: '3_5', jobArea: 'advisory', industry: undefined, playerType: undefined, organizationName: undefined, linkedin: 'https://linkedin.com/in/x' }),
    ];
    for (const p of reqs) {
      const r = await join.POST(post('/api/join', form(p)));
      assert.equal(r.status, 200, `${p.form}: ${JSON.stringify(await r.clone().json())}`);
      await settle();
    }
    // double click on the first request: nothing new
    assert.equal((await (await join.POST(post('/api/join', form(reqs[0])))).json()).duplicate, true);
    // A confirms the Gocce box
    const subA = db.newsletter_subscribers.find((r) => r.email === A)!;
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: links.confirmToken(subA.id, 48)! }))).json()).state, 'confirmed');
    await settle();
    // B: footer EN → confirm → again (already) → unsubscribe
    const nl = (email: string, locale: string) => newsletter.POST(postJson('/api/newsletter', { email, firstName: 'E2E', lastName: 'TEST', interests: [], locale, consent: true, elapsedMs: 5000 }));
    assert.equal((await (await nl(B, 'en')).json()).state, 'pending');
    const subB = db.newsletter_subscribers.find((r) => r.email === B)!;
    assert.equal((await (await confirmRoute.POST(postJson('/api/newsletter/confirm', { token: links.confirmToken(subB.id, 48)! }))).json()).state, 'confirmed');
    await settle();
    assert.equal((await (await nl(B, 'en')).json()).state, 'already');
    const u = new URL(links.unsubscribeUrl('https://site.example.test', 'en', subB.id)!);
    assert.equal((await (await unsubRoute.POST(postJson('/api/newsletter/unsubscribe', { c: u.searchParams.get('c'), t: u.searchParams.get('t') }))).json()).state, 'unsubscribed');
    await settle();
    // an address outside the allowlist (anyone on the public Preview): stored, never emailed — but info@ is notified
    assert.equal((await nl('qa-outsider@example.com', 'it')).status, 503);

    const brevoMails = of('api.brevo.com', '/smtp/email').map((c) => c.body as { to: { email: string }[]; templateId?: number; subject?: string });
    const to = (addr: string) => brevoMails.filter((m) => m.to[0].email === addr);
    assert.deepEqual(to(A).map((m) => m.templateId ?? 'html').sort(), [5, 6, 6, 7, 8, 9, 'html'].sort(), 'A: 5 welcomes (6, 6, 7, 8, 9) + 1 Gocce confirmation + welcome 5');
    assert.deepEqual(to(B).map((m) => m.templateId ?? 'html').sort(), [5, 'html'].sort(), 'B: 1 Gocce confirmation (EN) + welcome 5');
    assert.equal(to(B).find((m) => !m.templateId)!.subject, 'Confirm your subscription to Gocce di Innovazione');
    assert.equal(to('info@rainmakers.it').length, 2, 'info@: 2 "iscrizione confermata" notices (Brevo HTTP API)');
    assert.equal(to('qa-outsider@example.com').length, 0);
    assert.equal(brevoMails.length, 11, 'Brevo HTTP: 7 to A + 2 to B + 2 to info@');
    assert.ok(smtpSent.every((m) => m.to === 'info@rainmakers.it'));
    assert.deepEqual(smtpSent.map((m) => m.subject.replace('[TEST PREVIEW] [RAINMAKERS] ', '')), [
      'Nuova richiesta – Innova la tua azienda', 'Nuova richiesta – Innova la tua azienda', 'Nuova richiesta – Accelera la tua startup',
      'Nuova richiesta – Unisciti al Giveback', 'Nuova candidatura – Lavora con noi',
      'Nuova richiesta di iscrizione – Gocce di Innovazione', 'Nuova richiesta di iscrizione – Gocce di Innovazione',
    ], 'SMTP: 5 request notices + Gocce request of B + Gocce request of the outsider (the Gocce box of a request form sends none)');
    // Brevo lists: A in 9 (×2), 10, 11, 12 and 6; B in 6 then removed
    const lists = of('api.brevo.com', '/v3/contacts').filter((c) => c.method === 'POST' && !c.url.includes('/remove')).map((c) => `${(c.body as { email: string }).email}:${(c.body as { listIds: number[] }).listIds[0]}`);
    assert.deepEqual(lists.sort(), [`${A}:9`, `${A}:9`, `${A}:10`, `${A}:11`, `${A}:12`, `${A}:6`, `${B}:6`].sort());
    smtp.setTestTransport(null);
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  });

  await test('34. unsubscribe with CRM_NEWSLETTER_UNSUB_MOVE_ENABLED: history record in UNSUBSCRIBED, read back, then removed from SUBSCRIBED; failure → ERROR, SUBSCRIBED untouched', async () => {
    process.env.CRM_NEWSLETTER_UNSUB_MOVE_ENABLED = '1';
    const mk = (email: string) => {
      const row: Row = {
        id: newId(), created_at: '2026-12-01T10:00:00.000Z', email, first_name: 'Ada', last_name: 'Move', locale: 'en', is_test: true,
        newsletter_consent: true, newsletter_consent_at: '2026-12-01T10:00:00.000Z', newsletter_consent_version: 'v1', privacy_notice_version: 'p1',
        subscription_status: 'SUBSCRIBED', double_opt_in_confirmed: true, airtable_record_id: 'recSUBSCRIBED0001', airtable_sync_status: 'SYNCED', airtable_sync_attempts: 1,
        brevo_contact_id: 77, brevo_sync_status: 'SYNCED', brevo_sync_attempts: 1, welcome_status: 'SENT', welcome_attempts: 1, next_retry_at: null,
      };
      (db.newsletter_subscribers ??= []).push(row);
      return row;
    };
    const unsub = async (row: Row) => {
      const u = new URL(links.unsubscribeUrl('https://site.example.test', 'en', row.id)!);
      assert.equal((await (await unsubRoute.POST(postJson('/api/newsletter/unsubscribe', { c: u.searchParams.get('c'), t: u.searchParams.get('t') }))).json()).state, 'unsubscribed');
      await settle();
    };
    const row = mk('move@example.com');
    const start = calls.length;
    await unsub(row);
    const at = calls.slice(start).filter((c) => c.url.includes('api.airtable.com'));
    assert.deepEqual(at.map((c) => `${c.method} ${new URL(c.url).pathname.split('/')[3]}`), [
      'PATCH tblUKilcUieNgTvtd', 'GET tblUKilcUieNgTvtd', 'GET tblCMip5XHCfEcv03', 'DELETE tblCMip5XHCfEcv03',
    ]);
    const fields = (at[0].body as { records: { fields: Record<string, unknown> }[]; performUpsert: { fieldsToMergeOn: string[] } });
    assert.deepEqual(fields.performUpsert.fieldsToMergeOn, ['UNSUB KEY']);
    const f = fields.records[0].fields;
    assert.equal(f['UNSUB KEY'], `${row.id}:${row.unsubscribed_at}`);
    assert.equal(f['STATUS 2'], 'UNSUBSCRIBED');
    assert.equal(f.LANGUAGE, 'EN');
    assert.equal(f['ORIGINAL CONSENT DATE'], '2026-12-01T10:00:00.000Z');
    assert.equal(f['REGISTRATION DATE'], '2026-12-01T10:00:00.000Z');
    assert.equal(f['BREVO CONTACT ID'], '77');
    assert.equal(row.airtable_sync_status, 'SYNCED');
    assert.equal(row.airtable_record_id, null, 'no record left in SUBSCRIBED: a re-subscribe creates a new one');
    // the UNSUBSCRIBED write fails → ERROR, nothing deleted from SUBSCRIBED; the retry job completes the move
    const row2 = mk('move2@example.com');
    const s2 = calls.length;
    failAirtable = 1;
    await unsub(row2);
    assert.equal(row2.airtable_sync_status, 'ERROR');
    assert.ok(!calls.slice(s2).some((c) => c.url.includes('api.airtable.com') && c.method === 'DELETE'), 'SUBSCRIBED untouched');
    row2.next_retry_at = null;
    const s3 = calls.length;
    await cron.GET(new Request('https://site.example.test/api/cron/crm-sync', { headers: { authorization: 'Bearer cron-test-only' } }));
    assert.equal(row2.airtable_sync_status, 'SYNCED');
    assert.ok(calls.slice(s3).some((c) => c.url.includes('/tblCMip5XHCfEcv03/') && c.method === 'DELETE'), 'moved on retry');
    // switch off: the record in SUBSCRIBED is updated instead (STATUS 2 = UNSUBSCRIBED), never moved
    delete process.env.CRM_NEWSLETTER_UNSUB_MOVE_ENABLED;
    const row3 = mk('move3@example.com');
    const s4 = calls.length;
    await unsub(row3);
    const at3 = calls.slice(s4).filter((c) => c.url.includes('api.airtable.com'));
    assert.equal(at3.length, 1);
    assert.ok(at3[0].url.includes('tblCMip5XHCfEcv03') && at3[0].method === 'PATCH');
  });

  console.error = origError;
  console.log(`\n${n} pipeline tests passed`);
}

main().catch((err) => {
  console.error = origError;
  console.error(err);
  process.exit(1);
});
