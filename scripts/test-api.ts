/**
 * API route tests for the Supabase-backed forms (Phase 4) other than "Come vuoi iniziare?" (scripts/test-crm.ts),
 * without network or credentials:
 * the real route handlers run against a stubbed fetch that plays the Supabase REST/Storage API.
 * Run: npm run test:api  (uses the react-server condition so `server-only` imports resolve)
 */
import assert from 'node:assert/strict';

// Fake, non-secret configuration so the routes take the "configured" path
process.env.SUPABASE_URL = 'https://project.supabase.test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_test_only';
process.env.SUPABASE_ANON_KEY = 'sb_publishable_test_only';
delete process.env.AIRTABLE_API_KEY;

type Call = { url: string; method: string; body: string | null; size: number };
let calls: Call[] = [];
let rpcResponse: () => Response = () => new Response(JSON.stringify({ request_id: 'r1', application_id: 'a1', duplicate: false }), { status: 200 });

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  const body = init?.body;
  const text = typeof body === 'string' ? body : null;
  const size = body instanceof Uint8Array ? body.byteLength : text?.length ?? 0;
  calls.push({ url, method: init?.method ?? 'GET', body: text, size });
  if (url.includes('/rest/v1/communities')) return new Response('[]', { status: 200 }); // empty → static fallback list
  if (url.includes('/rest/v1/rpc/')) return rpcResponse();
  if (url.includes('/storage/v1/object')) return new Response('{}', { status: 200 });
  if (url.startsWith('https://api.brevo.com/')) return new Response('{"messageId":"m1"}', { status: 201 });
  throw new Error(`unexpected fetch ${url}`);
}) as typeof fetch;

const logs: string[] = [];
const origError = console.error;
console.error = (...args: unknown[]) => logs.push(args.map(String).join(' '));
console.info = () => {};

let ip = 0;
const headers = (extra: Record<string, string> = {}) => ({ 'x-real-ip': `10.0.0.${++ip}`, ...extra });
const key = () => crypto.randomUUID();
const contact = (over: Record<string, unknown> = {}) => ({
  locale: 'it', firstName: 'Giulia', lastName: 'Rossi', email: 'giulia@example.com', company: 'Acme', role: 'CEO',
  profileType: 'founder', interest: 'Partner', consent: true, elapsedMs: 5000, idempotencyKey: key(), ...over,
});
let n = 0;
async function test(name: string, fn: () => Promise<void>) {
  calls = [];
  logs.length = 0;
  rpcResponse = () => new Response(JSON.stringify({ request_id: 'r1', application_id: 'a1', duplicate: false }), { status: 200 });
  await fn();
  n++;
  process.stdout.write(`✓ ${name}\n`);
}

async function main() {
  const lead = await import('../app/api/lead/route');
  const community = await import('../app/api/community/route');
  const reviewRoute = await import('../app/api/review/route');
  const post = (path: string, body: BodyInit, h: Record<string, string> = {}) => new Request(`http://localhost${path}`, { method: 'POST', headers: headers(h), body });

  await test('legacy WordPress URLs: every redirect is a 301 to an existing page of the new site', async () => {
    const { LEGACY_REDIRECTS } = await import('../lib/legacy-redirects');
    const pages = new Set(['/it', '/en', '/it/news', '/en/news', '/it/privacy', '/en/privacy', '/it/cookie', '/en/cookie', '/sitemap.xml']);
    assert.ok(LEGACY_REDIRECTS.length >= 20);
    for (const r of LEGACY_REDIRECTS) {
      assert.equal(r.statusCode, 301, r.source);
      assert.ok(pages.has(r.destination), `${r.source} → ${r.destination}`);
      assert.ok(!/^\/(it|en)(\/|$)(?!news\/|page\/|category\/|tag\/|privacy-policy|cookie-policy)/.test(r.source), `never shadows a live page: ${r.source}`);
    }
  });

  // ── Legal pages (NEXT_PUBLIC_LEGAL_DRAFT): draft outside Production, frozen published text in Production ──
  await test('Legal draft switch: defaults (on outside Production, off in Production) and dictionaries follow it', async () => {
    const { resolveLegalDraft } = await import('../lib/feature-switches');
    assert.equal(resolveLegalDraft(undefined, 'production'), false);
    assert.equal(resolveLegalDraft(undefined, 'preview'), true);
    assert.equal(resolveLegalDraft(undefined, undefined), true);
    assert.equal(resolveLegalDraft('on', 'production'), true);
    assert.equal(resolveLegalDraft('off', 'preview'), false);
    assert.equal(resolveLegalDraft('maybe', 'production'), false);
    const { legal: itDraft } = await import('../content/it/legal');
    const { legal: itPublished } = await import('../content/it/legal-published');
    const { legal: enDraft } = await import('../content/en/legal');
    const { legal: enPublished } = await import('../content/en/legal-published');
    assert.notDeepEqual(itDraft, itPublished, 'draft and published IT texts differ');
    assert.notDeepEqual(enDraft, enPublished, 'draft and published EN texts differ');
    const prev = process.env.RM_LEGAL_DRAFT;
    try {
      process.env.RM_LEGAL_DRAFT = '0';
      const { legalDraftEnabled } = await import('../lib/feature-switches');
      assert.equal(legalDraftEnabled(), false);
      process.env.RM_LEGAL_DRAFT = '1';
      assert.equal(legalDraftEnabled(), true);
    } finally {
      if (prev === undefined) delete process.env.RM_LEGAL_DRAFT;
      else process.env.RM_LEGAL_DRAFT = prev;
    }
  });

  // ── WordPress archive (NEXT_PUBLIC_WP_ARCHIVE): per-post 301s, switch, sanitizer ──
  await test('WordPress archive: switch defaults (on everywhere since 2026-12-21, explicit values win)', async () => {
    const { resolveWpArchive } = await import('../lib/feature-switches');
    assert.equal(resolveWpArchive(undefined, 'production'), true);
    assert.equal(resolveWpArchive('off', 'production'), false);
    assert.equal(resolveWpArchive(undefined, 'preview'), true);
    assert.equal(resolveWpArchive(undefined, undefined), true);
    assert.equal(resolveWpArchive('on', 'production'), true);
    assert.equal(resolveWpArchive('off', 'preview'), false);
    assert.equal(resolveWpArchive('maybe', 'production'), true);
  });

  await test('WordPress archive: every per-post 301 lands on a generated article, before the generic rule, only when on', async () => {
    const { LEGACY_REDIRECTS, archiveRedirects, legacyRedirects } = await import('../lib/legacy-redirects');
    const { WP_ARCHIVE_POSTS } = await import('../content/archive/wp-posts');
    const { WP_ARCHIVE_REDIRECTS, WP_ARCHIVE_RETIRED } = await import('../content/archive/wp-redirects');
    const slugs = new Set(WP_ARCHIVE_POSTS.map((p) => p.slug));
    assert.equal(WP_ARCHIVE_POSTS.length, 25); // 30 prepared − 5 excluded on 2026-12-21
    assert.equal(WP_ARCHIVE_REDIRECTS.length, 26); // 25 posts + the duplicate → its twin
    const specific = archiveRedirects();
    for (const r of specific) {
      assert.equal(r.statusCode, 301, r.source);
      assert.match(r.source, /^\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+$/, r.source);
      const slug = r.destination.replace('/it/news/archivio/', '');
      assert.ok(slugs.has(slug), `${r.source} → ${r.destination}`);
    }
    assert.equal(new Set(specific.map((r) => r.source)).size, specific.length, 'no duplicate source');
    assert.equal(specific.find((r) => r.source === '/2017/09/27/exit-coppalandini-e-crowdchicken-la-rassegna-stampa')?.destination, '/it/news/archivio/exit-coppalandini-e-crowdchicken');
    assert.ok(WP_ARCHIVE_RETIRED.every((s) => !specific.some((r) => r.source === s)), 'retired post keeps the generic 301');
    assert.ok(WP_ARCHIVE_RETIRED.some((s) => s.includes('incubatori-certificati')));
    // switch off → exactly today's list; on → the specific rules first, generic list unchanged after them
    assert.deepEqual(legacyRedirects(false), LEGACY_REDIRECTS);
    const on = legacyRedirects(true);
    assert.deepEqual(on.slice(0, specific.length), specific);
    assert.deepEqual(on.slice(specific.length), LEGACY_REDIRECTS);
    const generic = on.findIndex((r) => r.source.startsWith('/:year'));
    assert.ok(generic >= specific.length, 'per-post rules before the dated-post rule');
    // every published post has its old path covered, in the generated data the page reads
    for (const p of WP_ARCHIVE_POSTS) assert.ok(specific.some((r) => r.source === p.oldPath && r.destination.endsWith(`/${p.slug}`)), p.slug);
    // switch off: no per-article rule at all (Production unchanged)
    for (const p of WP_ARCHIVE_POSTS) assert.ok(!legacyRedirects(false).some((r) => r.source === p.oldPath), `${p.slug}: no specific 301 when off`);
  });

  await test('WordPress archive: editorial decisions of 2026-12-21 (5 excluded, no image, links, tracking, notes, author)', async () => {
    const { WP_ARCHIVE_POSTS } = await import('../content/archive/wp-posts');
    const { WP_ARCHIVE_REDIRECTS, WP_ARCHIVE_EXCLUDED } = await import('../content/archive/wp-redirects');
    const { archiveRedirects, legacyRedirects } = await import('../lib/legacy-redirects');
    const { EXCLUDED, BROKEN_LINKS_2026_12_17, CONTEXT_NOTES } = await import('./archive/wp-editorial-decisions');
    const excludedSlugs = Object.keys(EXCLUDED);
    assert.equal(excludedSlugs.length, 5);
    assert.deepEqual(Object.values(EXCLUDED).sort(), ['C1', 'C3', 'C5', 'C7', 'C8']);
    assert.equal(WP_ARCHIVE_EXCLUDED.length, 5);
    for (const slug of excludedSlugs) {
      assert.ok(!WP_ARCHIVE_POSTS.some((p) => p.slug === slug), `${slug}: no page`);
      assert.ok(!WP_ARCHIVE_REDIRECTS.some((r) => r.slug === slug || r.source.endsWith(`/${slug}`)), `${slug}: no specific 301`);
      assert.ok(WP_ARCHIVE_EXCLUDED.some((s) => s.endsWith(`/${slug}`)), `${slug}: listed as excluded`);
      for (const p of WP_ARCHIVE_POSTS) assert.ok(!p.html.includes(`/archivio/${slug}"`), `${p.slug} links ${slug}`);
    }
    // excluded old URLs fall through to the generic dated-post rule → /it/news, switch on or off
    const generic = legacyRedirects(true).find((r) => r.source.startsWith('/:year(\\d{4})/:month(\\d{2})/:day'));
    assert.equal(generic?.destination, '/it/news');
    for (const s of WP_ARCHIVE_EXCLUDED) assert.ok(!archiveRedirects().some((r) => r.source === s), s);
    const removedUrls = BROKEN_LINKS_2026_12_17.map((u) => u.replace(/&/g, '&amp;'));
    for (const p of WP_ARCHIVE_POSTS) {
      assert.ok(!('image' in p), `${p.slug}: no WordPress image field`);
      assert.ok(!/<img\b|<figure>\s*<\/figure>/i.test(p.html), `${p.slug}: <img> in body`);
      assert.ok(!p.html.includes('/archive/wp/'), `${p.slug}: /archive/wp/ reference`);
      // wp-content is allowed only inside a Wayback copy URL (web.archive.org/web/<ts>/https://nuvolab.com/wp-content/…)
      assert.ok(!/wp-content/i.test(p.html.replace(/https:\/\/web\.archive\.org\/web\/\d+\/[^"]+/g, '')), `${p.slug}: wp-content reference`);
      for (const u of removedUrls) assert.ok(!p.html.includes(`href="${u}"`), `${p.slug}: broken link left ${u}`);
      assert.ok(!/[?&](?:amp;)?(?:__cft__|__tn__|__eep__|fbclid)/.test(p.html), `${p.slug}: tracking parameter left`);
      assert.ok(!['admin_rainmakers', 'admin'].includes(p.author), `${p.slug}: generic author`);
      assert.equal(p.contextNote, CONTEXT_NOTES[p.slug] ?? null, p.slug);
    }
    const bySlug = (s: string) => WP_ARCHIVE_POSTS.find((p) => p.slug === s)!;
    assert.ok(bySlug('exit-instilla').html.includes('href="https://www.facebook.com/instilla/"'));
    assert.ok(bySlug('come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione').html.includes('contattaci qui.'), 'A3: text kept');
    assert.ok(!bySlug('come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione').html.includes('Fabrizio Bosio, Ceo'), 'A3: photo caption gone');
    assert.ok(bySlug('in-tribe-we-trust').html.includes('href="https://web.archive.org/web/20170917183820/http://crowdchicken.com/"'));
    assert.equal(bySlug('exit-coppalandini-e-crowdchicken').author, 'Redazione Rainmakers');
    assert.equal(Object.keys(CONTEXT_NOTES).length, 8);
    // the served image copies are gone
    const { existsSync } = await import('node:fs');
    const path = await import('node:path');
    assert.ok(!existsSync(path.resolve(process.cwd(), 'public', 'archive', 'wp')), 'public/archive/wp deleted');
  });

  await test('WordPress archive: sitemap lists the archive (list + 25 articles) only with the switch on', async () => {
    const prev = process.env.RM_WP_ARCHIVE;
    const { default: sitemap } = await import('../app/sitemap');
    const { site } = await import('../content/shared');
    try {
      process.env.RM_WP_ARCHIVE = '0';
      const off = sitemap().map((e) => e.url);
      assert.ok(!off.some((u) => u.includes('/archivio')), 'off: no archive URL');
      // 6 pages (home, join, news × IT/EN) + the published NEWS articles in IT and EN (Italian Rainforest launch, 2026-12-22)
      assert.equal(off.length, 8);
      assert.ok(off.includes(`${site.url}/it/news/nasce-italian-rainforest`) && off.includes(`${site.url}/en/news/nasce-italian-rainforest`));
      assert.ok(off.includes(`${site.url}/it/news`) && off.includes(`${site.url}/en/news`), '/news indexed (no placeholder cards)');
      process.env.RM_WP_ARCHIVE = '1';
      const on = sitemap().map((e) => e.url);
      const archive = on.filter((u) => u.includes('/it/news/archivio'));
      assert.equal(archive.length, 26);
      assert.ok(on.includes(`${site.url}/it/news/archivio`));
      assert.ok(on.includes(`${site.url}/it/news/archivio/in-tribe-we-trust`));
      assert.ok(!on.some((u) => u.endsWith('/zanzexvi')));
      assert.deepEqual(on.filter((u) => !u.includes('/archivio')), off);
    } finally {
      if (prev === undefined) delete process.env.RM_WP_ARCHIVE;
      else process.env.RM_WP_ARCHIVE = prev;
    }
  });

  await test('WordPress archive: sanitizer strips script/style/iframe, on* and style attributes, unsafe URLs', async () => {
    const { sanitizeHtml, isSafeHref } = await import('../lib/archive/sanitize-html');
    const dirty =
      '<!-- wp:paragraph --><p class="x" style="color:red" onclick="alert(1)">Ciao <strong onmouseover="x()">mondo</strong></p>' +
      '<script>alert(1)</script><style>p{}</style><iframe src="https://evil.example"></iframe>' +
      '<div><span>testo</span></div><p>&nbsp;</p><p></p>' +
      '<a href="javascript:alert(1)">js</a> <a href="JaVaScRiPt:alert(1)">js2</a> <a href="data:text/html,x">data</a>' +
      '<a href="https://example.com/a?b=1&amp;c=2" target="_blank" onfocus="x()">ext</a>' +
      '<img src="x" onerror="alert(1)"><img src="https://example.com/i.jpg" alt="A" srcset="a 1x" width="10" height="5">' +
      '<h1>T</h1><h5>S</h5><svg><script>alert(2)</script></svg>[caption id="1"]cap[/caption] [1] [COMUNICATO STAMPA]';
    const clean = sanitizeHtml(dirty);
    for (const bad of ['<script', '<style', '<iframe', '<svg', 'onclick', 'onmouseover', 'onerror', 'onfocus', 'style=', 'class=', 'javascript:', 'JaVaScRiPt', 'data:text', 'srcset', 'alert(', 'wp:paragraph', '[caption', 'target=', '<div', '<span', '<h1', '<h5', '<p></p>', '<p>&nbsp;</p>']) {
      assert.ok(!clean.includes(bad), `${bad} removed: ${clean}`);
    }
    assert.ok(clean.includes('<p>Ciao <strong>mondo</strong></p>'), clean);
    assert.ok(clean.includes('testo'));
    assert.ok(clean.includes('<a href="https://example.com/a?b=1&amp;c=2" rel="noopener noreferrer">ext</a>'), clean);
    assert.ok(clean.includes('<img src="https://example.com/i.jpg" alt="A" width="10" height="5" loading="lazy" decoding="async">'), clean);
    assert.ok(clean.includes('<h2>T</h2>') && clean.includes('<h4>S</h4>'), clean);
    assert.ok(clean.includes('[1] [COMUNICATO STAMPA]'), 'plain bracketed text is kept');
    assert.ok(!isSafeHref('java\nscript:alert(1)') && !isSafeHref('//evil.example') && isSafeHref('/it/news') && isSafeHref('#_ftn1'));
    // the generated archive itself: nothing outside the allowlist
    const { WP_ARCHIVE_POSTS } = await import('../content/archive/wp-posts');
    const allowed = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'b', 'i', 'blockquote', 'img', 'figure', 'figcaption', 'br', 'sup']);
    for (const p of WP_ARCHIVE_POSTS) {
      for (const m of p.html.matchAll(/<\/?([a-z0-9]+)([^>]*)>/gi)) {
        assert.ok(allowed.has(m[1].toLowerCase()), `${p.slug}: <${m[1]}>`);
        for (const a of m[2].matchAll(/\s([a-z-]+)="/gi)) assert.ok(['href', 'rel', 'id', 'src', 'alt', 'width', 'height', 'loading', 'decoding'].includes(a[1]), `${p.slug}: ${a[1]}`);
      }
      assert.ok(!/rainmakers\.it\/\d{4}\/\d{2}\/\d{2}\//.test(p.html), `${p.slug}: old dated link left`);
      assert.ok(!/wp-content\/uploads/.test(p.html.replace(/https?:\/\/(?!www\.rainmakers\.it|rainmakers\.it)[^"]+/g, '')), `${p.slug}: old image left`);
    }
  });

  // ── Preview-only diagnostics of the email / CRM switches ──
  await test('diagnostics: 404 in Production; on Preview booleans, counts and domains only (never an address or a key)', async () => {
    const diag = await import('../app/api/diagnostics/pipeline/route');
    const saved = { ...process.env };
    try {
      process.env.VERCEL_ENV = 'production';
      assert.equal(diag.GET().status, 404);
      Object.assign(process.env, { VERCEL_ENV: 'preview', CRM_TEST_RECIPIENTS: 'alice.secret@example.com, bob@team.example', CRM_EMAIL_DRY_RUN: '0', INTERNAL_NOTIFICATION_DRY_RUN: '1', BREVO_API_KEY: 'xkeysib-test-only', CRM_SYNC_BREVO_ENABLED: '1' });
      const r = diag.GET();
      assert.equal(r.status, 200);
      const text = await r.text();
      const j = JSON.parse(text);
      assert.deepEqual(j.simulation, { crmEmailDryRun: false, internalNotificationDryRun: true });
      assert.deepEqual(j.testRecipients, { count: 2, domains: ['example.com', 'team.example'] });
      assert.equal(j.sync.brevo, true);
      for (const leak of ['alice.secret', 'bob@', 'xkeysib', 'sb_secret']) assert.ok(!text.includes(leak), `no ${leak}`);
    } finally {
      for (const k of ['VERCEL_ENV', 'CRM_TEST_RECIPIENTS', 'CRM_EMAIL_DRY_RUN', 'INTERNAL_NOTIFICATION_DRY_RUN', 'BREVO_API_KEY', 'CRM_SYNC_BREVO_ENABLED']) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  });

  // ── legacy forms switch (lib/feature-switches.ts): /api/lead and /api/community off by default ──
  await test('legacy forms OFF (default): /api/lead and /api/community → 404 form_disabled, nothing called', async () => {
    delete process.env.LEGACY_FORMS_ENABLED;
    for (const [route, path] of [[lead, '/api/lead'], [community, '/api/community']] as const) {
      for (const body of [JSON.stringify(contact()), '{}', 'not json']) {
        const r = await route.POST(post(path, body));
        assert.equal(r.status, 404);
        assert.equal((await r.json()).error, 'form_disabled');
      }
    }
    process.env.LEGACY_FORMS_ENABLED = 'off';
    assert.equal((await lead.POST(post('/api/lead', JSON.stringify(contact())))).status, 404);
    assert.equal(calls.length, 0);
    process.env.LEGACY_FORMS_ENABLED = 'on'; // the cases below test the endpoints switched on
  });

  // ── /api/lead (Connettiti con Rainmakers) ──
  await test('lead: cross-origin request is refused (403)', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact()), { origin: 'https://evil.example' }));
    assert.equal(r.status, 403);
    assert.equal(calls.length, 0);
  });
  await test('lead: honeypot → fake success, nothing stored', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact({ company_website_hp: 'spam' }))));
    assert.equal(r.status, 200);
    assert.equal(calls.length, 0);
  });
  await test('lead: server-side validation with field codes (422)', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact({ email: 'nope', consent: false }))));
    assert.equal(r.status, 422);
    const j = await r.json();
    assert.equal(j.fields.email, 'email');
    assert.equal(j.fields.consent, 'consent');
    assert.equal(calls.length, 0);
  });
  await test('lead: missing idempotency key rejected', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact({ idempotencyKey: undefined }))));
    assert.equal(r.status, 422);
  });
  await test('lead: valid → submit_contact only (no newsletter / marketing call)', async () => {
    const payload = contact();
    const r = await lead.POST(post('/api/lead', JSON.stringify(payload)));
    assert.equal(r.status, 200);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.endsWith('/rest/v1/rpc/submit_contact'));
    const p = JSON.parse(calls[0].body!).p;
    assert.equal(p.idempotency_key, payload.idempotencyKey);
    assert.equal(p.email, 'giulia@example.com');
    assert.ok(!calls.some((c) => c.url.includes('newsletter')));
  });
  await test('lead: duplicate submission reported as success', async () => {
    rpcResponse = () => new Response(JSON.stringify({ request_id: 'r1', duplicate: true }), { status: 200 });
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact())));
    assert.equal(r.status, 200);
    assert.equal((await r.json()).duplicate, true);
  });
  await test('lead: database rate limit → 429', async () => {
    rpcResponse = () => new Response('{"message":"rate_limited"}', { status: 400 });
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact())));
    assert.equal(r.status, 429);
  });
  await test('lead: database error → 500, personal data not logged', async () => {
    rpcResponse = () => new Response('{"message":"boom"}', { status: 500 });
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact())));
    assert.equal(r.status, 500);
    assert.ok(logs.length > 0);
    assert.ok(!logs.join(' ').includes('giulia@example.com'));
  });
  await test('lead: oversized body → 413', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact({ interest: 'x'.repeat(20000) }))));
    assert.equal(r.status, 413);
  });

  // The "Come vuoi iniziare?" forms (/api/join) are tested against the CRM in scripts/test-crm.ts (2026-11-11)

  // ── /api/community (Entra su WhatsApp) ──
  const req = (over: Record<string, unknown> = {}) => ({ locale: 'it', firstName: 'Ann', email: 'ann@example.com', community: 'italian-rainforest', consent: true, elapsedMs: 5000, ...over });
  await test('community: valid → stored, WhatsApp link returned', async () => {
    const r = await community.POST(post('/api/community', JSON.stringify(req())));
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.ok(String(j.whatsappUrl).startsWith('https://chat.whatsapp.com/'));
    assert.ok(calls.some((c) => c.url.endsWith('/rpc/submit_community_request')));
    assert.ok(!calls.some((c) => c.url.includes('newsletter')));
  });
  await test('community: unknown or not-open community → 422, nothing stored', async () => {
    for (const slug of ['does-not-exist', 'rainmakers-community']) {
      calls = [];
      const r = await community.POST(post('/api/community', JSON.stringify(req({ community: slug }))));
      assert.equal(r.status, 422);
      assert.ok(!calls.some((c) => c.url.includes('/rpc/')));
    }
  });
  await test('community: consent required', async () => {
    const r = await community.POST(post('/api/community', JSON.stringify(req({ consent: false }))));
    assert.equal(r.status, 422);
  });

  // ── /api/review ("Lascia una review" popup) ──
  const review = (over: Record<string, unknown> = {}) => ({
    locale: 'it', name: 'Giulia Rossi', email: 'giulia@example.com', company: 'Acme', rating: 5,
    review: 'Rainmakers ci ha aperto porte che da soli non avremmo trovato.', publishConsent: true, consent: true,
    elapsedMs: 5000, idempotencyKey: key(), ...over,
  });
  const withBrevo = async (fn: () => Promise<void>) => {
    process.env.BREVO_API_KEY = 'xkeysib-test-only';
    process.env.BREVO_FROM_EMAIL = 'noreply@rainmakers.it';
    try {
      await fn();
    } finally {
      delete process.env.BREVO_API_KEY;
      delete process.env.BREVO_FROM_EMAIL;
    }
  };
  const reviewOk = () => new Response(JSON.stringify({ review_id: 'rv1', duplicate: false }), { status: 200 });

  await test('review switch OFF (default): 404 reviews_disabled before anything else, nothing stored or emailed', async () => {
    delete process.env.NEXT_PUBLIC_REVIEWS_FORM;
    delete process.env.RM_REVIEWS_FORM;
    const before = calls.length;
    for (const body of [JSON.stringify(review()), '{}', '{bad']) {
      const r = await reviewRoute.POST(post('/api/review', body));
      assert.equal(r.status, 404);
      assert.deepEqual(await r.json(), { ok: false, error: 'reviews_disabled' });
    }
    assert.equal(calls.length, before, 'no Supabase / Brevo call');
    process.env.NEXT_PUBLIC_REVIEWS_FORM = 'off';
    assert.equal((await reviewRoute.POST(post('/api/review', JSON.stringify(review())))).status, 404);
    process.env.RM_REVIEWS_FORM = '0'; // build-time value wins over the variable
    process.env.NEXT_PUBLIC_REVIEWS_FORM = 'on';
    assert.equal((await reviewRoute.POST(post('/api/review', JSON.stringify(review())))).status, 404);
    delete process.env.RM_REVIEWS_FORM;
    process.env.NEXT_PUBLIC_REVIEWS_FORM = 'on'; // the cases below test the form switched on
    // resolver + UI wiring: off by default, button + popover only when on, carousel always
    const { resolveReviewsForm } = await import('../lib/feature-switches');
    assert.deepEqual([undefined, '', 'maybe', 'off', 'on', 'ON', 'true'].map((v) => resolveReviewsForm(v)), [false, false, false, false, true, true, true]);
    const { readFileSync } = await import('node:fs');
    const section = readFileSync('components/sections/Reviews.tsx', 'utf8');
    assert.match(section, /\{formEnabled \? \(\s*<>\s*<div className="reviews__cta reveal">/);
    assert.ok(section.indexOf('<ReviewsCarousel') < section.indexOf('{formEnabled ?'), 'the carousel is outside the switch');
    assert.match(readFileSync('next.config.ts', 'utf8'), /RM_REVIEWS_FORM: resolveReviewsForm\(process\.env\.NEXT_PUBLIC_REVIEWS_FORM\)/);
  });

  await test('review: too short / no consent → 422 with field codes, nothing stored', async () => {
    const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review({ review: 'Ottimo', consent: false }))));
    assert.equal(r.status, 422);
    const b = (await r.json()) as { fields: Record<string, string> };
    assert.equal(b.fields.review, 'tooShort');
    assert.equal(b.fields.consent, 'consent');
    assert.equal(calls.length, 0);
  });
  await test('review: honeypot → fake success, nothing stored or emailed', async () => {
    const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review({ company_website_hp: 'spam' }))));
    assert.equal(r.status, 200);
    assert.equal(calls.length, 0);
  });
  await test('review: valid → stored, emailed to info@rainmakers.it (reply-to author), marked notified', async () => {
    rpcResponse = reviewOk;
    await withBrevo(async () => {
      const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review())));
      assert.equal(r.status, 200);
      assert.deepEqual(await r.json(), { ok: true, stored: true, emailed: true });
    });
    assert.ok(calls[0].url.endsWith('/rest/v1/rpc/submit_review'));
    const stored = JSON.parse(calls[0].body!).p;
    assert.equal(stored.body.startsWith('Rainmakers ci ha'), true);
    assert.equal(stored.publish_consent, true);
    assert.equal(stored.rating, 5);
    const mail = calls.find((c) => c.url === 'https://api.brevo.com/v3/smtp/email');
    assert.ok(mail, 'team email sent');
    const m = JSON.parse(mail!.body!);
    assert.deepEqual(m.to, [{ email: 'info@rainmakers.it' }]);
    assert.deepEqual(m.replyTo, { email: 'giulia@example.com' });
    assert.ok(!calls.some((c) => c.url.includes('/contacts')), 'never added to a marketing list');
    assert.ok(calls.some((c) => c.url.endsWith('/rest/v1/rpc/review_mark_notified')));
    // the author is linked in the CRM: review id only, never the text again, never a newsletter
    const crm = JSON.parse(calls.find((c) => c.url.endsWith('/rest/v1/rpc/crm_submit'))!.body!).p;
    assert.equal(crm.form_type, 'review');
    assert.deepEqual(crm.data, { review_id: 'rv1', rating: 5, publish_consent: true });
    assert.equal(crm.message, null);
    assert.equal(crm.newsletter.opt_in, false);
  });
  await test('review: Brevo not configured → still stored, honest emailed:false', async () => {
    rpcResponse = reviewOk;
    const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review())));
    assert.deepEqual(await r.json(), { ok: true, stored: true, emailed: false });
    assert.ok(!calls.some((c) => c.url.includes('brevo')));
  });
  await test('review: duplicate submission → success, no second email', async () => {
    rpcResponse = () => new Response(JSON.stringify({ review_id: 'rv1', duplicate: true }), { status: 200 });
    await withBrevo(async () => {
      const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review())));
      assert.equal(r.status, 200);
    });
    assert.ok(!calls.some((c) => c.url.includes('brevo')));
  });
  await test('review: database error → 500, review text not logged', async () => {
    rpcResponse = () => new Response('{"message":"boom"}', { status: 500 });
    const r = await reviewRoute.POST(post('/api/review', JSON.stringify(review())));
    assert.equal(r.status, 500);
    assert.ok(!logs.join(' ').includes('porte che da soli'));
  });

  // ── Brevo webhook auth (bearer header only; the URL ?secret= was removed after the 2026-12-17 rotation) ──
  await test('Brevo webhook: 404 when off; bearer accepted; ?secret= in the URL, wrong or missing secret → 401', async () => {
    const wh = await import('../app/api/webhooks/brevo/route');
    const req = (q = '', h: Record<string, string> = {}) =>
      new Request(`http://localhost/api/webhooks/brevo${q}`, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: '{}' });
    const saved = { ...process.env };
    try {
      delete process.env.BREVO_WEBHOOK_SECRET;
      assert.equal((await wh.POST(req())).status, 404);
      Object.assign(process.env, { CRM_SYNC_BREVO_ENABLED: '1', BREVO_API_KEY: 'xkeysib-test-only', BREVO_WEBHOOK_SECRET: 'whsec-test-only-123' });
      assert.equal((await wh.POST(req())).status, 401);
      assert.equal((await wh.POST(req('', { authorization: 'Bearer wrong-secret-xxxxx' }))).status, 401);
      assert.equal((await wh.POST(req('?secret=whsec-test-only-12'))).status, 401);
      assert.equal((await wh.POST(req('', { authorization: 'Bearer whsec-test-only-123' }))).status, 200);
      assert.equal((await wh.POST(req('?secret=whsec-test-only-123'))).status, 401);
    } finally {
      for (const k of ['CRM_SYNC_BREVO_ENABLED', 'BREVO_API_KEY', 'BREVO_WEBHOOK_SECRET']) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
      }
    }
  });

  // ── Secrets never leave the server ──
  await test('responses never contain the service key', async () => {
    const r = await lead.POST(post('/api/lead', JSON.stringify(contact())));
    assert.ok(!(await r.text()).includes('sb_secret_test_only'));
  });

  console.error = origError;
  console.log(`\n${n} API tests passed`);
}

main().catch((e) => {
  console.error = origError;
  console.error(e);
  process.exit(1);
});
