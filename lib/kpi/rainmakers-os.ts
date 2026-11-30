import 'server-only';
import { unstable_cache } from 'next/cache';
import { rainforest } from '@/content/shared';

/**
 * Ecosystem figures of the site, computed from the master database RAINMAKERS OS on Airtable (2026-11-30).
 *
 * Source (read-only): base "Rainmakers_OS_STAGING_nuovi_contatti da Supabase" → table "RAINMAKERS OS" → its view.
 * Only that table is read: the staging tables (INNOVATE YOUR COMPANY, ACCELERATE YOUR STARTUP, JOIN THE GIVEBACK,
 * WORK WITH US) hold contacts not approved yet and are never queried.
 *
 * Rules (the ones documented in content/shared.ts → rainforest.stats since 2026-11-24, unchanged):
 *   • ecosystem organisations only: rows with a COMPANY NAME and a MAIN TYPE other than "STARTUP";
 *   • INACTIVE rows (status column, currently named "Pasted field 8") left out;
 *   • duplicate names counted once (case and spaces ignored, first row in view order kept);
 *   • "italy" = organisations whose REGION is one of the 20 Italian regions;
 *   • categories follow MAIN TYPE, so each organisation counts once and the categories add up to the total.
 *
 * Refresh: one shared server cache (Next.js data cache, tag "rainmakers-os-kpi"), refreshed at most every
 * KPI_REFRESH_HOURS (default 6). Visitors never call Airtable; a refresh reads every page of the view once
 * (~16 requests at 100 rows per page). On any error the last valid figures stay online; if there are none yet, the
 * dated snapshot of content/shared.ts is shown — never zeros. Manual refresh: POST /api/kpi/refresh (CRON_SECRET).
 * The token stays on the server; only the counts reach the page.
 */

export const KPI_TAG = 'rainmakers-os-kpi';

const DEFAULTS = { base: 'appvqTL4nbC6uzOQ6', table: 'tblrIdWOLLeGADUuP', view: 'viw9zAfFf5a1L1UzB' };
/** Field ids are stable when a column is renamed */
export const FIELDS = {
  name: 'fldlLQlb8UvS1nz3f', // COMPANY NAME
  mainType: 'fldttsE7zsXOawAk4', // MAIN TYPE
  region: 'fldTj44oQ1wDmHOnn', // REGION
  status: 'fldO4kT2U9TouEXy3', // "Pasted field 8": ACTIVE / INACTIVE / …
} as const;

/** MAIN TYPE → category key used by the site copy (content/it|en/rainforest.ts → categories) */
const CATEGORY: Record<string, string> = {
  VC: 'vc',
  'INCUBATOR / ACCELERATOR': 'incubators',
  ASSOCIATIONS: 'associations',
  MEDIA: 'media',
  PST: 'pst',
  'VENTURE BUILDER/STARTUP STUDIO': 'studios',
  'BAN/CLUB DEAL': 'angels',
  INSTITUTIONS: 'institutions',
  COWORKING: 'coworking',
  CVC: 'cvc',
  'CORSI DI FORMAZIONE': 'training',
  'CROWDFUNDING PLATFORM': 'crowdfunding',
  'PERCORSI FORMATIVI PRIVATI': 'privateTraining',
  'FAMILY OFFICE': 'familyOffices',
  'BANCHE PER STARTUP': 'banks',
};

const REGIONS = new Set([
  'ABRUZZO', 'BASILICATA', 'CALABRIA', 'CAMPANIA', 'EMILIA ROMAGNA', 'FRIULI VENEZIA GIULIA', 'LAZIO', 'LIGURIA',
  'LOMBARDIA', 'MARCHE', 'MOLISE', 'PIEMONTE', 'PUGLIA', 'SARDEGNA', 'SICILIA', 'TOSCANA', 'TRENTINO ALTO ADIGE',
  'UMBRIA', 'VALLE D AOSTA', 'VENETO',
]);

export interface EcosystemKpi {
  activeOrganisations: number;
  italy: number;
  categories: { key: string; count: number }[];
  /** ISO date-time of the successful read (snapshot: its verification date) */
  asOf: string;
  source: 'airtable' | 'snapshot';
  recordsRead?: number;
  /** MAIN TYPE values not mapped to a category (counted in the total, listed for the team) */
  unmappedTypes?: string[];
}

type Row = { id: string; fields: Record<string, unknown> };

const text = (v: unknown) => (typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)).trim();
const normRegion = (v: unknown) =>
  text(v).normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[-'’/]/g, ' ').replace(/\s+/g, ' ').trim();
export const isItalianRegion = (v: unknown) => {
  const r = normRegion(v);
  return REGIONS.has(r) || /^(TRENTINO|FRIULI|EMILIA|VALLE D)/.test(r);
};

/** Pure computation (tested in scripts/test-kpi.ts) */
export function computeKpi(rows: Row[], asOf = new Date().toISOString()): EcosystemKpi {
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const unmapped = new Set<string>();
  let total = 0;
  let italy = 0;
  for (const r of rows) {
    const name = text(r.fields[FIELDS.name]).replace(/\s+/g, ' ').toLowerCase();
    const type = text(r.fields[FIELDS.mainType]).toUpperCase();
    if (!name || !type || type === 'STARTUP') continue;
    if (text(r.fields[FIELDS.status]).toUpperCase().startsWith('INACTIVE')) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    total++;
    if (isItalianRegion(r.fields[FIELDS.region])) italy++;
    const key = CATEGORY[type];
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    else unmapped.add(type);
  }
  const order: string[] = rainforest.stats.categories.map((c) => c.key);
  return {
    activeOrganisations: total,
    italy,
    categories: [...counts.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || order.indexOf(a.key) - order.indexOf(b.key)),
    asOf,
    source: 'airtable',
    recordsRead: rows.length,
    ...(unmapped.size ? { unmappedTypes: [...unmapped] } : {}),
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

/** Reads every page of the view (only the 4 fields needed). Throws on any error: the caller keeps the last valid data. */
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

const cachedKpi = unstable_cache(loadKpiFromAirtable, ['rainmakers-os-kpi', 'v1'], { revalidate: refreshSeconds(), tags: [KPI_TAG] });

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
