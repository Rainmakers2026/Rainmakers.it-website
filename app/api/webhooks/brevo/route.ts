import { timingSafeEqual } from 'node:crypto';
import { runAfter } from '@/lib/pipeline/background';
import { json } from '@/lib/api/guard';
import { brevoUnsubscribeEmail } from '@/lib/crm/sync';
import { BREVO_LIST, brevoEnabled } from '@/lib/pipeline/config';
import { unsubscribeEmail } from '@/lib/pipeline/newsletter';
import { processRow } from '@/lib/pipeline/process';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Brevo → Supabase unsubscribes (marketing webhook, event "unsubscribed"), for "Gocce di Innovazione" only.
 * Answers 404 until the Brevo sync is on and BREVO_WEBHOOK_SECRET is set. Auth: preferably the webhook's bearer auth
 * (Brevo `auth: { type: 'bearer', token }` → `Authorization: Bearer <BREVO_WEBHOOK_SECRET>`, never in URLs or logs);
 * the legacy `?secret=<BREVO_WEBHOOK_SECRET>` query is still accepted until every webhook has been rotated. Events of other lists (e.g. Italian Rainforest's) are ignored;
 * an address Supabase does not know is ignored. Then the Airtable record is updated in the background.
 */
export async function POST(req: Request) {
  const secret = process.env.BREVO_WEBHOOK_SECRET;
  if (!brevoEnabled() || !secret) return json({ ok: false, error: 'not_found' }, 404);
  const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]?.trim();
  const given = Buffer.from(bearer ?? new URL(req.url).searchParams.get('secret') ?? '');
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ ok: false, error: 'unauthorized' }, 401);

  const event = (await req.json().catch(() => null)) as { list_id?: unknown } | null;
  const email = brevoUnsubscribeEmail(event);
  if (!email) return json({ ok: true, ignored: true });
  const lists = Array.isArray(event?.list_id) ? event.list_id.map(Number) : event?.list_id != null ? [Number(event.list_id)] : [];
  if (lists.length && !lists.includes(BREVO_LIST.newsletter_subscribers)) return json({ ok: true, ignored: 'other_list' });
  const r = await unsubscribeEmail(email);
  if (r.action === 'error') return json({ ok: false, error: 'error' }, 500);
  const id = r.id;
  if (r.action === 'unsubscribed' && id) runAfter(() => processRow('newsletter_subscribers', id));
  return json({ ok: true, state: r.action });
}
