import { runAfter } from '@/lib/pipeline/background';
import { guard, json, readJson } from '@/lib/api/guard';
import { publicBaseUrl } from '@/lib/brevo/workflows';
import { notifyNewsletter } from '@/lib/brevo/notify';
import { NEWSLETTER_FORM } from '@/lib/crm/forms';
import { CONFIRM_TOKEN } from '@/lib/crm/links';
import { confirm } from '@/lib/pipeline/newsletter';
import { processRow } from '@/lib/pipeline/process';
import { welcomeEnabled } from '@/lib/pipeline/config';
import { FORMS_FALLBACK_EMAIL, formsEnabled } from '@/lib/feature-switches';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Double opt-in confirmation (POST from the confirmation page's button, never on link load, so that mail-scanner
 * prefetches cannot confirm on the person's behalf). On success: SUBSCRIBED in Supabase; Airtable (NEWSLETTER SUBSCRIBED
 * USERS), the Brevo list "Gocce di Innovazione" and the welcome template follow in the background (lib/pipeline).
 */
export async function POST(request: Request) {
  // forms switched off (urgent go-live before the Supabase realign): honest 503 with the e-mail contact
  if (!formsEnabled()) return json({ ok: false, error: 'forms_unavailable', contact: FORMS_FALLBACK_EMAIL }, 503);
  const blocked = guard(request, 'newsletter-confirm');
  if (blocked) return blocked;
  const read = await readJson(request, 512);
  if (!read.ok) return read.response;
  const token = (read.body as { token?: unknown })?.token;
  if (typeof token !== 'string' || !CONFIRM_TOKEN.test(token)) return json({ ok: false, state: 'invalid' }, 400);

  const { state, row, unsubscribeUrl } = await confirm(token, publicBaseUrl(request));
  if (state === 'error') return json({ ok: false, state }, 500);
  if (state === 'confirmed' && row) {
    const id = row.id;
    runAfter(() => processRow('newsletter_subscribers', id));
    await notifyNewsletter({ email: row.email, locale: row.locale === 'en' ? 'en' : 'it', source: NEWSLETTER_FORM.id });
  }
  // welcomeEmail: the page mentions a welcome email only when one is actually queued (CRM_WELCOME_ENABLED + Brevo on)
  return json({
    ok: state === 'confirmed' || state === 'already_confirmed',
    state,
    unsubscribeUrl: unsubscribeUrl ?? null,
    welcomeEmail: state === 'confirmed' && welcomeEnabled(),
  });
}

export function GET() {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
}
