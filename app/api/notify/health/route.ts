import { json } from '@/lib/api/guard';
import { cronAuthorized } from '@/lib/api/cron-auth';
import { smtpConfig, smtpDryRun, verifySmtp } from '@/lib/notify/smtp';
import { environmentLabel } from '@/lib/notify/internal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Internal SMTP check (Authorization: Bearer CRON_SECRET): connection to the Brevo relay on port 587, STARTTLS and
 * authentication, from the Vercel runtime. Sends nothing. The answer carries no credentials and no address.
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return json({ ok: false, error: 'unauthorized' }, 401);
  const cfg = smtpConfig();
  const check = await verifySmtp();
  return json({
    ok: check.ok,
    environment: environmentLabel(),
    configured: !!cfg,
    host: cfg?.host ?? null,
    port: cfg?.port ?? null,
    dryRun: smtpDryRun(),
    connection: check.ok ? 'connected, STARTTLS and authentication OK' : check.reason,
  });
}
