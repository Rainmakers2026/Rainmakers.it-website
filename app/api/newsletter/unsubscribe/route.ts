import { runAfter } from '@/lib/pipeline/background';
import { guard, json, readJson } from '@/lib/api/guard';
import { verifyUnsubscribe } from '@/lib/crm/links';
import { unsubscribe } from '@/lib/pipeline/newsletter';
import { processRow } from '@/lib/pipeline/process';
import { FORMS_FALLBACK_EMAIL, formsEnabled } from '@/lib/feature-switches';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Unsubscribe from "Gocce di Innovazione" (POST from /{locale}/newsletter/unsubscribe, after a click on the button, so
 * that link scanners cannot unsubscribe anyone). The link is signed per subscriber (lib/crm/links.ts); a wrong or
 * missing signature is refused without touching the database. Then: removed from the Gocce Brevo list only (other
 * lists, e.g. Italian Rainforest's, untouched) and the Airtable record updated, in the background.
 */
export async function POST(request: Request) {
  // forms switched off (urgent go-live before the Supabase realign): honest 503 with the e-mail contact
  if (!formsEnabled()) return json({ ok: false, error: 'forms_unavailable', contact: FORMS_FALLBACK_EMAIL }, 503);
  const blocked = guard(request, 'newsletter-unsubscribe');
  if (blocked) return blocked;
  const read = await readJson(request, 512);
  if (!read.ok) return read.response;
  const { c, t } = (read.body ?? {}) as { c?: unknown; t?: unknown };
  if (!verifyUnsubscribe(c, t)) return json({ ok: false, state: 'invalid' }, 400);

  const db = await unsubscribe(c);
  if (db.action === 'error') return json({ ok: false, state: 'error' }, 500);
  if (db.action === 'unsubscribed') runAfter(() => processRow('newsletter_subscribers', c));
  const state = db.action === 'not_found' ? 'invalid' : db.action;
  return json({ ok: state !== 'invalid', state });
}

export function GET() {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
}
