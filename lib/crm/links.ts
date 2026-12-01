import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Locale } from '@/content/types';

/**
 * Signed unsubscribe link for "Gocce di Innovazione": /{locale}/newsletter/unsubscribe?c=<contact id>&t=<signature>.
 * The signature is an HMAC-SHA256 of the contact id with NEWSLETTER_LINK_SECRET, so the link works for that person
 * only and nothing is stored. Without the secret (local development only) a fixed development key is used; in
 * production no link is produced and unsubscribing is refused until the secret is set.
 */
const DEV_SECRET = 'rainmakers-dev-only-newsletter-link-secret';

function secret(): string | null {
  const configured = process.env.NEWSLETTER_LINK_SECRET;
  if (configured && configured.length >= 32) return configured;
  return process.env.NODE_ENV === 'production' && process.env.LEADS_MOCK !== '1' ? null : DEV_SECRET;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const sign = (key: string, contactId: string) => createHmac('sha256', key).update(`unsubscribe:${contactId}`).digest('base64url');

export function unsubscribeUrl(baseUrl: string, locale: Locale, contactId: string): string | null {
  const key = secret();
  if (!key || !UUID.test(contactId)) return null;
  return `${baseUrl}/${locale}/newsletter/unsubscribe?c=${contactId}&t=${sign(key, contactId)}`;
}

/**
 * Double opt-in token (2026-12-01, CRM architecture on newsletter_subscribers): "<subscriber id>.<expiry, base36 ms>.<HMAC>".
 * Signed, not stored: confirming needs nothing but the secret. Expired or altered tokens are refused.
 */
const confirmSig = (key: string, id: string, exp: string) => createHmac('sha256', key).update(`confirm:${id}:${exp}`).digest('base64url');
export const CONFIRM_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[0-9a-z]{6,12}\.[A-Za-z0-9_-]{43}$/;

export function confirmToken(subscriberId: string, ttlHours: number): string | null {
  const key = secret();
  if (!key || !UUID.test(subscriberId)) return null;
  const exp = (Date.now() + ttlHours * 3_600_000).toString(36);
  return `${subscriberId}.${exp}.${confirmSig(key, subscriberId, exp)}`;
}

/** The subscriber id of a valid, unexpired token; 'expired' or null otherwise */
export function verifyConfirmToken(token: unknown): { id: string } | 'expired' | null {
  const key = secret();
  if (!key || typeof token !== 'string' || !CONFIRM_TOKEN.test(token)) return null;
  const [id, exp, sig] = token.split('.');
  const expected = Buffer.from(confirmSig(key, id, exp));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return parseInt(exp, 36) < Date.now() ? 'expired' : { id };
}

export function verifyUnsubscribe(contactId: unknown, signature: unknown): contactId is string {
  const key = secret();
  if (!key || typeof contactId !== 'string' || typeof signature !== 'string' || !UUID.test(contactId)) return false;
  const expected = Buffer.from(sign(key, contactId));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
