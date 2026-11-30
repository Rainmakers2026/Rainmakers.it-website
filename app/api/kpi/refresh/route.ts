import { revalidateTag } from 'next/cache';
import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { getEcosystemKpi, KPI_TAG, loadKpiFromAirtable, refreshSeconds, rememberKpi, type EcosystemKpi } from '@/lib/kpi/rainmakers-os';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Only the counts and the dates: never records, names or credentials. */
const status = (k: EcosystemKpi) => ({
  source: k.source,
  asOf: k.asOf,
  activeOrganisations: k.activeOrganisations,
  italy: k.italy,
  categories: k.categories,
  recordsRead: k.recordsRead ?? null,
  unmappedTypes: k.unmappedTypes ?? [],
  refreshHours: refreshSeconds() / 3600,
});

/**
 * Ecosystem figures from RAINMAKERS OS (lib/kpi/rainmakers-os.ts).
 * GET  → current figures, their date and source ("airtable" or the dated "snapshot").
 * POST → manual refresh: reads Airtable first; only if the read succeeds the shared cache is dropped, so the home pages
 *        rebuild with fresh figures at their next visit. If Airtable is unreachable nothing changes online (503).
 * Both need "Authorization: Bearer <CRON_SECRET>". Cost of a manual refresh: two reads (~32 API requests).
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  return json({ ok: true, ...status(await getEcosystemKpi()) });
}

export async function POST(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  let fresh: EcosystemKpi;
  try {
    fresh = await loadKpiFromAirtable();
  } catch (err) {
    const error = err instanceof Error ? err.message : 'error';
    console.error('[kpi] manual refresh failed, figures online unchanged:', error);
    return json({ ok: false, refreshed: false, error }, 503);
  }
  rememberKpi(fresh);
  revalidateTag(KPI_TAG);
  return json({ ok: true, refreshed: true, ...status(fresh) });
}
