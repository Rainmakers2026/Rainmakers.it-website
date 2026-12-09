import 'server-only';
import { emailDryRun } from '@/lib/brevo/client';
import { BREVO_ALLOWED_TEMPLATES, BREVO_FORBIDDEN_LISTS, BREVO_FORBIDDEN_TEMPLATES } from './config';

/**
 * Supabase → Brevo. Contacts are created or updated and ADDED to one list (other list memberships, blocklist and
 * marketing preferences are never touched); welcome emails are transactional sends of the team's templates to ONE
 * address, tagged with the request id so that a send whose answer was lost can be found instead of re-sent.
 * Logs carry status codes only, never addresses.
 */
const API = 'https://api.brevo.com/v3';
const key = () => process.env.BREVO_API_KEY || '';

async function brevo(method: string, path: string, body?: unknown) {
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { 'api-key': key(), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      json = null;
    }
    return { status: res.status, ok: res.ok, json };
  } catch {
    return { status: 0, ok: false, json: null };
  }
}

export type BrevoOutcome<T = object> = ({ ok: true } & T) | { ok: false; error: string; retryable: boolean };
const fail = (status: number, json: Record<string, unknown> | null): BrevoOutcome<never> => ({
  ok: false,
  error: `http_${status}${typeof json?.code === 'string' ? `_${json.code}` : ''}`,
  retryable: status === 0 || status === 429 || status >= 500,
});

/** Create or update the contact and add it to `listId`; returns the Brevo contact id. */
export async function upsertContactInList(input: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  listId: number;
  /** Rainmakers-only attributes (RM_*), sent only when they exist in Brevo (BREVO_RM_ATTRIBUTES=1) */
  extra?: Record<string, string | boolean | null>;
}): Promise<BrevoOutcome<{ contactId: number | null }>> {
  if (BREVO_FORBIDDEN_LISTS.has(input.listId)) return { ok: false, error: 'list_not_allowed', retryable: false };
  const attributes = Object.fromEntries(
    Object.entries({ FIRSTNAME: input.firstName, LASTNAME: input.lastName, ...(input.extra ?? {}) }).filter(([k, v]) => (v !== null && v !== '') && (k === 'FIRSTNAME' || k === 'LASTNAME' || k.startsWith('RM_'))),
  );
  const created = await brevo('POST', '/contacts', { email: input.email, attributes, listIds: [input.listId], updateEnabled: true });
  if (!created.ok) return fail(created.status, created.json);
  if (typeof created.json?.id === 'number') return { ok: true, contactId: created.json.id };
  // an update answers 204 without the id: read it
  const got = await brevo('GET', `/contacts/${encodeURIComponent(input.email)}`);
  return { ok: true, contactId: got.ok && typeof got.json?.id === 'number' ? got.json.id : null };
}

/** Remove from one list only (unsubscribe from Gocce): the contact, its other lists and the blocklist stay as they are. */
export async function removeFromList(email: string, listId: number): Promise<BrevoOutcome> {
  if (BREVO_FORBIDDEN_LISTS.has(listId)) return { ok: false, error: 'list_not_allowed', retryable: false };
  const r = await brevo('POST', `/contacts/lists/${listId}/contacts/remove`, { emails: [email] });
  // not in the list / unknown contact: nothing to remove
  if (r.ok || r.status === 400 || r.status === 404) return { ok: true };
  return fail(r.status, r.json);
}

/**
 * One email from a Rainmakers template (welcome 5–9, double opt-in 18) to one address. Any other template — Italian
 * Rainforest's 2, 10, 11 above all — is refused before any call. `subject` omitted → the template's own subject.
 */
export async function sendTemplate(input: { templateId: number; email: string; name: string | null; subject?: string; tag: string; params: Record<string, string> }): Promise<BrevoOutcome<{ messageId: string; simulated?: boolean }>> {
  if (BREVO_FORBIDDEN_TEMPLATES.has(input.templateId) || !BREVO_ALLOWED_TEMPLATES.has(input.templateId)) return { ok: false, error: 'template_not_allowed', retryable: false };
  if (emailDryRun()) {
    console.info('[email] simulated (CRM_EMAIL_DRY_RUN)', input.tag, `template ${input.templateId}`);
    return { ok: true, messageId: `simulated:${input.tag}`, simulated: true };
  }
  // Sender: the template's own — info@rainmakers.it "Il team di Rainmakers" on every Rainmakers template since
  // 2026-12-08 (domain authenticated). BREVO_WELCOME_SENDER_EMAIL / _NAME override it only if set (not needed).
  const senderEmail = process.env.BREVO_WELCOME_SENDER_EMAIL;
  const r = await brevo('POST', '/smtp/email', {
    ...(senderEmail ? { sender: { email: senderEmail, name: process.env.BREVO_WELCOME_SENDER_NAME || 'Il team di Rainmakers' } } : {}),
    templateId: input.templateId,
    to: [{ email: input.email, ...(input.name ? { name: input.name } : {}) }],
    subject: input.subject,
    params: input.params,
    tags: [input.tag],
  });
  if (r.ok && typeof r.json?.messageId === 'string') return { ok: true, messageId: r.json.messageId };
  if (r.ok) return { ok: true, messageId: 'accepted' };
  return fail(r.status, r.json);
}

/** Was a message with this tag already accepted by Brevo? (a send whose answer was lost) */
export async function findSentByTag(tag: string): Promise<{ known: boolean; messageId: string | null }> {
  const r = await brevo('GET', `/smtp/statistics/events?limit=10&days=30&tags=${encodeURIComponent(tag)}`);
  if (!r.ok) return { known: false, messageId: null };
  const events = (r.json?.events as { messageId?: string; event?: string }[] | undefined) ?? [];
  const hit = events.find((e) => e.messageId);
  return { known: true, messageId: hit?.messageId ?? null };
}
