import { gdiNewsletterSchema } from '@/lib/crm/schema';
import { guard, isBot, json, readJson } from '@/lib/api/guard';
import { publicBaseUrl } from '@/lib/brevo/workflows';
import { subscribe } from '@/lib/pipeline/newsletter';
import { notifyNewsletterRequest } from '@/lib/notify/internal';
import { FORMS_FALLBACK_EMAIL, formsEnabled } from '@/lib/feature-switches';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4096;

/**
 * "Gocce di Innovazione", the only newsletter (2026-11-11), with double opt-in:
 * validate → contact + newsletter_subscriptions 'pending_confirmation' + editorial interests + consent event in Supabase
 * → confirmation email. Nobody is added to a Brevo list here (the Brevo sync is prepared, not active).
 */
export async function POST(request: Request) {
  // forms switched off (urgent go-live before the Supabase realign): honest 503 with the e-mail contact
  if (!formsEnabled()) return json({ ok: false, error: 'forms_unavailable', contact: FORMS_FALLBACK_EMAIL }, 503);
  const blocked = guard(request, 'newsletter');
  if (blocked) return blocked;

  const read = await readJson(request, MAX_BODY_BYTES);
  if (!read.ok) return read.response;
  const body = read.body as { website?: unknown; elapsedMs?: unknown };
  // Spam traps: look like a normal request, store and send nothing
  if (isBot(body?.website, body?.elapsedMs)) return json({ ok: true, state: 'pending' });

  const parsed = gdiNewsletterSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, state: 'error', error: 'validation' }, 422);
  const d = parsed.data;

  // 2026-12-01: public.newsletter_subscribers (PENDING + consent) → double opt-in email (lib/pipeline/newsletter.ts)
  const state = await subscribe({ email: d.email, firstName: d.firstName, lastName: d.lastName, locale: d.locale, baseUrl: publicBaseUrl(request) });
  // Trigger 5 (internal SMTP notification, lib/notify): a NEW request to subscribe only — never for someone already
  // subscribed or who asked a few minutes ago. Independent from the save, whose outcome it reports. Awaited.
  if (state === 'pending' || state === 'email_failed' || state === 'error') {
    await notifyNewsletterRequest({ email: d.email, firstName: d.firstName, lastName: d.lastName, locale: d.locale, source: d.source ?? null, stored: state !== 'error' });
  }
  if (state === 'error') return json({ ok: false, state }, 500);
  // Saved, but the confirmation email failed: honest answer, the visitor can retry later
  if (state === 'email_failed') return json({ ok: false, state }, 503);
  return json({ ok: true, state });
}

export function GET() {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
}
