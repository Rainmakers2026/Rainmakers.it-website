import type { Metadata } from 'next';
import type { Dictionary, Locale } from '@/content/types';
import { brand, facts, founderProfile, rainforest, site, socialProfiles } from '@/content/shared';
import { ogLocale, otherLocale } from './i18n';

/**
 * Only the Production deployment may be indexed. Preview (the permanent preview URL included), development and local
 * builds are noindex: meta robots here, Disallow in robots.txt and the X-Robots-Tag header in next.config.ts.
 */
export const isIndexable = process.env.VERCEL_ENV === 'production';

export const localeUrl = (locale: Locale, path = '') => `${site.url}/${locale}${path}`;

/**
 * Link-preview cover per locale (1200×630 JPEG, claim of the hero motto; method in assets-src/og/opengraph-image.tsx).
 * Absolute URL on site.url (https://www.rainmakers.it in Production). Bump the -vN suffix when the image changes:
 * social networks cache previews by URL.
 */
export const shareImage = (locale: Locale) => ({
  // v3 (2026-12-22, Charlotte): the home hero of each language ("Salvare la nostra Nazione…" / "Saving our country…")
  url: `${site.url}/og/rainmakers-share-${locale}-v3.jpg`,
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: locale === 'it'
    ? 'Rainmakers — Salvare la nostra Nazione in una sola generazione, con impatto, imprenditoria e innovazione'
    : 'Rainmakers — Saving our country in a single generation, through impact, entrepreneurship and innovation',
});

/**
 * Page metadata with a self-referencing canonical and it/en/x-default alternates for `path`.
 * Every page under [locale] must call this (Next.js merges metadata shallowly: a page that only sets
 * title/description would inherit the homepage canonical). A string `title`/`description` in
 * `overrides` is also used for Open Graph and Twitter.
 */
export function buildMetadata(dict: Dictionary, path = '', overrides: Partial<Metadata> = {}): Metadata {
  const locale = dict.locale;
  const url = localeUrl(locale, path);
  const pageTitle = typeof overrides.title === 'string' ? overrides.title : null;
  const pageDescription = typeof overrides.description === 'string' ? overrides.description : null;
  const ogTitle = pageTitle ?? dict.meta.ogTitle;
  const ogDescription = pageDescription ?? dict.meta.ogDescription;
  return {
    metadataBase: new URL(site.url),
    title: dict.meta.title,
    description: dict.meta.description,
    keywords: dict.meta.keywords,
    applicationName: site.name,
    alternates: {
      canonical: url,
      languages: { it: localeUrl('it', path), en: localeUrl('en', path), 'x-default': localeUrl('it', path) },
    },
    openGraph: {
      type: 'website',
      siteName: site.name,
      url,
      title: ogTitle,
      description: ogDescription,
      locale: ogLocale(locale),
      alternateLocale: [ogLocale(otherLocale(locale))],
      images: [shareImage(locale)],
    },
    twitter: { card: 'summary_large_image', title: ogTitle, description: ogDescription, images: [shareImage(locale)] },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false, email: false, address: false },
    ...overrides,
    // outside Production nothing is indexable, whatever the page asks
    ...(isIndexable ? {} : { robots: { index: false, follow: false } }),
  };
}

/**
 * schema.org graph (PRD §17.5) built ONLY from verified facts, consistent with the visible page:
 * the head office address (verified 2026-11-17), no company name, VAT or unconfirmed profiles. The contact email is the operational address from PRD §12.
 * No VideoObject: Google requires the upload date, which is not publicly verifiable here.
 */
export function buildJsonLd(dict: Dictionary) {
  const locale = dict.locale;
  const lang = locale === 'it' ? 'it-IT' : 'en';
  const orgId = `${site.url}/#organization`;
  const founderId = `${site.url}/#founder`;
  const websiteId = `${site.url}/#website`;
  const rainforestId = `${rainforest.url}/#dataset`;
  const pageUrl = localeUrl(locale);

  const organization: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': orgId,
    name: site.name,
    alternateName: ['Rainmakers Italia', 'Rainmakers Italy', 'Nuvolab'],
    url: site.url,
    description: dict.benefits.definition,
    founder: { '@id': founderId },
    email: facts.contactEmail.value,
    contactPoint: { '@type': 'ContactPoint', email: facts.contactEmail.value, contactType: 'customer support', availableLanguage: ['Italian', 'English'] },
    memberOf: { '@type': 'Organization', name: 'InnovUp' },
    foundingDate: String(facts.foundingYear.value),
    foundingLocation: { '@type': 'Place', name: 'Milano, Italia' },
    // head office, shown in the footer (verified 2026-11-17)
    address: {
      '@type': 'PostalAddress',
      streetAddress: facts.headquarters.value.street,
      postalCode: facts.headquarters.value.postalCode,
      addressLocality: facts.headquarters.value.city,
      addressRegion: facts.headquarters.value.province,
      addressCountry: facts.headquarters.value.country,
    },
    areaServed: { '@type': 'Country', name: 'Italy' },
    audience: { '@type': 'Audience', audienceType: 'Entrepreneurs, founders, startups, scaleups, investors, corporates, innovation professionals' },
    knowsAbout: ['Innovation advisory', 'Open innovation', 'Open venture building', 'Startup acceleration', 'Italian innovation ecosystem', 'Entrepreneurship', 'Startups', 'Scaleups', 'Entrepreneurial network', 'Ecosystem intelligence', 'Meaningful innovation'],
    owns: { '@id': rainforestId },
  };
  if (brand.available) organization.logo = { '@type': 'ImageObject', url: `${site.url}${brand.files.squarePng}` };
  const verifiedProfiles = socialProfiles.filter((p) => p.status === 'VERIFIED');
  if (verifiedProfiles.length) organization.sameAs = verifiedProfiles.map((p) => p.url);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      organization,
      // Founder section (visible on the page). sameAs: verified profiles only — the Substack is still to be confirmed.
      {
        '@type': 'Person',
        '@id': founderId,
        name: dict.founder.name,
        jobTitle: dict.founder.role,
        worksFor: { '@id': orgId },
        sameAs: [founderProfile.linkedinUrl, founderProfile.youtubeUrl],
      },
      {
        '@type': 'Dataset',
        '@id': rainforestId,
        name: 'Italian Rainforest',
        url: rainforest.urlFor(locale),
        description: dict.rainforest.text,
        creator: { '@id': orgId },
        isAccessibleForFree: true,
        license: 'Copyleft, non-commercial use',
        spatialCoverage: { '@type': 'Place', name: 'Italy' },
        keywords: ['Italian innovation ecosystem map', 'Italian startup ecosystem', 'venture capital Italy', 'incubators and accelerators Italy'],
      },
      { '@type': 'WebSite', '@id': websiteId, url: site.url, name: site.name, inLanguage: ['it-IT', 'en'], publisher: { '@id': orgId } },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: dict.meta.title,
        description: dict.meta.description,
        inLanguage: lang,
        isPartOf: { '@id': websiteId },
        about: { '@id': orgId },
        mentions: { '@id': rainforestId },
      },
      // No FAQPage: the FAQ section is no longer on the page (Figma review 2026-10-15) and structured data must match visible content
    ],
  };
}

/**
 * schema.org NewsArticle for a NEWS article or a WordPress archive post (SEO audit 2026-12-23): headline, dates,
 * author and publisher linked to the home-page Organization (@id), image = the site's share image.
 */
export function articleJsonLd(a: {
  locale: Locale;
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  author?: string;
}) {
  const orgId = `${site.url}/#organization`;
  const isPerson = !!a.author && !/^redazione|rainmakers/i.test(a.author);
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': localeUrl(a.locale, a.path) },
    url: localeUrl(a.locale, a.path),
    headline: a.headline.length > 110 ? `${a.headline.slice(0, 109)}…` : a.headline,
    description: a.description,
    inLanguage: a.locale === 'it' ? 'it-IT' : 'en',
    datePublished: a.datePublished,
    dateModified: a.dateModified ?? a.datePublished,
    image: [shareImage(a.locale).url],
    author: isPerson ? { '@type': 'Person', name: a.author } : { '@type': 'Organization', '@id': orgId, name: site.name, url: site.url },
    publisher: { '@type': 'Organization', '@id': orgId, name: site.name, url: site.url, logo: { '@type': 'ImageObject', url: `${site.url}/icon.png` } },
  };
}
