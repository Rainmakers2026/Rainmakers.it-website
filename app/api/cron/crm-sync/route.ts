import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { runPending } from '@/lib/pipeline/process';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * CRM retry / reconciliation job (lib/pipeline/process.ts → runPending): every row of the five tables with an
 * Airtable, Brevo or welcome step still due (backoff permitting) is processed again. Authorization: Bearer CRON_SECRET.
 * Scheduled by vercel.json (Production); callable by hand (or by any scheduler) in Preview.
 * The answer carries step outcomes only (no personal data).
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  const result = await runPending();
  return json({ ok: true, ranAt: new Date().toISOString(), result });
}
