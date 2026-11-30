import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { publicBaseUrl, retryPending } from '@/lib/brevo/workflows';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Daily retry job (vercel.json → crons). Vercel sends "Authorization: Bearer $CRON_SECRET".
 * Retries the acknowledgement and welcome emails that failed (CRM, 0010_crm.sql). It never sends confirmation emails,
 * never adds anyone to a Brevo list and never contacts anyone without consent.
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  const result = await retryPending(publicBaseUrl(req));
  return json(result, result.ok ? 200 : 500);
}
