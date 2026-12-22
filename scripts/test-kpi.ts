/**
 * Ecosystem figures from RAINMAKERS OS (lib/kpi/rainmakers-os.ts): counting rules, Airtable pagination and fields,
 * read-only access to the master table only, error handling (never zeros) and the protected manual refresh.
 * Stubbed fetch: no network, no credentials. Run: npm run test:kpi
 */
import assert from 'node:assert/strict';

process.env.AIRTABLE_MASTER_PAT = 'pat-test-only';
delete process.env.AIRTABLE_MASTER_PAT_RAINMAKERS;
delete process.env.KPI_REFRESH_HOURS;

type Call = { url: string; method: string; auth: string | null };
let calls: Call[] = [];
let responder: (url: string, n: number) => Response = () => new Response('{}', { status: 500 });
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  calls.push({ url, method: init?.method ?? 'GET', auth: new Headers(init?.headers).get('authorization') });
  return responder(url, calls.length);
}) as typeof fetch;
const origError = console.error;
console.error = () => {};

let n = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  calls = [];
  await fn();
  n++;
  process.stdout.write(`✓ ${name}\n`);
}

async function main() {
  const kpi = await import('../lib/kpi/rainmakers-os');
  const { FIELDS } = kpi;
  const row = (id: string, name: string, type: string, region = '', status = 'ACTIVE') => ({
    id,
    fields: { [FIELDS.name]: name, [FIELDS.mainType]: type, [FIELDS.region]: region, [FIELDS.status]: status },
  });
  /** 120 valid VC organisations in Lombardia, so that synthetic answers pass the plausibility check */
  const bulk = (prefix: string, count = 120) => Array.from({ length: count }, (_, i) => row(`${prefix}${i}`, `${prefix} org ${i}`, 'VC FUNDS', 'LOMBARDIA'));
  const page = (records: unknown[], offset?: string) => new Response(JSON.stringify({ records, ...(offset ? { offset } : {}) }), { status: 200 });

  await test('rules = Italian Rainforest: STARTUP(S), TO VERIFY / ABROAD, unknown types and inactive rows out; duplicates once', () => {
    const r = kpi.computeKpi([
      row('1', 'Alpha Ventures', 'VC FUNDS', 'LOMBARDIA'),
      row('2', '  ALPHA   ventures ', 'VC FUNDS', 'LAZIO'), // duplicate (case, spaces): first row kept
      row('3', 'Beta', 'STARTUP', 'LOMBARDIA'),
      row('4', 'Beta Two', 'STARTUPS', 'LOMBARDIA'), // the plural of the current taxonomy (was counted until 2026-12-09)
      row('5', '', 'VC FUNDS', 'LOMBARDIA'),
      row('6', 'Gamma', '', 'LOMBARDIA'),
      row('7', 'Delta Hub', 'PUBLIC INCUBATORS / ACCELERATORS', 'TRENTINO-ALTO ADIGE'),
      row('8', 'Epsilon', 'MEDIA', 'Valle d’Aosta'),
      row('9', 'Zeta', 'COWORKING SPACES', 'UNITED KINGDOM'),
      row('10', 'Eta', 'CATEGORY ASSOCIATIONS', 'PIEMONTE', 'INACTIVE'),
      row('11', 'Eta Bis', 'CATEGORY ASSOCIATIONS', 'PIEMONTE', 'INATTIVO'),
      row('12', 'Theta', 'NUOVO TIPO', 'SICILIA'),
      row('13', 'Iota', 'TO VERIFY', 'LAZIO'),
      row('14', 'Kappa', 'VENTURE BUILDERS / STARTUP STUDIOS', ''), // contains "STARTUP" but is an enabler
      row('15', 'Lambda', 'VC FUNDS', 'LOMBARDIA', 'DA VERIFICARE'),
    ], '2026-12-10T00:00:00Z');
    assert.equal(r.activeOrganisations, 6, 'Alpha, Delta, Epsilon, Zeta, Kappa, Lambda');
    assert.equal(r.italy, 4, 'Alpha, Delta, Epsilon, Lambda');
    assert.equal(r.international, 1, 'Zeta (UNITED KINGDOM)');
    assert.equal(r.unlocated, 1, 'Kappa (no REGION)');
    assert.equal(r.italy + (r.international ?? 0) + (r.unlocated ?? 0), r.activeOrganisations);
    assert.deepEqual(r.categories.map((c) => [c.key, c.count]), [['vc', 2], ['incubator', 1], ['venture-builder', 1], ['media', 1], ['coworking', 1]]);
    assert.deepEqual(r.excluded, { noName: 1, startups: 2, holding: 1, unknownType: 1, noType: 1, inactive: 2, duplicates: 1 });
    assert.deepEqual(r.unmappedTypes, ['NUOVO TIPO'], 'unknown MAIN TYPE: left out (like Italian Rainforest), reported');
    assert.deepEqual(r.unknownStatus, ['DA VERIFICARE'], 'neither active nor inactive: kept, reported');
    assert.deepEqual(r.regions?.map((c) => c.key).sort(), ['lombardia', 'trentino-alto-adige', 'valle-d-aosta']);
    assert.deepEqual(r.countries, [{ key: 'UNITED KINGDOM', count: 1 }]);
    assert.equal(r.source, 'airtable');
  });

  await test('taxonomy: the 21 official public types of RAINMAKERS OS / Italian Rainforest, events included', async () => {
    const tax = await import('../lib/kpi/taxonomy');
    assert.deepEqual(tax.PLAYER_TYPES.map((t) => t.label), [
      'UNIVERSITY COURSES', 'INFORMAL EDUCATION', 'MENTORS GROUPS', 'FOUNDERS GROUPS', 'EVENTS / PRIZES AND AWARDS',
      'PUBLIC INCUBATORS / ACCELERATORS', 'PRIVATE INCUBATORS / ACCELERATORS', 'VENTURE BUILDERS / STARTUP STUDIOS', 'VENTURE CLIENTS',
      'VC FUNDS', 'BUSINESS ANGEL NETWORKS', 'RDFIS (REGIONAL DEVELOPMENT FINANCIAL INSTITUTIONS)', 'CORPORATE VENTURE CAPITAL',
      'EQUITY CROWDFUNDING PLATFORMS', 'FAMILY OFFICES / HOLDINGS', 'STARTUP BANKS',
      'INSTITUTIONS', 'MEDIA', 'CATEGORY ASSOCIATIONS', 'SCIENCE & TECHNOLOGY PARKS', 'COWORKING SPACES',
    ]);
    assert.equal(new Set(tax.PLAYER_TYPES.map((t) => t.key)).size, 21, 'unique keys');
    // older spellings still recognised; spaces around "/" and case ignored
    assert.equal(tax.classifyType('venture builder/startup studio').kind, 'public');
    assert.equal(tax.classifyType('BAN/CLUB DEAL').kind, 'public');
    assert.equal(tax.classifyType('Startups').kind, 'startup');
    assert.equal(tax.classifyType('ABROAD').kind, 'holding');
    // REGION: Italian regions (spellings), Italy without region, countries, placeholders
    assert.deepEqual(tax.placeOf('EMILIA ROMAGNA'), { kind: 'italy', region: 'emilia-romagna' });
    assert.deepEqual(tax.placeOf('Trentino-Alto Adige/Südtirol'), { kind: 'italy', region: 'trentino-alto-adige' });
    assert.deepEqual(tax.placeOf('ITALY'), { kind: 'italy', region: null });
    assert.deepEqual(tax.placeOf('Repubblica di San Marino'), { kind: 'abroad', country: 'REPUBBLICA DI SAN MARINO' });
    assert.deepEqual(tax.placeOf('N/A'), { kind: 'unknown' });
  });

  await test('new rows (Agenda 2027 events) are counted with no code change: type, country and totals', () => {
    const base = [row('a', 'SMAU', 'EVENTS / PRIZES AND AWARDS', 'LOMBARDIA')];
    const before = kpi.computeKpi(base);
    const after = kpi.computeKpi([...base, row('b', '4YFN', 'EVENTS / PRIZES AND AWARDS', 'SPAIN'), row('c', 'smau', 'EVENTS / PRIZES AND AWARDS', 'LOMBARDIA')]);
    assert.equal(after.activeOrganisations, before.activeOrganisations + 1, 'the duplicate name is not counted twice');
    assert.equal(after.categories.find((c) => c.key === 'events')?.count, 2);
    assert.equal(after.international, 1);
    assert.deepEqual(after.countries, [{ key: 'SPAIN', count: 1 }]);
  });

  await test('Italian Rainforest switch (B3): official domain + embed OFF by default in Production, never a vercel.app URL there', async () => {
    const { resolveRainforest, RAINFOREST_OFFICIAL_URL: OFFICIAL, RAINFOREST_PREVIEW_URL: PREVIEW } = await import('../lib/rainforest-config');
    const r = (url?: string, embed?: string, vercelEnv?: string) => resolveRainforest({ url, embed, vercelEnv });
    // Production defaults: official links, no map, nothing framed
    assert.deepEqual([r(undefined, undefined, 'production').origin, r(undefined, undefined, 'production').embed], [OFFICIAL, false]);
    // Production after the go-live: switched on by configuration only
    assert.equal(r(OFFICIAL, 'on', 'production').embed, true);
    assert.equal(r(undefined, 'ON', 'production').embed, true);
    assert.equal(r(OFFICIAL + '/it/embed/map', 'true', 'production').origin, OFFICIAL, 'origin only, path dropped');
    // Production refuses Preview / deployment URLs, for the links and for the frame
    const pv = r(PREVIEW, 'on', 'production');
    assert.deepEqual([pv.origin, pv.embed], [OFFICIAL, true]);
    assert.ok(pv.notes.some((n) => n.includes('vercel.app')));
    assert.equal(r('https://italian-rainforest-it-website-dty096cmc-rainmakers3.vercel.app', 'on', 'production').origin, OFFICIAL);
    // Preview / local: the Italian Rainforest Preview with the map, unless switched off
    assert.deepEqual([r(undefined, undefined, 'preview').origin, r(undefined, undefined, 'preview').embed], [PREVIEW, true]);
    assert.deepEqual([r(undefined, undefined, undefined).origin, r(undefined, undefined, undefined).embed], [PREVIEW, true]);
    assert.equal(r(undefined, 'off', 'preview').embed, false);
    assert.equal(r(OFFICIAL, undefined, 'preview').origin, OFFICIAL);
    // invalid settings are ignored, with a note
    assert.equal(r('http://www.italianrainforest.org', undefined, 'production').origin, OFFICIAL);
    assert.equal(r('not a url', undefined, 'preview').origin, PREVIEW);
    const bad = r(undefined, 'maybe', 'production');
    assert.deepEqual([bad.embed, bad.notes.length], [false, 1]);
  });

  await test('Italian Rainforest switch: the popup renders the map only when enabled, the CSP frames only the embedded origin', async () => {
    const { readFileSync } = await import('node:fs');
    const track = readFileSync('components/sections/TrackRecord.tsx', 'utf8');
    assert.match(track, /g\.slug === 'italian-rainforest' && rainforest\.embedEnabled/, 'embed props only when enabled');
    const grid = readFileSync('components/explorer/LogoGrid.tsx', 'utf8');
    assert.match(grid, /active\.embed \? <RainforestMap/, 'no map section without embed props');
    const cfg = readFileSync('next.config.ts', 'utf8');
    assert.match(cfg, /rainforest\.embed \? \[rainforest\.origin\] : \[\]/);
    assert.doesNotMatch(cfg, /italianrainforest-preview\.vercel\.app/, 'no hard-coded Preview origin in the CSP');
  });

  await test('Italian Rainforest map: official embed attributes, outage notice outside the frame, IT/EN copy', async () => {
    const { readFileSync } = await import('node:fs');
    const map = readFileSync('components/visuals/RainforestMap.tsx', 'utf8');
    assert.match(map, /loading="lazy"/, 'iframe stays lazy');
    assert.match(map, /allow="clipboard-write; fullscreen"/, 'only the permissions of the official embed code');
    assert.doesNotMatch(map, /sandbox=|transform|scale\(/, 'the embed is neither sandboxed nor scaled');
    assert.match(map, /onLoad=\{\(\) => setState\('loaded'\)\}/, 'load clears the timeout');
    assert.match(map, /\/>\s*<\/div>\s*<p className="rf-map__status" role="status">/, 'notice outside the frame, as a live region');
    assert.match(map, /className="rf-map__open"/, 'the "open the full map" link is always rendered');
    const RAINFOREST_LOAD_TIMEOUT_MS = Number(/RAINFOREST_LOAD_TIMEOUT_MS = (\d+)/.exec(map)?.[1]);
    assert.ok(RAINFOREST_LOAD_TIMEOUT_MS >= 8000 && RAINFOREST_LOAD_TIMEOUT_MS <= 20000, 'timeout between 8 and 20 s');
    const { rainforest: it } = await import('../content/it/rainforest');
    const { rainforest: en } = await import('../content/en/rainforest');
    for (const c of [it, en]) assert.ok(c.map.unavailable.includes('Italian Rainforest') && c.map.unavailable.length < 140);
    const cfg = readFileSync('next.config.ts', 'utf8');
    assert.doesNotMatch(cfg, /Permissions-Policy[^\n]*fullscreen=\(\)/, 'fullscreen not disabled by the Permissions-Policy');
  });

  await test('Italian Rainforest URLs: one origin, map embed per language, never the old app', async () => {
    const { rainforest } = await import('../content/shared');
    const { resolveRainforest } = await import('../lib/rainforest-config');
    const expected = resolveRainforest({ url: process.env.NEXT_PUBLIC_RAINFOREST_URL, embed: process.env.NEXT_PUBLIC_RAINFOREST_EMBED, vercelEnv: process.env.VERCEL_ENV });
    assert.equal(rainforest.url, expected.origin);
    assert.equal(rainforest.embedEnabled, expected.embed);
    assert.equal(rainforest.embedUrl('it'), `${rainforest.url}/it/embed/map`);
    assert.equal(rainforest.embedUrl('en'), `${rainforest.url}/en/embed/map`);
    assert.equal(rainforest.sectionUrl('en', 'map'), `${rainforest.url}/en#map`);
    const { readFileSync, readdirSync, statSync } = await import('node:fs');
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
    const files = ['app', 'components', 'content', 'lib'].flatMap(walk).filter((f) => /\.(tsx?|css)$/.test(f));
    const old = files.filter((f) => readFileSync(f, 'utf8').includes('italian-innovation-map'));
    assert.deepEqual(old, [], 'no reference to the old app italian-innovation-map.vercel.app');
  });

  await test('Airtable: master table + view only, 4 fields, empty rows filtered, every page read, read-only', async () => {
    responder = (url) => {
      const off = new URL(url).searchParams.get('offset');
      if (!off) return page(bulk('a', 100), 'p2');
      if (off === 'p2') return page(bulk('b', 100), 'p3');
      return page(bulk('c', 50));
    };
    const r = await kpi.loadKpiFromAirtable();
    assert.equal(calls.length, 3, 'one request per page');
    assert.equal(r.activeOrganisations, 250);
    assert.equal(r.recordsRead, 250);
    for (const c of calls) {
      const u = new URL(c.url);
      assert.equal(u.pathname, '/v0/appvqTL4nbC6uzOQ6/tblrIdWOLLeGADUuP', 'RAINMAKERS OS table only');
      assert.equal(u.searchParams.get('view'), 'viwWiCyBD2YCQ2VPk', 'the IRF PUBLIC view, as Italian Rainforest');
      assert.deepEqual(u.searchParams.getAll('fields[]').sort(), Object.values(FIELDS).sort());
      assert.equal(u.searchParams.get('filterByFormula'), "NOT({COMPANY NAME} = '')");
      assert.equal(c.method, 'GET', 'never writes');
      assert.equal(c.auth, 'Bearer pat-test-only');
    }
  });

  await test('Airtable: a renamed column (formula 422) falls back to reading without the filter', async () => {
    responder = (url) => (new URL(url).searchParams.get('filterByFormula') ? new Response('{}', { status: 422 }) : page(bulk('d')));
    const r = await kpi.loadKpiFromAirtable();
    assert.equal(r.activeOrganisations, 120);
    assert.equal(calls.length, 2);
  });

  await test('errors: API down / rate limit / implausible answer → never zeros, the dated snapshot is shown', async () => {
    for (const bad of [() => new Response('{}', { status: 503 }), () => new Response('{}', { status: 429 }), () => page(bulk('e', 3))]) {
      responder = bad;
      await assert.rejects(kpi.loadKpiFromAirtable());
    }
    // outside Next.js the shared cache is unavailable: getEcosystemKpi must still answer with the snapshot
    const shown = await kpi.getEcosystemKpi();
    assert.equal(shown.source, 'snapshot');
    assert.ok(shown.activeOrganisations > 0 && shown.italy > 0, 'no zeros');
    assert.equal(shown.activeOrganisations, kpi.snapshotKpi().activeOrganisations);
  });

  await test('not configured: no token → not_configured, no request', async () => {
    const saved = process.env.AIRTABLE_MASTER_PAT;
    delete process.env.AIRTABLE_MASTER_PAT;
    await assert.rejects(kpi.loadKpiFromAirtable(), /not_configured/);
    assert.equal(calls.length, 0);
    process.env.AIRTABLE_MASTER_PAT = saved;
  });

  await test('refresh interval: 6 hours by default, KPI_REFRESH_HOURS between 1 and 168', () => {
    assert.equal(kpi.refreshSeconds(), 21600);
    process.env.KPI_REFRESH_HOURS = '24';
    assert.equal(kpi.refreshSeconds(), 86400);
    process.env.KPI_REFRESH_HOURS = '0';
    assert.equal(kpi.refreshSeconds(), 21600);
    delete process.env.KPI_REFRESH_HOURS;
  });

  await test('manual refresh: 401 without CRON_SECRET, nothing read', async () => {
    const route = await import('../app/api/kpi/refresh/route');
    process.env.CRON_SECRET = 'cron-test-only';
    assert.equal((await route.POST(new Request('http://localhost/api/kpi/refresh', { method: 'POST' }))).status, 401);
    assert.equal((await route.GET(new Request('http://localhost/api/kpi/refresh', { headers: { authorization: 'Bearer wrong' } }))).status, 401);
    assert.equal(calls.length, 0);
    // Airtable down: 503, the cache is not touched (revalidateTag would need the Next.js runtime and is never reached)
    responder = () => new Response('{}', { status: 503 });
    const r = await route.POST(new Request('http://localhost/api/kpi/refresh', { method: 'POST', headers: { authorization: 'Bearer cron-test-only' } }));
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), { ok: false, refreshed: false, error: 'airtable_503' });
    delete process.env.CRON_SECRET;
  });

  await test('errors after a good read: the last successful figures are kept (before the dated snapshot)', async () => {
    kpi.rememberKpi({ activeOrganisations: 800, italy: 540, categories: [], asOf: '2026-11-30T10:00:00Z', source: 'airtable' });
    const shown = await kpi.getEcosystemKpi(); // outside Next.js the shared cache fails: fallback path
    assert.equal(shown.activeOrganisations, 800);
    assert.equal(shown.source, 'airtable');
  });

  await test('NEWS article figures: live tokens filled, fallback when the figures are a snapshot or unknown', async () => {
    const news = await import('../lib/news');
    const live = { activeOrganisations: 1128, italy: 900, international: 23, categories: [{ key: 'vc', count: 157 }, { key: 'events', count: 134 }, { key: 'cvc', count: 39 }], regions: [{ key: 'lombardia', count: 392 }], cities: 177, cityCounts: [{ key: 'MILANO', count: 330 }], regionTypes: { lombardia: { vc: 91, incubator: 10, 'private-incubator': 30 } }, asOf: '2026-12-22T10:00:00Z', source: 'airtable' as const };
    const f = news.irfFigures(live);
    const s = '{{IRF_PLAYERS|1120}} · {{IRF_TYPES|21}} · {{IRF_REGIONS|20}} · {{IRF_CITIES|179}} · {{IRF_ABROAD|22}} · {{IRF_TYPE:vc|156}} · {{IRF_FAMILY:financial|351}} · {{IRF_REGION:lombardia|386}} · {{IRF_CITY:MILANO|324}} · {{IRF_REGION_TYPE:lombardia:incubator+private-incubator|38}} · {{IRF_TYPE:nope|5}}';
    assert.equal(news.fillFigures(s, f, 'it'), '1.128 · 3 · 1 · 177 · 23 · 157 · 196 · 392 · 330 · 40 · 5');
    assert.equal(news.fillFigures('{{IRF_PLAYERS|1120}}', f, 'en'), '1,128');
    assert.equal(news.fillFigures(s, news.irfFigures({ ...live, source: 'snapshot' }), 'it'), '1.120 · 21 · 20 · 179 · 22 · 156 · 351 · 386 · 324 · 38 · 5');
    const a = news.publishedArticles().find((x) => x.id === 'irf-launch-2026-12');
    assert.ok(a, 'Italian Rainforest article published');
    for (const t of [a!.it, a!.en!]) assert.ok(!/\{\{/.test(JSON.stringify(news.filledText(t, f, 'it'))), 'no unfilled token');
  });

  console.error = origError;
  console.log(`\n${n} KPI tests passed`);
}

main().catch((err) => {
  console.error = origError;
  console.error(err);
  process.exit(1);
});
