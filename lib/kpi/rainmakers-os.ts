import 'server-only';
import { unstable_cache } from 'next/cache';
import { rainforest } from '@/content/shared';
import { ACTIVE_STATUS, INACTIVE_STATUS, PLAYER_TYPES, classifyType, nameKey, placeOf } from './taxonomy';

/**
 * Ecosystem figures of the site, computed from the master database RAINMAKERS OS on Airtable (2026-11-30; rules aligned
 * with Italian Rainforest on 2026-12-10).
 *
 * Source (read-only): base "Rainmakers_OS_STAGING_nuovi_contatti da Supabase" → table "RAINMAKERS OS" → view "IRF PUBLIC".
 * Only that table is read: the staging tables (INNOVATE YOUR COMPANY, ACCELERATE YOUR STARTUP, JOIN THE GIVEBACK,
 * WORK WITH US) hold contacts not approved yet and are never queried.
 *
 * Perimeter = the public projection Italian Rainforest shows (lib/kpi/taxonomy.ts, same rules as its data layer):
 *   • a COMPANY NAME and a MAIN TYPE among the 21 public types (STARTUP / STARTUPS, TO VERIFY / ABROAD and values not in
 *     the taxonomy are left out — the last ones are reported as anomalies);
 *   • STATUS INACTIVE / INATTIVO / NON ATTIVO / CLOSED left out;
 *   • duplicate names counted once (Italian Rainforest name key, first row in view order kept).
 * Figures: total, based in Italy (REGION = one of the 20 regions, or Italy), international (REGION = a country), without
 * location (REGION empty), one count per type (they add up to the total), per region and per country. Nothing is
 * hard-coded: new rows (for example the events of the Agenda 2027 under EVENTS / PRIZES AND AWARDS) are counted as soon
 * as they are in the view with a public type.
 *
 * Refresh: one shared server cache (Next.js data cache, tag "rainmakers-os-kpi"), refreshed at most every
 * KPI_REFRESH_HOURS (default 6). Visitors never call Airtable; a refresh reads every page of the view once
 * (~18 requests at 100 rows per page). On any error the last valid figures stay online; if there are none yet, the
 * dated snapshot of content/shared.ts is shown — never zeros. Manual refresh: POST /api/kpi/refresh (CRON_SECRET).
 * The token stays on the server; only the counts reach the page. Taxonomy / data checks: `npm run kpi:audit`.
 */

export const KPI_TAG = 'rainmakers-os-kpi';

// View "IRF PUBLIC" (2026-12-21): the curated view Italian Rainforest itself publishes since 2026-12-14, so both sites show
// the same figures (the broader view viw9zAfFf5a1L1UzB also counted 28 "Events / Prizes and Awards" rows that IRF leaves
// out: 1151 vs 1123). The projection rules below still apply (they drop nothing from this view today).
const DEFAULTS = { base: 'appvqTL4nbC6uzOQ6', table: 'tblrIdWOLLeGADUuP', view: 'viwWiCyBD2YCQ2VPk' };
/** Field ids are stable when a column is renamed */
export const FIELDS = {
  name: 'fldlLQlb8UvS1nz3f', // COMPANY NAME
  mainType: 'fldttsE7zsXOawAk4', // MAIN TYPE
  region: 'fldTj44oQ1wDmHOnn', // REGION (an Italian region, or the country of an organisation based abroad)
  status: 'fldO4kT2U9TouEXy3', // STATUS: ACTIVE / INACTIVE
  city: 'fldeDZECDXs7ab0Qb', // CITY
} as const;

export interface KpiCount {
  key: string;
  count: number;
}

export interface EcosystemKpi {
  /** Publishable organisations (the Italian Rainforest perimeter) */
  activeOrganisations: number;
  /** Based in Italy */
  italy: number;
  /** Based abroad (REGION holds a country); absent in snapshots older than 2026-12-10 */
  international?: number;
  /** REGION empty or not recognised */
  unlocated?: number;
  /** One count per public type (Italian Rainforest key), largest first */
  categories: KpiCount[];
  /** Italian regions (Italian Rainforest region slug), largest first */
  regions?: KpiCount[];
  /** Countries of the organisations based abroad, largest first */
  countries?: KpiCount[];
  /** Distinct cities of the perimeter (CITY, case/accents/spaces ignored, as Italian Rainforest counts them);
   *  absent in snapshots older than 2026-12-22 */
  cities?: number;
  /** Organisations per city (same city key as `cities`), largest first; absent in snapshots */
  cityCounts?: KpiCount[];
  /** Organisations per Italian region and public type: { lombardia: { vc: 98, … } }; absent in snapshots */
  regionTypes?: Record<string, Record<string, number>>;
  /** ISO date-time of the successful read (snapshot: its verification date) */
  asOf: string;
  source: 'airtable' | 'snapshot';
  recordsRead?: number;
  /** Rows left out, by reason (team report, never shown on the page) */
  excluded?: { noName: number; startups: number; holding: number; unknownType: number; noType: number; inactive: number; duplicates: number };
  /** MAIN TYPE values not in the taxonomy: left out of the perimeter, listed for the team */
  unmappedTypes?: string[];
  /** STATUS values that are neither active nor inactive (kept in the perimeter, as in Italian Rainforest) */
  unknownStatus?: string[];
}

type Row = { id: string; fields: Record<string, unknown> };

const text = (v: unknown) => (typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)).trim();
/** Kept for callers of the previous API */
export const isItalianRegion = (v: unknown) => placeOf(text(v)).kind === 'italy';

const sorted = (m: Map<string, number>, order: string[] = []) =>
  [...m.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || order.indexOf(a.key) - order.indexOf(b.key) || a.key.localeCompare(b.key));
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
/** "Milano", "MILANO ", "milano" → one city; accents and apostrophes ignored */
const cityKey = (v: string) => v.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();

/** Pure computation (tested in scripts/test-kpi.ts) */
export function computeKpi(rows: Row[], asOf = new Date().toISOString()): EcosystemKpi {
  const seen = new Set<string>();
  const types = new Map<string, number>();
  const regions = new Map<string, number>();
  const countries = new Map<string, number>();
  const cities = new Map<string, number>();
  const regionTypes: Record<string, Record<string, number>> = {};
  const unmapped = new Set<string>();
  const unknownStatus = new Set<string>();
  const excluded = { noName: 0, startups: 0, holding: 0, unknownType: 0, noType: 0, inactive: 0, duplicates: 0 };
  let total = 0;
  let italy = 0;
  let international = 0;
  let unlocated = 0;
  for (const r of rows) {
    const name = text(r.fields[FIELDS.name]);
    if (!name) {
      excluded.noName++;
      continue;
    }
    const rawType = text(r.fields[FIELDS.mainType]);
    const cls = classifyType(rawType);
    if (cls.kind !== 'public') {
      if (cls.kind === 'startup') excluded.startups++;
      else if (cls.kind === 'holding') excluded.holding++;
      else if (cls.kind === 'empty') excluded.noType++;
      else {
        excluded.unknownType++;
        unmapped.add(rawType.toUpperCase());
      }
      continue;
    }
    const status = text(r.fields[FIELDS.status]).toUpperCase();
    if (INACTIVE_STATUS.test(status)) {
      excluded.inactive++;
      continue;
    }
    if (status && !ACTIVE_STATUS.test(status)) unknownStatus.add(status);
    const key = nameKey(name);
    if (!key || seen.has(key)) {
      excluded.duplicates++;
      continue;
    }
    seen.add(key);
    total++;
    bump(types, cls.type.key);
    const place = placeOf(text(r.fields[FIELDS.region]));
    if (place.kind === 'italy') {
      italy++;
      if (place.region) {
        bump(regions, place.region);
        const rt = (regionTypes[place.region] ??= {});
        rt[cls.type.key] = (rt[cls.type.key] ?? 0) + 1;
      }
    } else if (place.kind === 'abroad') {
      international++;
      bump(countries, place.country);
    } else unlocated++;
    // distinct CITY values of the whole perimeter, as Italian Rainforest counts them (foreign cities included;
    // checked 2026-12-22: same figure as its home page)
    const city = cityKey(text(r.fields[FIELDS.city]));
    if (city) bump(cities, city);
  }
  return {
    activeOrganisations: total,
    italy,
    international,
    unlocated,
    categories: sorted(types, PLAYER_TYPES.map((t) => t.key)),
    regions: sorted(regions),
    countries: sorted(countries),
    cities: cities.size,
    cityCounts: sorted(cities),
    regionTypes,
    asOf,
    source: 'airtable',
    recordsRead: rows.length,
    excluded,
    ...(unmapped.size ? { unmappedTypes: [...unmapped].sort() } : {}),
    ...(unknownStatus.size ? { unknownStatus: [...unknownStatus].sort() } : {}),
  };
}

function config() {
  const token = process.env.AIRTABLE_MASTER_PAT_RAINMAKERS || process.env.AIRTABLE_MASTER_PAT;
  return token
    ? {
        token,
        base: process.env.AIRTABLE_KPI_BASE_ID || process.env.AIRTABLE_MASTER_BASE_ID || DEFAULTS.base,
        table: process.env.AIRTABLE_KPI_TABLE_ID || process.env.AIRTABLE_MASTER_TABLE_ID || DEFAULTS.table,
        view: process.env.AIRTABLE_KPI_VIEW_ID || process.env.AIRTABLE_MASTER_VIEW_ID || DEFAULTS.view,
      }
    : null;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Reads every page of the view (only the fields needed). Throws on any error: the caller keeps the last valid data. */
async function readView(cfg: NonNullable<ReturnType<typeof config>>, useFormula = true): Promise<Row[]> {
  const rows: Row[] = [];
  let offset: string | undefined;
  for (let page = 0; page < 60; page++) {
    const q = new URLSearchParams({ view: cfg.view, pageSize: '100', returnFieldsByFieldId: 'true' });
    for (const f of Object.values(FIELDS)) q.append('fields[]', f);
    // skip the empty rows of the grid (fewer pages); dropped automatically if the column was renamed
    if (useFormula) q.set('filterByFormula', "NOT({COMPANY NAME} = '')");
    if (offset) q.set('offset', offset);
    const res = await fetch(`https://api.airtable.com/v0/${cfg.base}/${cfg.table}?${q}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 422 && useFormula && page === 0) return readView(cfg, false);
    if (!res.ok) throw new Error(`airtable_${res.status}`);
    const body = (await res.json()) as { records?: Row[]; offset?: string };
    rows.push(...(body.records ?? []));
    offset = body.offset;
    if (!offset) return rows;
    await pause(220); // Airtable: max 5 requests per second per base
  }
  throw new Error('airtable_too_many_pages');
}

/** Uncached read + computation + sanity checks (exported for the tests and the manual refresh). */
export async function loadKpiFromAirtable(): Promise<EcosystemKpi> {
  const cfg = config();
  if (!cfg) throw new Error('not_configured');
  const kpi = computeKpi(await readView(cfg));
  // a half-empty answer is an error, not news: keep the previous figures
  if (kpi.activeOrganisations < 100 || kpi.italy > kpi.activeOrganisations) throw new Error('implausible_result');
  return kpi;
}

export function snapshotKpi(): EcosystemKpi {
  const s = rainforest.stats;
  return { activeOrganisations: s.activeOrganisations, italy: s.italy, categories: s.categories.map((c) => ({ ...c })), asOf: s.asOf, source: 'snapshot' };
}

export const refreshSeconds = () => {
  const h = Number(process.env.KPI_REFRESH_HOURS);
  return Math.round((Number.isFinite(h) && h >= 1 && h <= 168 ? h : 6) * 3600);
};

const cachedKpi = unstable_cache(loadKpiFromAirtable, ['rainmakers-os-kpi', 'v3'] /* v3 (2026-12-22): cities, per-city and region×type counts for the NEWS article; v2 (2026-12-10): Italian Rainforest perimeter */, { revalidate: refreshSeconds(), tags: [KPI_TAG] });

/** Last successful read seen by this server instance (fallback before the dated snapshot). */
let lastGood: EcosystemKpi | null = null;
export const rememberKpi = (k: EcosystemKpi) => {
  if (k.source === 'airtable') lastGood = k;
};

/**
 * Figures for the pages: shared cache (stale figures stay while a background refresh fails); if nothing is cached, the
 * last successful read of this instance, else the dated snapshot — never zeros.
 */
export async function getEcosystemKpi(): Promise<EcosystemKpi> {
  try {
    const k = await cachedKpi();
    rememberKpi(k);
    return k;
  } catch (err) {
    console.error('[kpi] RAINMAKERS OS not readable, showing the last verified figures:', err instanceof Error ? err.message : 'error');
    return lastGood ?? snapshotKpi();
  }
}
