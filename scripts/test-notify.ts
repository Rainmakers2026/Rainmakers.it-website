/**
 * The five internal SMTP triggers (lib/notify, 2026-12-01): real route handlers, the SMTP transport replaced by an
 * in-memory fake (no network, no email). Supabase is faked; the CRM steps (Airtable, Brevo lists, welcome) are off here
 * and covered by test-pipeline.ts. Run: npm run test:notify
 */
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://project.supabase.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test_only';
process.env.BREVO_API_KEY = 'xkeysib-test-only';
process.env.BREVO_FROM_EMAIL = 'noreply@example.test';
process.env.NEXT_PUBLIC_SITE_URL = 'https://site.example.test';
process.env.NEWSLETTER_LINK_SECRET = 'x'.repeat(40);
process.env.CRON_SECRET = 'cron-test-only';
process.env.CRM_TEST_RECIPIENTS = 'ada@example.com';
process.env.BREVO_SMTP_HOST = 'smtp-relay.example.test';
process.env.BREVO_SMTP_PORT = '587';
process.env.BREVO_SMTP_USER = 'smtp-user-test-only';
process.env.BREVO_SMTP_PASSWORD = 'smtp-password-test-only';
process.env.BREVO_SMTP_FROM = 'info@rainmakers.it';
process.env.INTERNAL_NOTIFICATION_EMAIL = 'info@rainmakers.it';
delete process.env.VERCEL_ENV;
delete process.env.CRM_SYNC_AIRTABLE_ENABLED;
delete process.env.CRM_SYNC_BREVO_ENABLED;
delete process.env.CRM_WELCOME_ENABLED;

type Row = Record<string, unknown> & { id: string };
const db: Record<string, Row[]> = {};
let supabaseDown = false;
let uid = 0;
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(String(input));
  const method = init?.method ?? 'GET';
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
  if (url.host === 'project.supabase.test' && url.pathname.startsWith('/rest/v1/')) {
    if (supabaseDown) return json({ code: 'PGRST204', message: 'column not found' }, 400);
    const rows = (db[url.pathname.slice('/rest/v1/'.length)] ??= []);
    if (method === 'POST') {
      if (body.idempotency_key && rows.some((r) => r.idempotency_key === body.idempotency_key)) return json({ code: '23505' }, 409);
      const row: Row = { id: `00000000-0000-4000-8000-${String(++uid).padStart(12, '0')}`, ...body };
      rows.push(row);
      return json([row], 201);
    }
    const hit = rows.filter((r) => [...url.searchParams].every(([k, v]) => ['select', 'limit', 'order'].includes(k) || !v.startsWith('eq.') || String(r[k]) === v.slice(3)));
    if (method === 'PATCH') hit.forEach((r) => Object.assign(r, body));
    return json(hit);
  }
  if (url.pathname.startsWith('/storage/v1/')) return json({});
  if (url.host === 'api.brevo.com') return json({ messageId: '<tx@brevo>' }, 201); // the visitor's confirmation email
  throw new Error(`unexpected fetch ${method} ${url}`);
}) as typeof fetch;

type Mail = { from: { name: string; address: string }; to: string; replyTo?: string; subject: string; html: string; text: string; headers: Record<string, string>; attachments?: unknown };
const sent: Mail[] = [];
let smtpMode: 'ok' | 'auth' | 'timeout' | 'rejected' = 'ok';
const logs: string[] = [];
console.error = (...a: unknown[]) => logs.push(a.map(String).join(' '));
console.info = (...a: unknown[]) => logs.push(a.map(String).join(' '));

let ip = 0;
const base = (over: Record<string, unknown> = {}) => ({
  locale: 'it', idempotencyKey: crypto.randomUUID(), sourcePage: '/it', utm: {},
  firstName: 'Marta', lastName: 'Rossi', email: 'marta.rossi@example.com', privacy: true, newsletterOptIn: false,
  editorialInterests: [], elapsedMs: 5000, ...over,
});
const FORMS = {
  company: { form: 'company', playerType: 'institution', organizationName: 'Big Co Spa', industry: 'fintech', country: 'IT', innovationObjective: 'open_innovation', message: 'Vorremmo un programma di open innovation.' },
  startup: { form: 'startup', playerType: 'startup', organizationName: 'Acme Srl', organizationWebsite: 'acme.it', industry: 'fintech', country: 'IT', startupStage: 'seed', documentLink: 'https://acme.it/deck.pdf' },
  giveback: { form: 'giveback', contribution: 'mentoring', industry: 'fintech', country: 'IT' },
  job: { form: 'job', experience: '3_5', jobArea: 'advisory', linkedin: 'https://linkedin.com/in/marta', documentLink: 'https://example.com/marta-cv.pdf' },
} as const;
const fd = (payload: unknown) => {
  const f = new FormData();
  f.set('payload', JSON.stringify(payload));
  return f;
};
const post = (path: string, body: BodyInit, h: Record<string, string> = {}) =>
  new Request(`http://localhost${path}`, { method: 'POST', headers: { 'x-real-ip': `10.8.0.${++ip}`, referer: 'http://localhost/it', ...h }, body });
const postJson = (path: string, data: unknown) => post(path, JSON.stringify(data), { 'content-type': 'application/json' });

let n = 0;
async function test(name: string, fn: () => Promise<void>) {
  sent.length = 0;
  logs.length = 0;
  smtpMode = 'ok';
  supabaseDown = false;
  await fn();
  n++;
  process.stdout.write(`✓ ${name}\n`);
}

async function main() {
  const smtp = await import('../lib/notify/smtp');
  const internal = await import('../lib/notify/internal');
  smtp.setTestTransport({
    sendMail: (async (m: Mail) => {
      if (smtpMode === 'auth') throw Object.assign(new Error('Invalid login'), { code: 'EAUTH', responseCode: 535 });
      if (smtpMode === 'timeout') throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
      sent.push(m);
      return smtpMode === 'rejected' ? { accepted: [], rejected: [m.to], messageId: '<x@smtp>' } : { accepted: [m.to], rejected: [], messageId: '<ok@smtp-relay.brevo.com>' };
    }) as never,
    verify: (async () => true) as never,
  });
  const join = await import('../app/api/join/route');
  const newsletter = await import('../app/api/newsletter/route');

  const SUBJECTS = {
    company: '[TEST PREVIEW] [RAINMAKERS] Nuova richiesta – Innova la tua azienda',
    startup: '[TEST PREVIEW] [RAINMAKERS] Nuova richiesta – Accelera la tua startup',
    giveback: '[TEST PREVIEW] [RAINMAKERS] Nuova richiesta – Unisciti al Giveback',
    job: '[TEST PREVIEW] [RAINMAKERS] Nuova candidatura – Lavora con noi',
  };

  await test('1–4. each request form → exactly one email, right subject, to info@, from "Rainmakers Website" <info@>, reply-to the visitor', async () => {
    for (const key of Object.keys(FORMS) as (keyof typeof FORMS)[]) {
      sent.length = 0;
      const r = await join.POST(post('/api/join', fd(base(FORMS[key]))));
      assert.equal(r.status, 200, `${key} ${r.status === 200 ? '' : JSON.stringify(await r.clone().json())}`);
      assert.equal(sent.length, 1, `${key}: one email`);
      const m = sent[0];
      assert.equal(m.subject, SUBJECTS[key]);
      assert.equal(m.to, 'info@rainmakers.it');
      assert.deepEqual(m.from, { name: 'Rainmakers Website', address: 'info@rainmakers.it' });
      assert.equal(m.replyTo, 'marta.rossi@example.com');
      assert.ok(!m.attachments, 'no attachment');
      assert.equal(m.headers['X-Mailin-Tag'], `rm-internal-${internal.FORM_TRIGGER[key]}`);
      for (const part of [m.html, m.text]) {
        assert.ok(part.includes(internal.TRIGGERS[internal.FORM_TRIGGER[key]].intro.replace(/’/g, '&#39;')) || part.includes(internal.TRIGGERS[internal.FORM_TRIGGER[key]].intro), `${key}: intro`);
        assert.match(part, /Marta Rossi/);
        assert.match(part, /marta\.rossi@example\.com/);
        assert.match(part, /Europe\/Rome/);
        assert.match(part, /Italiano \(IT\)/);
        assert.match(part, /Locale \(sviluppo\)|Preview/);
        assert.match(part, /Registrazione nel CRM/);
        assert.ok(!part.includes('deck.pdf') && !part.includes('cv.pdf'), 'never the link to the pitch deck or CV');
      }
    }
    assert.match(sent[0].text, /Area di interesse|Esperienza/, 'job: the fields the form really collects');
  });

  await test('"Investi con noi" uses trigger 1 and says which form it was', async () => {
    const r = await join.POST(post('/api/join', fd(base({ form: 'invest', playerType: 'vc', investmentTicket: '100k_500k', organizationName: 'Fondo Test', industry: 'fintech', country: 'IT' }))));
    assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
    {
      assert.equal(sent.length, 1);
      assert.equal(sent[0].subject, SUBJECTS.company);
      assert.match(sent[0].text, /Form: Investi con noi/);
    }
  });

  await test('EN site: same trigger, email still in Italian, language reported as EN', async () => {
    await join.POST(post('/api/join', fd(base({ ...FORMS.giveback, locale: 'en' }))));
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, SUBJECTS.giveback);
    assert.match(sent[0].text, /Lingua del sito: Inglese \(EN\)/);
    assert.match(sent[0].text, /Un nuovo contatto ha manifestato interesse/);
  });

  await test('5. Gocce di Innovazione (IT and EN): request to subscribe, never called confirmed; no repeat for the same address', async () => {
    const r = await newsletter.POST(postJson('/api/newsletter', { email: 'ada@example.com', firstName: 'Ada', lastName: 'Bianchi', interests: [], locale: 'en', consent: true, source: 'footer', elapsedMs: 5000 }));
    assert.equal((await r.json()).state, 'pending');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, '[TEST PREVIEW] [RAINMAKERS] Nuova richiesta di iscrizione – Gocce di Innovazione');
    assert.match(sent[0].text, /In attesa di conferma \(double opt-in\)/);
    assert.match(sent[0].text, /Inglese \(EN\)/);
    assert.match(sent[0].text, /Punto del sito: Footer/);
    assert.equal(sent[0].replyTo, 'ada@example.com');
    await newsletter.POST(postJson('/api/newsletter', { email: 'ADA@example.com', firstName: 'Ada', lastName: 'Bianchi', interests: [], locale: 'it', consent: true, elapsedMs: 5000 }));
    assert.equal(sent.length, 1, 'same address again: no second notification');
  });

  await test('duplicates: double click / retry with the same request id → one email', async () => {
    const p = base(FORMS.startup);
    await join.POST(post('/api/join', fd(p)));
    const again = await join.POST(post('/api/join', fd(p)));
    assert.deepEqual(await again.json(), { ok: true, duplicate: true });
    assert.equal(sent.length, 1);
  });

  await test('no email for invalid requests, spam traps or cross-origin posts', async () => {
    assert.equal((await join.POST(post('/api/join', fd(base({ ...FORMS.company, email: 'nope' }))))).status, 422);
    await join.POST(post('/api/join', fd(base({ ...FORMS.company, company_website_hp: 'bot' }))));
    await join.POST(post('/api/join', fd(base({ ...FORMS.company, elapsedMs: 100 }))));
    assert.equal((await join.POST(post('/api/join', fd(base(FORMS.company)), { origin: 'https://evil.example' }))).status, 403);
    await newsletter.POST(postJson('/api/newsletter', { email: 'bot@example.com', interests: [], locale: 'it', consent: true, website: 'x', elapsedMs: 5000 }));
    assert.equal(sent.length, 0);
  });

  await test('SMTP errors (auth, timeout, rejected) never break the form; a later retry of the same request can notify', async () => {
    smtpMode = 'auth';
    const p = base(FORMS.company);
    const r = await join.POST(post('/api/join', fd(p)));
    assert.equal(r.status, 200, 'the visitor is not affected');
    assert.equal(sent.length, 0);
    assert.ok(logs.some((l) => l.includes('[smtp] send failed') && l.includes('EAUTH')));
    smtpMode = 'timeout';
    assert.equal((await join.POST(post('/api/join', fd(base(FORMS.job))))).status, 200);
    smtpMode = 'rejected';
    const rej = await internal.notifyRequest(base(FORMS.giveback) as never, { stored: true, document: null });
    assert.deepEqual(rej, { ok: false, reason: 'rejected' }, 'a refusal is never reported as sent');
    smtpMode = 'ok';
    const retry = await internal.notifyRequest({ ...(p as object), form: 'company' } as never, { stored: true, document: null });
    assert.equal(retry.ok, true, 'the failed key was released');
  });

  await test('the CRM save failing does not stop the notification (no database dependency); the email says so', async () => {
    supabaseDown = true;
    const r = await join.POST(post('/api/join', fd(base(FORMS.giveback))));
    assert.equal(r.status, 500, 'the visitor is still told the truth');
    assert.equal(sent.length, 1);
    assert.match(sent[0].text, /Registrazione nel CRM: NON salvata/);
  });

  await test('content injection: HTML escaped, subject and recipients fixed, reply-to validated', async () => {
    await join.POST(post('/api/join', fd(base({ ...FORMS.company, firstName: '<script>alert(1)</script>', lastName: 'X\r\nBcc: evil@example.com', message: '<img src=x onerror=alert(1)>' }))));
    const m = sent[0];
    assert.ok(!m.html.includes('<script>alert') && !m.html.includes('<img src=x'), 'escaped');
    assert.equal(m.subject, SUBJECTS.company);
    assert.equal(m.to, 'info@rainmakers.it');
    const out = internal.renderInternal('job', [['Nome', 'a\r\nb']], null);
    assert.ok(!out.text.includes('a\r\nb'));
  });

  await test('dry run (INTERNAL_NOTIFICATION_DRY_RUN=1): built and logged, never handed to SMTP', async () => {
    process.env.INTERNAL_NOTIFICATION_DRY_RUN = '1';
    try {
      const r = await internal.notifyRequest(base(FORMS.job) as never, { stored: true, document: null });
      assert.equal(r.ok && 'simulated' in r && r.simulated, true);
      assert.equal(sent.length, 0);
    } finally {
      delete process.env.INTERNAL_NOTIFICATION_DRY_RUN;
    }
  });

  await test('Production: no [TEST PREVIEW] prefix, environment "Production"', async () => {
    process.env.VERCEL_ENV = 'production';
    try {
      const out = internal.renderInternal('accelerate', [['Ambiente', internal.environmentLabel()]], null);
      assert.equal(out.subject, '[RAINMAKERS] Nuova richiesta – Accelera la tua startup');
      assert.match(out.text, /Ambiente: Production/);
    } finally {
      delete process.env.VERCEL_ENV;
    }
  });

  await test('no SMTP credential or visitor address in the logs', async () => {
    smtpMode = 'auth';
    await join.POST(post('/api/join', fd(base(FORMS.company))));
    const all = logs.join('\n');
    for (const s of ['smtp-password-test-only', 'smtp-user-test-only', 'marta.rossi@example.com']) assert.ok(!all.includes(s), s);
  });

  console.log(`\n${n} notification tests passed`);
}

main().catch((err) => {
  console.log(err);
  process.exit(1);
});
