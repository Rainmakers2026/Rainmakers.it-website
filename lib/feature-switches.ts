/**
 * Site switches set by configuration (Vercel → Environment Variables, read at build time by next.config.ts and inlined
 * as RM_* values, identical on server and client; a change needs a redeploy).
 *
 * NEXT_PUBLIC_REVIEWS_FORM  `on` | `off` — the "Lascia una recensione" button, its popover form and POST /api/review.
 *   Default OFF in every environment (2026-12-16): the review form stores into `reviews` (migration 0007), which does not
 *   exist on the Supabase project yet (docs/crm/SUPABASE_REALIGN_HANDOVER_2026-12-16.md §7), so it could only fail.
 *   Turn it on once the table exists and an end-to-end test passed. The testimonials carousel is not affected.
 */
export const ON_VALUES = ['on', 'true', '1', 'yes'];
export const OFF_VALUES = ['off', 'false', '0', 'no'];

/** on/off flag with a default; unknown values keep the default */
export function resolveOnOff(raw: string | undefined, fallback: boolean): boolean {
  const v = (raw ?? '').trim().toLowerCase();
  if (ON_VALUES.includes(v)) return true;
  if (OFF_VALUES.includes(v)) return false;
  return fallback;
}

export const resolveReviewsForm = (raw: string | undefined) => resolveOnOff(raw, false);

/** Build-time value (next.config.ts env) or, outside Next (scripts, tests), the same resolution from the variable */
export const reviewsFormEnabled = () =>
  process.env.RM_REVIEWS_FORM ? process.env.RM_REVIEWS_FORM === '1' : resolveReviewsForm(process.env.NEXT_PUBLIC_REVIEWS_FORM);

/**
 * LEGACY_FORMS_ENABLED (server only, read at request time) `on` | `off` — POST /api/lead ("Connettiti con Rainmakers")
 * and POST /api/community (WhatsApp community request). Default OFF (2026-12-16): no page uses them any more (the four
 * request forms go through /api/join) and their SQL functions write to tables that do not exist on the Supabase project
 * (contact_requests, community_requests), so a direct call could only end in a 500. Off → 404 {"error":"form_disabled"}.
 */
export const legacyFormsEnabled = () => resolveOnOff(process.env.LEGACY_FORMS_ENABLED, false);

/**
 * NEXT_PUBLIC_FORMS `on` | `off` (build time, RM_FORMS) — the 4 request forms ("Come vuoi iniziare?") and the Gocce
 * signup. Default OFF in Production, ON elsewhere (2026-12-17, urgent go-live): the Supabase realign (B2) is not applied
 * yet, so a submission could not be stored. Off → the cards and the newsletter box become e-mail links to
 * FORMS_FALLBACK_EMAIL (no request is lost) and POST /api/join, /api/newsletter(/confirm|/unsubscribe) → 503
 * {"error":"forms_unavailable"}. Turn on in Production after B2 + the E2E test: NEXT_PUBLIC_FORMS=on + redeploy.
 */
export const FORMS_FALLBACK_EMAIL = 'info@rainmakers.it';
export const resolveForms = (raw: string | undefined, vercelEnv: string | undefined) => resolveOnOff(raw, vercelEnv !== 'production');
export const formsEnabled = () =>
  process.env.RM_FORMS ? process.env.RM_FORMS === '1' : resolveForms(process.env.NEXT_PUBLIC_FORMS, process.env.VERCEL_ENV);
export const formsMailto = (subject: string) => `mailto:${FORMS_FALLBACK_EMAIL}?subject=${encodeURIComponent(subject)}`;
