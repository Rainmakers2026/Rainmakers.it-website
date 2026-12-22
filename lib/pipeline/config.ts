import 'server-only';
import type { FormKey } from '@/lib/crm/forms';

/**
 * CRM architecture of 2026-12-01 ("RAINMAKERS CRM INTEGRATIONS AND AUTOMATIONS OVERVIEW"):
 *   website → Supabase (one table per form, newsletter_subscribers) → Airtable staging base (one table each)
 *                                                                    → Brevo (one list each) → welcome email
 * Supabase is the record of truth; Airtable and Brevo are two INDEPENDENT steps (one failing never blocks the other).
 * Ids below are not secrets (docs/crm/RAINMAKERS_CRM_INTEGRATIONS_AND_AUTOMATIONS.md).
 */

export type RequestTable = 'corporate_innovation_requests' | 'startup_acceleration_requests' | 'giveback_requests' | 'job_applications';
export type PipelineTable = RequestTable | 'newsletter_subscribers';

/** Site form → Supabase table ("Investi con noi" is an Advisory request: corporate table, FORM tells them apart) */
export const FORM_TABLE: Record<FormKey, RequestTable> = {
  company: 'corporate_innovation_requests',
  invest: 'corporate_innovation_requests',
  startup: 'startup_acceleration_requests',
  giveback: 'giveback_requests',
  job: 'job_applications',
};

/** Airtable base "Rainmakers_OS_STAGING_nuovi_contatti da Supabase" and the ONLY tables the sync may write to */
export const AIRTABLE_BASE = process.env.AIRTABLE_SYNC_BASE_ID || 'appvqTL4nbC6uzOQ6';
export const AIRTABLE_TABLE: Record<PipelineTable, string> = {
  corporate_innovation_requests: 'tblEqAtJKrziauUJd', // INNOVATE YOUR COMPANY
  startup_acceleration_requests: 'tbl5nT4GMYFWI9zVK', // ACCELERATE YOUR STARTUP
  giveback_requests: 'tblUCvnHUpEafb4sO', // JOIN THE GIVEBACK
  job_applications: 'tblpvKSsOcEYRclYn', // WORK WITH US
  newsletter_subscribers: 'tblCMip5XHCfEcv03', // NEWSLETTER SUBSCRIBED USERS
};
/** History tables of the staging base (Charlotte, 2026-12-22): written only by the code paths below, never the master.
 *  NEWSLETTER RM UNSUBSCRIBED USERS ← Gocce unsubscribes ("move" from NEWSLETTER RM SUBSCRIBED USERS, lib/pipeline/airtable.ts);
 *  RM - USERS OUT ← requests rejected (MASTER ACTION = REJECT) or erased on request (DELETE), lib/pipeline/master.ts. */
export const AIRTABLE_NEWSLETTER_UNSUB_TABLE = 'tblUKilcUieNgTvtd';
export const AIRTABLE_USERS_OUT_TABLE = 'tblauVDOKjisCAmKb';
/** Never written by the sync: the master RAINMAKERS OS (filled only through the manual approval in Airtable) */
export const AIRTABLE_FORBIDDEN = new Set(['tblrIdWOLLeGADUuP']);

/** Brevo lists (folder "4 form sito Rainmakers" / "NL Rainmakers") and welcome templates — never Italian Rainforest's */
export const BREVO_LIST: Record<PipelineTable, number> = {
  corporate_innovation_requests: 9, // LIST WELCOME EMAIL - INNOVATE YOUR COMPANY
  startup_acceleration_requests: 10, // LIST WELCOME EMAIL - ACCELERATE YOUR STARTUP
  giveback_requests: 11, // LIST WELCOME EMAIL - JOIN THE GIVEBACK
  job_applications: 12, // LIST WELCOME EMAIL - WORK WITH US
  newsletter_subscribers: Number(process.env.BREVO_GDI_LIST_ID) || 6, // Lista nuovi iscritti a Gocce di Innovazione
};
export const BREVO_TEMPLATE: Record<PipelineTable, number> = {
  corporate_innovation_requests: 6, // WELCOME EMAIL - INNOVATE YOUR COMPANY
  startup_acceleration_requests: 7, // WELCOME EMAIL - ACCELERATE YOUR STARTUP
  giveback_requests: 8, // WELCOME EMAIL - JOIN THE GIVEBACK
  job_applications: 9, // WELCOME EMAIL - WORK WITH US
  newsletter_subscribers: 5, // WELCOME EMAIL - GOCCE DI INNOVAZIONE
};
/** Double opt-in of Gocce di Innovazione: transactional template 18 "DOUBLE OPT-IN - GOCCE DI INNOVAZIONE" (bilingual,
 *  buttons {{ params.DOIurl_IT }} / {{ params.DOIurl_EN }}; not Brevo's native list DOI). Used only when
 *  BREVO_DOI_TEMPLATE_ID=18; otherwise the confirmation is the HTML built in lib/brevo/templates.ts. */
export const BREVO_DOI_TEMPLATE = 18;
/** The only Brevo templates Rainmakers may send: welcome 5–9 and the double opt-in 18 */
export const BREVO_ALLOWED_TEMPLATES = new Set([...Object.values(BREVO_TEMPLATE), BREVO_DOI_TEMPLATE]);
/** Italian Rainforest resources: the code refuses to touch them */
export const BREVO_FORBIDDEN_LISTS = new Set([7, 14]);
export const BREVO_FORBIDDEN_TEMPLATES = new Set([2, 10, 11]);

/** BREVO_DOI_TEMPLATE_ID: unset → HTML confirmation; 18 → template 18; anything else → refused (logged), HTML. */
export function doiTemplate(): { state: 'off' } | { state: 'on'; id: number } | { state: 'invalid' } {
  const v = (process.env.BREVO_DOI_TEMPLATE_ID ?? '').trim();
  if (!v) return { state: 'off' };
  return Number(v) === BREVO_DOI_TEMPLATE ? { state: 'on', id: BREVO_DOI_TEMPLATE } : { state: 'invalid' };
}

/** Subject used when a template has none ("." placeholder in Brevo) */
/** Bilingual subjects (IT | EN), approved by Charlotte on 2026-12-21 (T4 of docs/marketing/BREVO_TEMPLATE_REVIEW_CHARLOTTE.md)
 *  and set on Brevo templates 5–9 the same day; the bodies are bilingual too (Italian, then English). */
export const WELCOME_SUBJECT: Record<PipelineTable, string> = {
  corporate_innovation_requests: 'Benvenuto in Rainmakers | Welcome to Rainmakers',
  startup_acceleration_requests: 'Benvenuto in Rainmakers | Welcome to Rainmakers',
  giveback_requests: 'Benvenuto in Rainmakers | Welcome to Rainmakers',
  job_applications: 'Grazie per la tua candidatura | Thank you for your application',
  newsletter_subscribers: 'Benvenuto su Gocce di Innovazione | Welcome to Gocce di Innovazione',
};

// ── switches (each step can be turned off on its own) ──
const on = (v: string | undefined, dflt: boolean) => (v === undefined || v === '' ? dflt : v === '1' || v === 'true');
export const airtableEnabled = () => on(process.env.CRM_SYNC_AIRTABLE_ENABLED, false) && !!airtableToken();
export const brevoEnabled = () => on(process.env.CRM_SYNC_BREVO_ENABLED, false) && !!process.env.BREVO_API_KEY;
export const welcomeEnabled = () => on(process.env.CRM_WELCOME_ENABLED, false) && brevoEnabled();
/**
 * Brevo contact attributes are account-wide and shared with Italian Rainforest (SUPABASE_ID, SOURCE_FORM, … already
 * exist there): the sync writes FIRSTNAME / LASTNAME only, plus Rainmakers' own RM_* attributes once they have been
 * created in Brevo (RM_ORGANIZATION, RM_LANGUAGE, RM_SOURCE, RM_FORM, RM_SUPABASE_ID, RM_NEWSLETTER_CONSENT).
 */
export const rmAttributesEnabled = () => on(process.env.BREVO_RM_ATTRIBUTES, false);
/** Gocce unsubscribe → record moved from SUBSCRIBED to UNSUBSCRIBED in Airtable (default off; on in Preview) */
export const unsubMoveEnabled = () => on(process.env.CRM_NEWSLETTER_UNSUB_MOVE_ENABLED, false) && airtableEnabled();
/** REJECT / DELETE review actions → RM - USERS OUT (default off; on in Preview) */
export const usersOutEnabled = () => on(process.env.CRM_USERS_OUT_ENABLED, false) && !!airtableToken();
/** Write token for the staging base (never the read-only KPI token) */
export const airtableToken = () => process.env.AIRTABLE_SYNC_PAT || '';

/** Preview / development: submissions are test records, emails only to the allowlist */
export const isTestEnvironment = () => process.env.VERCEL_ENV !== 'production';
export function testRecipients(): Set<string> {
  return new Set(
    (process.env.CRM_TEST_RECIPIENTS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}
/** May an email (welcome, confirmation) go to this address from this environment? */
export function mayEmail(address: string): boolean {
  if (!isTestEnvironment()) return true;
  return testRecipients().has(address.trim().toLowerCase());
}

export const MAX_ATTEMPTS = 6;
/** Backoff of the retry job: 5 min, 10, 20, 40, 80, 160 */
export const nextRetry = (attempts: number) => new Date(Date.now() + 5 * 60_000 * 2 ** Math.max(0, attempts - 1)).toISOString();
