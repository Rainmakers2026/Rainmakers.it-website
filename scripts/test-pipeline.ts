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
    return json({ records: [{ id: `rec${body.records[0].fields['SUPABASE ID'].slice(-6)}` }] });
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
    assert.equal((await again.json()).state, 'already_confirmed');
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

  console.error = origError;
  console.log(`\n${n} pipeline tests passed`);
}

main().catch((err) => {
  console.error = origError;
  console.error(err);
  process.exit(1);
});
