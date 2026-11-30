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
  const bulk = (prefix: string, count = 120) => Array.from({ length: count }, (_, i) => row(`${prefix}${i}`, `${prefix} org ${i}`, 'VC', 'LOMBARDIA'));
  const page = (records: unknown[], offset?: string) => new Response(JSON.stringify({ records, ...(offset ? { offset } : {}) }), { status: 200 });

  await test('rules: startups, empty names / types and INACTIVE rows left out; duplicates counted once', () => {
    const r = kpi.computeKpi([
      row('1', 'Alpha Ventures', 'VC', 'LOMBARDIA'),
      row('2', '  alpha   ventures ', 'VC', 'LAZIO'), // duplicate (case, spaces): first row kept
      row('3', 'Beta', 'STARTUP', 'LOMBARDIA'),
      row('4', '', 'VC', 'LOMBARDIA'),
      row('5', 'Gamma', '', 'LOMBARDIA'),
      row('6', 'Delta Hub', 'INCUBATOR / ACCELERATOR', 'TRENTINO-ALTO ADIGE'),
      row('7', 'Epsilon', 'MEDIA', 'Valle d’Aosta'),
      row('8', 'Zeta', 'COWORKING', 'UK'),
      row('9', 'Eta', 'ASSOCIATIONS', 'PIEMONTE', 'INACTIVE'),
      row('10', 'Theta', 'NUOVO TIPO', 'SICILIA'),
    ], '2026-11-30T00:00:00Z');
    assert.equal(r.activeOrganisations, 5, 'Alpha, Delta, Epsilon, Zeta, Theta');
    assert.equal(r.italy, 4, 'all but UK');
    assert.deepEqual(r.categories.map((c) => [c.key, c.count]), [['vc', 1], ['incubators', 1], ['media', 1], ['coworking', 1]]);
    assert.deepEqual(r.unmappedTypes, ['NUOVO TIPO'], 'unknown MAIN TYPE: counted in the total, reported');
    assert.equal(r.source, 'airtable');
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
      assert.equal(u.searchParams.get('view'), 'viw9zAfFf5a1L1UzB');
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

  console.error = origError;
  console.log(`\n${n} KPI tests passed`);
}

main().catch((err) => {
  console.error = origError;
  console.error(err);
  process.exit(1);
});
