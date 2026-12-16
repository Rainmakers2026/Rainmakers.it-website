/**
 * Language-independent facts and configuration, each with its governance status.
 * Sources: see docs/01-content-audit.md. Run `npm run check:placeholders` before release.
 */
import { PH, fact } from './governance';
import type { ContentStatus } from './governance';
import { RAINFOREST_OFFICIAL_URL, RAINFOREST_PREVIEW_URL, resolveRainforest } from '../lib/rainforest-config';

export const site = {
  name: 'Rainmakers',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.rainmakers.it').replace(/\/$/, ''),
} as const;

/**
 * Permanent team Preview URL (user decision 2026-12-08, docs/preview-url.md): the short Vercel domain attached to the
 * branch preview/rainmakers. PREVIEW_LEGACY_URL stays because integrations use it (Preview NEXT_PUBLIC_SITE_URL → DOI and
 * unsubscribe links, Brevo webhook 2717970, Supabase scheduler SQL). Check both with `npm run -s preview:verify -- --all`.
 * Never a deployment URL with a hash.
 */
export const PREVIEW_URL = 'https://rainmakers-preview.vercel.app';
export const PREVIEW_LEGACY_URL = 'https://rainmakers-preview-rainmakers3.vercel.app';

/**
 * Francesco Inguscio's personal blog, shown under the name "Italian Rainmaker" (PRD §13).
 * URL updated on 2026-10-12: francescoinguscio.substack.com returns 404; italianrainmaker.substack.com
 * is "Il Substack di Italian Rainmaker" (same name as the founder's YouTube channel) — TO CONFIRM with the team.
 */
export const substack = {
  name: 'Italian Rainmaker',
  url: 'https://italianrainmaker.substack.com',
} as const;

/**
 * Founder section assets (PRD §6).
 * `photo`: path under /public of the official, team-approved photo (square).
 * Current file (2026-12-16): portrait with the white upturned umbrella on Rainmakers blue, supplied by the team
 * (assets-src/founder/francesco-inguscio-2026-umbrella.png, 1254×1254). The photo is shown in a circle, so the
 * "-circle" version (team request, 2026-12-16: the whole umbrella visible) is framed for it: square centred on
 * x 627 / y 500 of the original, 1340 px wide, the blue background extended by 170 px at the top and 43 px at the sides
 * (edge pixels repeated), then 1024×1024 WebP; nothing of the person or the umbrella is altered.
 * Previous files: francesco-inguscio-2026-umbrella.webp (uncropped square), francesco-inguscio-2026-blue.webp (2026-11-23).
 */
export const founderProfile = {
  photo: '/brand/francesco-inguscio-2026-umbrella-circle.webp' as string | null,
  linkedinUrl: 'https://www.linkedin.com/in/italianrainmaker',
  /** Channel "Italian Rainmaker" — author of the video below (YouTube oEmbed). */
  youtubeUrl: 'https://www.youtube.com/@InguscioFrancesco1981',
  /** "IF - Inguscio Francesco - 2014 - Nuovi Occhi (per Imprenditori e Paese) (ITA)" */
  videoId: 'v_fRsxaAzyU',
};

/** Company details shown in the footer bottom bar of every page (confirmed by the team on 2026-11-30). */
export const company = {
  name: 'RAINMAKERS S.R.L.',
  vat: '07342210965',
  rea: 'MI-1952143',
  // PEC: removed on 2026-11-30 (the address supplied was not the company PEC); add it here and in the footer once confirmed
} as const;

export const facts = {
  /** "Since 2011" — rainmakers.it (EN), "Who we are". */
  foundingYear: fact(2011, 'VERIFIED', 'rainmakers.it/en — “We are Rainmakers. Since 2011.”'),
  /** "Based in Milan" — rainmakers.it (EN), "How we work". */
  city: fact('Milano', 'VERIFIED', 'rainmakers.it/en — “Based in Milan”'),
  /** Head office: footer (Contacts) and schema.org PostalAddress. Updated by the team on 2026-12-14
   *  (previously Via Giosuè Carducci 8, 20123 Milano, confirmed 2026-11-17). */
  headquarters: fact(
    { street: 'Via Emilio Motta, 17', postalCode: '20144', city: 'Milano', province: 'MI', country: 'IT' },
    'VERIFIED',
    'Team, 2026-12-14',
  ),
  /** Legal entity and VAT appear on nuvolab.com (2021). Not shown until confirmed (PRD §48).
   *  2026-11-30: the company details of the footer are confirmed by the team (see `company` below); this entry (with
   *  the address and "a Socio Unico") stays unconfirmed. */
  legalEntity: fact(PH.provided, 'TO_VERIFY', 'nuvolab.com footer (2021)', 'Rainmakers s.r.l. a Socio Unico, Via Carducci 8, Milano — confirm before publishing'),
  /**
   * Operational contact address for every mailto on the site, including Italian Rainforest updates (PRD §12).
   * Replaces italianrainforest@rainmakers.it on this site; the Italian Rainforest site itself is out of scope.
   */
  contactEmail: fact('info@rainmakers.it', 'VERIFIED', 'PRD Rainmakers Website Optimization v2.0, §12'),
};

/**
 * Footer social icons. Only VERIFIED profiles go into schema.org sameAs; PLACEHOLDER ones are shown as icons
 * with a dummy link (listed by `npm run check:placeholders`) until the real URL is provided.
 */
export const socialProfiles: { name: string; url: string; icon: 'facebook' | 'instagram' | 'linkedin' | 'x'; status: ContentStatus }[] = [
  // Linked from the official rainmakers.it header/footer (checked 2026-10-13)
  { name: 'Facebook', url: 'https://www.facebook.com/rainmakerssrl/', icon: 'facebook', status: 'VERIFIED' },
  // Company page supplied by the team on 2026-10-26
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/rainmakerssrl/', icon: 'linkedin', status: 'VERIFIED' },
  // Not linked anywhere on rainmakers.it: replace PH.link with the profile URL and set status to 'VERIFIED'
  { name: 'Instagram', url: PH.link, icon: 'instagram', status: 'PLACEHOLDER' },
  // X icon added on 2026-11-10: replace PH.link with the profile URL and set status to 'VERIFIED'
  { name: 'X', url: PH.link, icon: 'x', status: 'PLACEHOLDER' },
];

/** Where founders leave a review (e.g. the Google Business Profile "write a review" link). */
export const reviewLink = fact(PH.link, 'PLACEHOLDER', undefined, 'Review platform link (e.g. Google Business Profile) to be provided');

/**
 * Italian Rainforest site: one setting for every link, the embedded map and the CSP (next.config.ts). Rules in
 * lib/rainforest-config.ts (B3, 2026-12-16): origin = NEXT_PUBLIC_RAINFOREST_URL, else the official domain in Production
 * and the Italian Rainforest Preview elsewhere; map embed OFF by default in Production until the authorised Italian
 * Rainforest go-live (NEXT_PUBLIC_RAINFOREST_EMBED=on), ON elsewhere. Values resolved at build time by next.config.ts
 * (RM_RAINFOREST_*); scripts and tests outside Next resolve them here with the same function.
 * Checklist: docs/italian-rainforest-map.md. The previous Leaflet app (pre-2026-12) is no longer referenced.
 */
export { RAINFOREST_PREVIEW_URL, RAINFOREST_OFFICIAL_URL };
const rainforestResolved = resolveRainforest({
  url: process.env.NEXT_PUBLIC_RAINFOREST_URL,
  embed: process.env.NEXT_PUBLIC_RAINFOREST_EMBED,
  vercelEnv: process.env.VERCEL_ENV,
});
const rainforestOrigin = process.env.RM_RAINFOREST_ORIGIN || rainforestResolved.origin;
const rainforestEmbed = process.env.RM_RAINFOREST_EMBED ? process.env.RM_RAINFOREST_EMBED === '1' : rainforestResolved.embed;

export const rainforest = {
  url: rainforestOrigin,
  /** Map embedded in the Italian Rainforest popup (off: the popup shows the project without the map section) */
  embedEnabled: rainforestEmbed,
  urlFor: (locale: 'it' | 'en') => `${rainforestOrigin}/${locale}`,
  /** Section of the Italian Rainforest home page ("map" or "database") */
  sectionUrl: (locale: 'it' | 'en', section: 'map' | 'database') => `${rainforestOrigin}/${locale}#${section}`,
  /** Embeddable map, in the page language (Italian Rainforest /[locale]/embed/map, frame-ancestors *) */
  embedUrl: (locale: 'it' | 'en') => `${rainforestOrigin}/${locale}/embed/map`,
  /**
   * Section background (PRD §9.3). Path under /public, or null for the brand gradient with glowing nodes.
   * The rainforest photo with the animated rain moved to "Cosa fa Rainmakers" (visuals.whatBackground) on 2026-10-19.
   */
  background: null as string | null,
  /**
   * Fallback figures, shown ONLY when RAINMAKERS OS cannot be read and no live read succeeded yet (lib/kpi/rainmakers-os.ts:
   * never zeros). Live figures come from the master on every refresh; these are the last verified read, dated.
   * Rules: lib/kpi/taxonomy.ts (= Italian Rainforest publication rules: STARTUP(S), TO VERIFY / ABROAD and inactive rows out,
   * duplicate names once). 2026-12-10: 1790 rows read; 1121 publishable (= the Italian Rainforest map), 1009
   * based in Italy, 26 abroad, 86 without REGION; 656 STARTUPS, 3 TO VERIFY, 10 INACTIVE left out
   * (`npm run -s kpi:audit`). Until 2026-12-09 the rules counted STARTUPS (plural) too: the site showed 1,776 / 1,627.
   */
  stats: {
    status: 'VERIFIED' as const,
    asOf: '2026-12-10',
    activeOrganisations: 1121,
    italy: 1009,
    international: 26,
    categories: [
      { key: "private-incubator", count: 170 },
      { key: "vc", count: 158 },
      { key: "events", count: 84 },
      { key: "training", count: 79 },
      { key: "associations", count: 78 },
      { key: "coworking", count: 66 },
      { key: "institution", count: 63 },
      { key: "science-parks", count: 52 },
      { key: "media", count: 49 },
      { key: "venture-builder", count: 44 },
      { key: "cvc", count: 39 },
      { key: "family-office", count: 36 },
      { key: "regional-finance", count: 35 },
      { key: "angels", count: 34 },
      { key: "crowdfunding", count: 34 },
      { key: "incubator", count: 30 },
      { key: "university", count: 20 },
      { key: "venture-clients", count: 17 },
      { key: "banks", count: 17 },
      { key: "founders", count: 9 },
      { key: "mentors", count: 7 },
    ],
  },
} as const;

/**
 * Photographic images requested in the Figma review (2026-10-15). Path under /public, or null to fall back to
 * the line illustrations. Files supplied by the team on 2026-10-15 (1280×720; the umbrella is cropped to 5:3 around
 * the subject), served unoptimized to avoid a second compression.
 */
export const visuals = {
  /** Hero background ("sfondo più naturale come per Rainforest"): rainy forest under storm clouds, landscape ≥ 1920 px wide. */
  heroBackground: '/brand/hero-rainforest.webp' as string | null,
  /** 2026-11-30 (team request): the hero shows the map of Italy with the rainmakers beside the copy instead of the
   *  rainforest photo (which stays in use for the link preview image). false → back to heroBackground. */
  heroMap: true as boolean,
  /**
   * "Perché Rainmakers" image: "Innovation is a state of mind" (chalk drawing on black, supplied 2026-10-19; original
   * in assets-src/). Since 2026-11-10 the same drawing traced to vectors, in the site colours and lightly animated, on
   * a transparent background (scripts/generate-mind-art.cjs); the plain image is /brand/innovation-state-of-mind.webp.
   * MindArt (components/visuals/MindArt.tsx) is used when this is null. Previous image: /brand/benefits-umbrella.webp.
   */
  benefitsImage: '/brand/innovation-state-of-mind.svg' as string | null,
  /**
   * Italian Rainforest ("Come") background: the rainforest WebP supplied on 2026-10-12, 1600×900. Back here on
   * 2026-10-26 from "Cosa fa Rainmakers". Null → brand gradient.
   */
  rainforestBackground: '/brand/italian-rainforest-bg.webp' as string | null,
};

/** Official white logo artwork and square mark supplied for the site. */
export const brand = {
  available: true,
  files: {
    white: '/brand/logo-standard-white.png',
    squareWhite: '/brand/logo-mark-white.png',
    squarePng: '/icon.png',
  },
} as const;

export type CommunityStatus = 'active' | 'full' | 'coming_soon' | 'archived';

/** Shape shared by Supabase rows and the fallback below. */
export interface Community {
  slug: string;
  name: { it: string; en: string };
  description: { it: string; en: string };
  target: string | null;
  category: string | null;
  whatsappUrl: string | null;
  status: CommunityStatus;
  capacity: number | null;
}

/**
 * Used only when Supabase is not configured or `communities` is empty (PRD §17: no invented data).
 * - Italian Rainforest community: public link published on the Rainforest site (VERIFIED link;
 *   TO_VERIFY that it is the one to promote here).
 * - Rainmakers communities: names and links still to be provided.
 */
export const communitiesFallback: Community[] = [
  {
    slug: 'italian-rainforest',
    name: { it: 'Community Italian Rainforest', en: 'Italian Rainforest Community' },
    description: {
      it: 'La community WhatsApp collegata alla mappa dell’ecosistema italiano dell’innovazione.',
      en: 'The WhatsApp community connected to the map of the Italian innovation ecosystem.',
    },
    target: null,
    category: 'ecosystem',
    whatsappUrl: 'https://chat.whatsapp.com/Fka8dKBYNkw8hbZtTo88U1',
    status: 'active',
    capacity: null,
  },
  {
    slug: 'rainmakers-community',
    name: { it: PH.content, en: PH.content },
    description: { it: PH.content, en: PH.content },
    target: null,
    category: null,
    whatsappUrl: null, // PH.whatsapp
    status: 'coming_soon',
    capacity: null,
  },
];
