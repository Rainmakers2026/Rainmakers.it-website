import type { LegalCopy } from '../types';
import { PENDING_LEGAL } from '../governance';
import { company, facts } from '../shared';

/*
 * Privacy policy and cookie policy — DRAFT (the draftNotice banner stays until legal counsel validates the text).
 * Every fact is verified; sources are in the comments. Full dossier and open questions:
 * docs/legal/DOSSIER_LEGALE_2026-12-17.md. PENDING_LEGAL items are PENDING LEGAL CONFIRMATION: never replace them
 * with unvalidated values. Keep in sync with content/it/legal.ts.
 */

const hq = facts.headquarters.value;

export const legal: LegalCopy = {
  privacy: {
    title: 'Privacy policy',
    draftNotice: 'DRAFT — To be validated by legal counsel/DPO before publication. Placeholder fields must be completed.',
    // Date of this revision of the text (2026-12-17). On validation: the validation date (dossier, item E).
    updated: 'Last updated: 17 December 2026',
    sections: [
      {
        title: '1. Data controller',
        body: [
          // Company name, VAT, REA: content/shared.ts `company` (confirmed by the team on 2026-11-30, already in the footer);
          // VAT also in the nuvolab.com footer (read 2026-12-17). Office: `facts.headquarters` (team, 2026-12-14).
          // Legal counsel to confirm that this office is the registered office (dossier, item A).
          `Controller: ${company.name}, ${hq.street}, ${hq.postalCode} ${hq.city} (${hq.province}), Italy — VAT ${company.vat}, REA ${company.rea}`,
          // Verified operational mailbox (`facts.contactEmail`). Dedicated address or DPO, if any: dossier, item B.
          `Privacy contact: ${facts.contactEmail.value}`,
        ],
      },
      {
        title: '2. Data we collect',
        body: [
          // Form fields: lib/crm/schema.ts (requests) and lib/validation.ts; PDF: lib/uploads.ts.
          'Data you enter in the site forms (contact requests, companies, startups, giveback, job applications): first name, last name, email, phone if you provide it, organisation and role, website or LinkedIn, information about your activity and your message; if you attach one, a PDF document (pitch deck or CV).',
          // Double opt-in: Brevo template 18 (lib/pipeline/newsletter.ts).
          'For the newsletter: email, selected language and consent, with the date, the version of the accepted wording and the subscription status. The subscription becomes active only after you confirm it with the link in the email we send you (double opt-in).',
          // The IP is not stored in the database (lib/rate-limit.ts: in-memory limit); Vercel logs and firewall process it.
          'Technical data: page language, campaign parameters (UTM) and IP address. The IP address is not stored in the site database: it is used to prevent abuse of the forms and is processed for a limited time in the technical logs of the hosting service (Vercel).',
          'Aggregated visit statistics via Vercel Web Analytics, which does not use cookies and does not identify individual visitors.',
        ],
      },
      {
        title: '3. Purposes and legal basis',
        body: [
          'Getting back to you and pointing you to people, networks and resources in the ecosystem: consent (Art. 6.1.a GDPR).',
          'Sending the monthly newsletter with articles, tech news and events: consent, which can be withdrawn at any time.',
          'Preventing spam and abuse of the form: legitimate interest (Art. 6.1.f GDPR).',
        ],
      },
      // PENDING LEGAL CONFIRMATION (dossier, item C / Q3): no retention period has been decided yet.
      { title: '4. Retention', body: [`Retention period: ${PENDING_LEGAL.en}`] },
      {
        title: '5. Recipients',
        body: [
          'Authorised Rainmakers staff and providers acting as processors:',
          // vercel.json: regions ["fra1"]; @vercel/analytics in app/[locale]/layout.tsx.
          'Vercel Inc. — website hosting, anti-abuse firewall and visit statistics (Vercel Web Analytics);',
          // lib/crm/db.ts, lib/pipeline/store.ts.
          'Supabase — database storing the data of the forms and of newsletter subscriptions;',
          // lib/pipeline/airtable.ts (staging base).
          'Airtable (Formagrid Inc.) — internal management of the requests and contacts received;',
          // lib/pipeline/brevo.ts, lib/notify/ (Brevo SMTP).
          'Brevo SAS — sending emails: subscription confirmation, newsletter, welcome emails and internal notifications;',
          // info@rainmakers.it mailbox (Google Workspace).
          'Google Workspace — the info@rainmakers.it mailbox, which receives requests and notifications.',
          // components/YouTubeFacade.tsx (Founder, FounderPortfolio): youtube-nocookie.com player only after the click; thumbnail via /_next/image.
          'Videos: YouTube videos are loaded from the youtube-nocookie.com domain only when you click to play them; from then on Google’s privacy policy applies.',
          // Technical check of 2026-12-17 (dossier §5): no cookies, no localStorage, no third-party requests.
          'Italian Rainforest map: the map is loaded from www.italianrainforest.org only when you open it; according to the technical check of 17/12/2026 it uses no cookies or tracking tools.',
          'Francesco Inguscio’s articles on Substack are published by an external service subject to its own privacy policy.',
          // Region: vercel.json (fra1). Locations: privacy policies of Vercel, Airtable and Brevo (read 2026-12-17).
          'Hosting region: the site’s server functions run on Vercel in the Frankfurt region (EU). Brevo is based in France; Vercel and Airtable are based in the United States.',
          // PENDING LEGAL CONFIRMATION (dossier, item D): Supabase project region, signed DPAs, DPF / SCCs.
          `Safeguards for any non-EU transfer: ${PENDING_LEGAL.en}`,
          'Data is never sold or shared with third parties for marketing purposes.',
        ],
      },
      {
        title: '6. Your rights',
        body: [
          'You can request access, rectification, erasure, restriction and portability of your data, object to processing based on legitimate interest and withdraw consent at any time by writing to the contact in section 1.',
          'You can unsubscribe from the newsletter at any time with the link included in every email.',
          'You can also lodge a complaint with the Italian Data Protection Authority (Garante per la protezione dei dati personali).',
        ],
      },
    ],
    back: 'Back to home',
  },
  cookies: {
    title: 'Cookie policy',
    draftNotice: 'DRAFT — To be validated by legal counsel/DPO before publication.',
    updated: 'Last updated: 17 December 2026',
    sections: [
      {
        title: '1. Cookies used by this site',
        body: [
          'This site does not use profiling or advertising cookies.',
          'Visit statistics are collected with Vercel Web Analytics in aggregated form, without cookies and without identifying individual visitors.',
          // lib/crm/client-source.ts (key "rm_utm", sessionStorage).
          'If you arrive from a campaign, its parameters (UTM) are kept in the browser’s session storage until you close the tab, to associate them with any request you send.',
          // components/annotations/ReviewLoader.tsx (cookie "rm_review", Max-Age 30 days, only with ?review=1).
          'The technical cookie “rm_review” is set only for Rainmakers staff who turn on the site’s internal review mode (lasts 30 days).',
        ],
      },
      {
        title: '2. External content and sites',
        body: [
          'YouTube videos are loaded from the youtube-nocookie.com domain only when you click to play them: before the click your browser does not contact any Google service (the preview image is served by this site).',
          'The Italian Rainforest map is loaded from www.italianrainforest.org only when you open it; according to the technical check of 17/12/2026 it uses no cookies or tracking tools.',
          'Links to Italian Rainforest and other sites lead to services with their own cookie and privacy policies.',
        ],
      },
      {
        title: '3. Changes',
        body: ['If we introduce tools that use non-technical cookies, we will update this page and ask for your consent before enabling them.'],
      },
    ],
    back: 'Back to home',
  },
};
