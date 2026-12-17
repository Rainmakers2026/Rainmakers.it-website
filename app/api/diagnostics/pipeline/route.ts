import { json } from '@/lib/api/guard';
import { emailDryRun } from '@/lib/brevo/client';
import { smtpConfig, smtpDryRun } from '@/lib/notify/smtp';
import { airtableEnabled, brevoEnabled, doiTemplate, isTestEnvironment, rmAttributesEnabled, testRecipients, welcomeEnabled } from '@/lib/pipeline/config';
import { legacyFormsEnabled, reviewsFormEnabled } from '@/lib/feature-switches';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Preview-only read-only diagnostics of the email / CRM switches (docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md §1).
 * Vercel "sensitive" variables cannot be read back by anyone, so the effective values are checked here at runtime.
 * Booleans, counts and e-mail DOMAINS only: never an address, key, token or secret. 404 in Production.
 */
export function GET() {
  if (!isTestEnvironment()) return json({ ok: false, error: 'not_found' }, 404);
  const recipients = [...testRecipients()];
  const internal = process.env.INTERNAL_NOTIFICATION_EMAIL || 'info@rainmakers.it';
  return json(
    {
      ok: true,
      environment: process.env.VERCEL_ENV ?? 'development',
      simulation: { crmEmailDryRun: emailDryRun(), internalNotificationDryRun: smtpDryRun() },
      emailsLimitedToAllowlist: true, // isTestEnvironment(): confirmation / welcome emails only to CRM_TEST_RECIPIENTS
      testRecipients: { count: recipients.length, domains: [...new Set(recipients.map((r) => r.split('@')[1] ?? '?'))].sort() },
      internalNotificationDomain: internal.split('@')[1] ?? '?',
      smtpConfigured: !!smtpConfig(),
      sync: { airtable: airtableEnabled(), brevo: brevoEnabled(), welcome: welcomeEnabled(), rmAttributes: rmAttributesEnabled() },
      doiTemplate: doiTemplate().state,
      switches: { reviewsForm: reviewsFormEnabled(), legacyForms: legacyFormsEnabled(), rainforestEmbed: process.env.RM_RAINFOREST_EMBED === '1' },
    },
    200,
    { 'X-Robots-Tag': 'noindex' },
  );
}
