import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { runAirtableSync } from '@/lib/crm/sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Supabase → Airtable "Rainmakers OS" worker (lib/crm/sync.ts → runAirtableSync). PREPARED, NOT SCHEDULED: add it to
 * vercel.json → crons only when activating (docs/crm/README.md, section 9). Without CRM_SYNC_AIRTABLE_ENABLED=1 and the
 * Airtable credentials it answers { disabled: true } and makes no network call.
 * Sends only public metrics and manually approved contacts (0012_airtable_gate.sql).
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  const result = await runAirtableSync();
  return json(result, result.ok ? 200 : 500);
}
