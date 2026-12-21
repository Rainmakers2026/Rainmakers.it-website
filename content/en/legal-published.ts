/**
 * FROZEN copy of the legal pages served in Production since c625cf8 (2026-12-17). Used when NEXT_PUBLIC_LEGAL_DRAFT is off
 * (default in Production, lib/feature-switches.ts) so the draft in ./legal.ts (Preview) never blocks other releases.
 * Once the legal referent validates ./legal.ts, turn the switch on in Production and delete this file.
 * 2026-12-21 (branch legal/factual-fixes, NOT published until the owner approves): only the purely factual corrections of
 * docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md C01, C02, C05, C07, C11, C12, C13, with the exact sentences of the
 * Preview draft. BOZZA banner kept; retention (C03) and non-EU safeguards (C04) stay placeholders for the legal referent.
 */
import type { LegalCopy } from '../types';
import { PH } from '../governance';
import { company, facts } from '../shared';

const hq = facts.headquarters.value;

export const legal: LegalCopy = {
  privacy: {
    title: 'Privacy policy',
    draftNotice: 'DRAFT — To be validated by legal counsel/DPO before publication. Placeholder fields must be completed.',
    updated: 'Last updated: 21 December 2026',
    sections: [
      {
        title: '1. Data controller',
        body: [
          `Controller: ${company.name}, ${hq.street}, ${hq.postalCode} ${hq.city} (${hq.province}), Italy — VAT ${company.vat}, REA ${company.rea}`,
          `Privacy contact: ${facts.contactEmail.value}`,
        ],
      },
      {
        title: '2. Data we collect',
        body: [
          'Data you enter in the “Connect with Rainmakers” form: first name, last name, email, company, role, profile and, if you provide them, website or LinkedIn and what you are looking for.',
          'For the newsletter: email, selected language and consent, with the subscription date and status.',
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
      { title: '4. Retention', body: [`Retention period: ${PH.provided}`] },
      {
        title: '5. Recipients',
        body: [
          'Authorised Rainmakers staff and providers acting as processors: Supabase (database) and Vercel (hosting).',
          'Videos: YouTube videos are loaded from the youtube-nocookie.com domain only when you click to play them; from then on Google’s privacy policy applies.',
          'Francesco Inguscio’s articles on Substack are published by an external service subject to its own privacy policy.',
          `Hosting region and safeguards for any non-EU transfer: ${PH.provided}`,
          'Data is never sold or shared with third parties for marketing purposes.',
        ],
      },
      {
        title: '6. Your rights',
        body: [
          'You can request access, rectification, erasure, restriction and portability of your data and withdraw consent at any time by writing to the contact in section 1.',
          'You can also lodge a complaint with the Italian Data Protection Authority (Garante per la protezione dei dati personali).',
        ],
      },
    ],
    back: 'Back to home',
  },
  cookies: {
    title: 'Cookie policy',
    draftNotice: 'DRAFT — To be validated by legal counsel/DPO before publication.',
    updated: 'Last updated: 21 December 2026',
    sections: [
      {
        title: '1. Cookies used by this site',
        body: [
          'This site does not use profiling or advertising cookies.',
          'Visit statistics are collected with Vercel Web Analytics in aggregated form, without cookies and without identifying individual visitors.',
          'If you arrive from a campaign, its parameters (UTM) are kept in the browser’s session storage until you close the tab, to associate them with any request you send.',
          'The technical cookie “rm_review” is set only for Rainmakers staff who turn on the site’s internal review mode (lasts 30 days).',
        ],
      },
      {
        title: '2. External sites',
        body: [
          'YouTube videos are loaded from the youtube-nocookie.com domain only when you click to play them: before the click your browser does not contact any Google service (the preview image is served by this site).',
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
