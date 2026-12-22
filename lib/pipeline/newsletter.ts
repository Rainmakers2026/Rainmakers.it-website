import 'server-only';
import type { Locale } from '@/content/types';
import { PRIVACY_VERSION } from '@/lib/crm/forms';
import { confirmToken, unsubscribeUrl, verifyConfirmToken } from '@/lib/crm/links';
import { NEWSLETTER_CONSENT_VERSION } from '@/lib/options';
import { brevoConfig } from '@/lib/brevo/client';
import { sendTransactional } from '@/lib/brevo/transactional';
import { confirmationEmail } from '@/lib/brevo/templates';
import { doiTemplate, isTestEnvironment, mayEmail, unsubMoveEnabled } from './config';
import { sendTemplate } from './brevo';
import { getRow, insertRow, selectRows, updateRow } from './store';

/**
 * "Gocce di Innovazione" on public.newsletter_subscribers (CRM architecture of 2026-12-01).
 * PENDING (consent recorded, confirmation email sent) → SUBSCRIBED (double opt-in confirmed: Airtable + Brevo list +
 * welcome, see process.ts) → UNSUBSCRIBED (removed from the Gocce list only). Nobody is subscribed without this form or
 * the separate, unticked box of the request forms; an unsubscribed person comes back only by subscribing again.
 */
export const CONFIRM_TTL_HOURS = 48;
const RESEND_AFTER_MS = 10 * 60_000;

export interface SubscriberRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  locale: 'it' | 'en' | null;
  newsletter_consent: boolean;
  newsletter_consent_at: string;
  newsletter_consent_version: string;
  privacy_notice_version: string;
  subscription_status: 'PENDING' | 'SUBSCRIBED' | 'UNSUBSCRIBED' | 'BLOCKED';
  double_opt_in_confirmed: boolean;
  double_opt_in_confirmed_at: string | null;
  unsubscribed_at: string | null;
  brevo_contact_id: number | null;
  brevo_sync_status: string;
  brevo_sync_attempts: number;
  brevo_synced_at: string | null;
  airtable_record_id: string | null;
  airtable_sync_status: string;
  airtable_sync_attempts: number;
  confirmation_sent_at: string | null;
  welcome_status: string;
  welcome_attempts: number;
  welcome_claimed_at: string | null;
  welcome_message_id: string | null;
  is_test: boolean;
  [column: string]: unknown;
}

export type SubscribeState = 'pending' | 'pending_recent' | 'already' | 'email_failed' | 'error';

/** Confirmation page of one locale; the same signed token for every link of one request. */
export const confirmPageUrl = (baseUrl: string, locale: Locale, token: string) => `${baseUrl}/${locale}/newsletter/confirm?token=${token}`;

/**
 * Double opt-in email. BREVO_DOI_TEMPLATE_ID=18 → Brevo template 18 with DOIurl (the subscription's language),
 * DOIurl_IT, DOIurl_EN, FIRSTNAME, LASTNAME; unset → the HTML of lib/brevo/templates.ts. The links open a page that
 * confirms only on an explicit click (POST), never on load. Same protections as every email: Preview allowlist
 * (CRM_TEST_RECIPIENTS), CRM_EMAIL_DRY_RUN, Rainmakers templates only. An ambiguous template error (timeout, 5xx, 429)
 * may hide an accepted email: no automatic HTML fallback then, and a new request is accepted only after 10 minutes.
 * Only a refusal of the template itself (HTTP 400 / 404: missing, inactive or invalid template) falls back to the HTML
 * once; authentication / permission errors (401, 403) and any other error never do.
 */
async function sendConfirmationEmail(row: SubscriberRow, baseUrl: string): Promise<boolean> {
  const locale: Locale = row.locale === 'en' ? 'en' : 'it';
  const token = confirmToken(row.id, CONFIRM_TTL_HOURS);
  if (!token) return false;
  if (!mayEmail(row.email)) {
    console.info('[newsletter] confirmation email not sent: recipient outside the test allowlist (Preview)');
    return false;
  }
  if (!brevoConfig()) return false;
  const urls = { it: confirmPageUrl(baseUrl, 'it', token), en: confirmPageUrl(baseUrl, 'en', token) };
  const attempt = Number(row.confirmation_attempts ?? 0) + 1;

  let sent: boolean | null = null; // null = template not used / definitely refused → HTML
  let ambiguous = false;
  const doi = doiTemplate();
  if (doi.state === 'invalid') console.error('[newsletter] BREVO_DOI_TEMPLATE_ID refused (Rainmakers DOI template is 18): HTML confirmation used');
  if (doi.state === 'on') {
    const r = await sendTemplate({
      templateId: doi.id,
      email: row.email,
      name: [row.first_name, row.last_name].filter(Boolean).join(' ') || null,
      tag: `rm-doi-${row.id}-${attempt}`,
      params: { DOIurl: urls[locale], DOIurl_IT: urls.it, DOIurl_EN: urls.en, FIRSTNAME: row.first_name ?? '', LASTNAME: row.last_name ?? '' },
    });
    if (r.ok) sent = true;
    else if (r.retryable) {
      console.error('[newsletter] DOI template send ambiguous, no fallback', r.error);
      sent = false;
      ambiguous = true;
    } else if (/^http_(400|404)(_|$)/.test(r.error)) console.error('[newsletter] DOI template refused, HTML fallback', r.error);
    else {
      // 401/403 (key, permission, IP), template_not_allowed, anything else: the HTML would fail the same way or must not
      // replace the template — no fallback, the error is logged and the person can ask again
      console.error('[newsletter] DOI template error, no fallback', r.error);
      sent = false;
    }
  }
  if (sent === null) sent = (await sendTransactional(row.email, confirmationEmail(locale, urls[locale], CONFIRM_TTL_HOURS), 'newsletter-confirmation')).ok;

  await updateRow('newsletter_subscribers', row.id, {
    // ambiguous: maybe delivered — recorded as sent, so a new request within 10 minutes is 'pending_recent', not a duplicate
    confirmation_sent_at: sent || ambiguous ? new Date().toISOString() : row.confirmation_sent_at,
    confirmation_attempts: attempt,
  });
  return sent;
}

/** Subscribe request (dedicated form, or the separate box of a request form). */
export async function subscribe(input: { email: string; firstName: string | null; lastName: string | null; locale: Locale; baseUrl: string }): Promise<SubscribeState> {
  const email = input.email.trim().toLowerCase();
  const found = await selectRows<SubscriberRow>('newsletter_subscribers', `email=eq.${encodeURIComponent(email)}&select=*&limit=1`);
  if (!found.ok) {
    console.error('[newsletter] lookup failed', found.status, found.code ?? '');
    return 'error';
  }
  const consent = {
    newsletter_consent: true,
    newsletter_consent_at: new Date().toISOString(),
    newsletter_consent_version: NEWSLETTER_CONSENT_VERSION,
    privacy_notice_version: PRIVACY_VERSION,
  };
  let row = found.data[0];
  if (row?.subscription_status === 'SUBSCRIBED') return 'already';
  if (row?.subscription_status === 'BLOCKED') return 'already';
  if (row?.subscription_status === 'PENDING' && row.confirmation_sent_at && Date.now() - Date.parse(row.confirmation_sent_at) < RESEND_AFTER_MS) {
    return 'pending_recent';
  }
  if (row) {
    // explicit new request (pending again, or after an unsubscribe): new consent, new confirmation.
    // Atomic claim: the update only applies if the row is still as read (same status, same confirmation_sent_at) and
    // stamps confirmation_sent_at, so of two simultaneous requests only one sends; the other answers pending_recent.
    const previousSentAt = row.confirmation_sent_at;
    const unchanged = `&subscription_status=eq.${row.subscription_status}&confirmation_sent_at=${previousSentAt ? `eq.${encodeURIComponent(previousSentAt)}` : 'is.null'}`;
    const u = await updateRow<SubscriberRow>('newsletter_subscribers', row.id, {
      ...consent,
      first_name: input.firstName ?? row.first_name,
      last_name: input.lastName ?? row.last_name,
      locale: input.locale,
      subscription_status: 'PENDING',
      confirmation_sent_at: new Date().toISOString(),
    }, unchanged);
    if (!u.ok) return 'error';
    if (!u.data[0]) return 'pending_recent'; // a simultaneous request claimed it and is sending the confirmation
    const claimedAt = u.data[0].confirmation_sent_at;
    // a failed send restores the previous value (sendConfirmationEmail writes row.confirmation_sent_at back)
    const sent = await sendConfirmationEmail({ ...u.data[0], confirmation_sent_at: previousSentAt }, input.baseUrl);
    if (!sent) {
      // a send that stopped before Brevo (allowlist, configuration) wrote nothing: release the claim so the person is
      // not locked out for 10 minutes; an ambiguous send has already replaced the stamp and is left as it is
      await updateRow('newsletter_subscribers', row.id, { confirmation_sent_at: previousSentAt }, `&confirmation_sent_at=eq.${encodeURIComponent(String(claimedAt))}`);
    }
    return sent ? 'pending' : 'email_failed';
  } else {
    const test = isTestEnvironment();
    const ins = await insertRow<SubscriberRow>('newsletter_subscribers', {
      ...consent,
      email,
      first_name: input.firstName,
      last_name: input.lastName,
      locale: input.locale,
      newsletter_name: 'GOCCE',
      source: test ? 'RAINMAKERS WEBSITE (PREVIEW TEST)' : 'RAINMAKERS WEBSITE',
      subscription_status: 'PENDING',
      is_test: test,
    });
    if (!ins.ok && (ins.status === 409 || ins.code === '23505')) {
      // simultaneous first request for the same address (unique lower(email)): the other one stored it and sends the
      // confirmation — answer as a recent request, never a 500 and never a second row or email
      const again = await selectRows<SubscriberRow>('newsletter_subscribers', `email=eq.${encodeURIComponent(email)}&select=subscription_status&limit=1`);
      const status = again.ok ? again.data[0]?.subscription_status : undefined;
      return status === 'SUBSCRIBED' || status === 'BLOCKED' ? 'already' : 'pending_recent';
    }
    if (!ins.ok || !ins.data[0]) {
      console.error('[newsletter] insert failed', ins.ok ? 'empty' : `${ins.status} ${ins.code ?? ''}`);
      return 'error';
    }
    row = ins.data[0];
  }
  return (await sendConfirmationEmail(row, input.baseUrl)) ? 'pending' : 'email_failed';
}

export type ConfirmState = 'confirmed' | 'already_confirmed' | 'expired' | 'invalid' | 'error';

/** Double opt-in: PENDING → SUBSCRIBED; a new welcome cycle and the CRM syncs are queued (process.ts runs them). */
export async function confirm(token: unknown, baseUrl: string): Promise<{ state: ConfirmState; row?: SubscriberRow; unsubscribeUrl?: string | null }> {
  const v = verifyConfirmToken(token);
  if (v === 'expired') return { state: 'expired' };
  if (!v) return { state: 'invalid' };
  const row = await getRow<SubscriberRow>('newsletter_subscribers', v.id);
  if (!row) return { state: 'invalid' };
  const locale: Locale = row.locale === 'en' ? 'en' : 'it';
  const link = unsubscribeUrl(baseUrl, locale, row.id);
  if (row.subscription_status === 'SUBSCRIBED') return { state: 'already_confirmed', row, unsubscribeUrl: link };
  if (row.subscription_status !== 'PENDING') return { state: 'invalid' };
  const now = new Date().toISOString();
  const u = await updateRow<SubscriberRow>(
    'newsletter_subscribers',
    row.id,
    {
      subscription_status: 'SUBSCRIBED',
      double_opt_in_confirmed: true,
      double_opt_in_confirmed_at: now,
      unsubscribed_at: null,
      // a confirmed subscription cycle: sync both CRMs, one welcome email
      airtable_sync_status: 'PENDING',
      airtable_sync_attempts: 0,
      brevo_sync_status: 'PENDING',
      brevo_sync_attempts: 0,
      welcome_status: 'PENDING',
      welcome_attempts: 0,
      welcome_message_id: null,
      next_retry_at: null,
    },
    '&subscription_status=eq.PENDING',
  );
  if (!u.ok) return { state: 'error' };
  if (!u.data[0]) return { state: 'already_confirmed', row, unsubscribeUrl: link }; // confirmed meanwhile (double click)
  return { state: 'confirmed', row: u.data[0], unsubscribeUrl: link };
}

/** Signed unsubscribe link: SUBSCRIBED/PENDING → UNSUBSCRIBED, and the Brevo list removal is queued. */
export async function unsubscribe(subscriberId: string): Promise<{ action: 'unsubscribed' | 'already' | 'not_found' | 'error' }> {
  const row = await getRow<SubscriberRow>('newsletter_subscribers', subscriberId);
  if (!row) return { action: 'not_found' };
  if (row.subscription_status === 'UNSUBSCRIBED') return { action: 'already' };
  const u = await updateRow('newsletter_subscribers', row.id, {
    subscription_status: 'UNSUBSCRIBED',
    unsubscribed_at: new Date().toISOString(),
    brevo_sync_status: 'PENDING',
    brevo_sync_attempts: 0,
    // a confirmed subscriber is (or should be) in Airtable: its record is updated, or moved to UNSUBSCRIBED (switch)
    airtable_sync_status: row.airtable_record_id || (unsubMoveEnabled() && row.subscription_status === 'SUBSCRIBED') ? 'PENDING' : row.airtable_sync_status,
    airtable_sync_attempts: 0,
    next_retry_at: null,
  });
  return u.ok ? { action: 'unsubscribed' } : { action: 'error' };
}

/** Unsubscribe received from Brevo (webhook), by email address */
export async function unsubscribeEmail(email: string): Promise<{ action: 'unsubscribed' | 'already' | 'not_found' | 'error'; id?: string }> {
  const found = await selectRows<SubscriberRow>('newsletter_subscribers', `email=eq.${encodeURIComponent(email.trim().toLowerCase())}&select=id&limit=1`);
  if (!found.ok) return { action: 'error' };
  if (!found.data[0]) return { action: 'not_found' };
  const r = await unsubscribe(found.data[0].id);
  return { ...r, id: found.data[0].id };
}
