import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { runMasterTransfer, runStagingCleanup, runUsersOut } from '@/lib/pipeline/master';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Flow C (lib/pipeline/master.ts): approved staging records → master RAINMAKERS OS (CREATE / UPDATE as authorised by
 * the reviewer), exits (MASTER ACTION REJECT / DELETE → RM - USERS OUT, switch CRM_USERS_OUT_ENABLED), then staging
 * cleanup ≥ 24 h after a verified transfer. Authorization: Bearer CRON_SECRET.
 * Scheduled hourly by Supabase pg_cron (Preview) / vercel.json (Production). The answer carries Airtable record ids
 * and outcomes only (no personal data).
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  const transfer = await runMasterTransfer();
  const usersOut = await runUsersOut();
  const cleanup = await runStagingCleanup();
  return json({ ok: true, ranAt: new Date().toISOString(), transfer, usersOut, cleanup });
}
