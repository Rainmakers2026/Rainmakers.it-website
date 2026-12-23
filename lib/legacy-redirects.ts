/**
 * 301 redirects from the old WordPress site (Apache, before the Vercel go-live of 2026-12-17) to the new pages.
 * Source list: the old Yoast sitemaps (post / page / category, 39 URLs) read from the Apache host on 2026-12-17, plus
 * the WordPress feeds and paginations. The new site has no article archive yet, so the old posts (Italian) land on the
 * News page; give a post its own destination here if it is republished under /it/news/<slug>.
 * Used by next.config.ts → redirects(). Status 301 on purpose (Next's `permanent: true` would answer 308).
 * WordPress archive (NEXT_PUBLIC_WP_ARCHIVE, Preview only until approval): see archiveRedirects() below.
 */
import { WP_ARCHIVE_REDIRECTS } from '../content/archive/wp-redirects';
import articles from '../content/news/articles.json';

/** Published NEWS articles exist in English too (/en/news/<slug>): the old-site rule must not swallow them */
const NEWS_SLUGS = (articles as { slug: string; status: string }[])
  .filter((a) => a.status === 'published' && /^[a-z0-9-]+$/.test(a.slug))
  .map((a) => a.slug);
const enNewsSource = NEWS_SLUGS.length ? `/en/news/:path((?!(?:${NEWS_SLUGS.join('|')})$).+)` : '/en/news/:path+';

export interface LegacyRedirect {
  source: string;
  destination: string;
  statusCode: 301;
}

const r = (source: string, destination: string): LegacyRedirect => ({ source, destination, statusCode: 301 });

export const LEGACY_REDIRECTS: LegacyRedirect[] = [
  // dated posts /YYYY/MM/DD/<slug>/ (33 in the old sitemap, 2016–2021) and date archives
  r('/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug*', '/it/news'),
  r('/:year(\\d{4})/:month(\\d{2})', '/it/news'),
  r('/:year(\\d{4})', '/it/news'),
  // pages
  r('/news', '/it/news'),
  r('/news/:path+', '/it/news'),
  r(enNewsSource, '/en/news'), // old English posts → News; current articles (content/news) excluded
  r('/privacy-policy', '/it/privacy'),
  r('/en/privacy-policy', '/en/privacy'),
  r('/cookie-policy', '/it/cookie'),
  r('/en/cookie-policy', '/en/cookie'),
  // taxonomy, authors, feeds, paginations, search
  r('/category/:path*', '/it/news'),
  r('/tag/:path*', '/it/news'),
  // English WordPress taxonomy pages (/en/category/uncategorized/ was a 404 in the 2026-12-23 SEO audit)
  r('/en/category/:path*', '/en/news'),
  r('/en/tag/:path*', '/en/news'),
  r('/author/:path*', '/it'),
  r('/feed', '/it/news'),
  r('/comments/feed', '/it/news'),
  r('/page/:n(\\d+)', '/it'),
  r('/en/page/:n(\\d+)', '/en'),
  // old sitemaps (search engines re-read them): point to the new sitemap
  r('/sitemap_index.xml', '/sitemap.xml'),
  r('/post-sitemap.xml', '/sitemap.xml'),
  r('/page-sitemap.xml', '/sitemap.xml'),
  r('/category-sitemap.xml', '/sitemap.xml'),
  r('/wp-sitemap.xml', '/sitemap.xml'),
];

/** archive page of a republished WordPress post (app/[locale]/news/archivio/[slug]) */
export const archivePath = (slug: string) => `/it/news/archivio/${slug}`;

/**
 * One 301 per republished post (content/archive/wp-redirects.ts, generated): /YYYY/MM/DD/<slug> → its archive page; the
 * MIGRATION_PLAN duplicate points at its twin, the retired post and the 5 articles excluded on 2026-12-21 are not
 * listed (they keep the generic rule → /it/news). Exact paths,
 * so they must come before the generic dated-post rule; the trailing-slash form is reduced by middleware.ts first.
 */
export const archiveRedirects = (): LegacyRedirect[] => WP_ARCHIVE_REDIRECTS.map(({ source, slug }) => r(source, archivePath(slug)));

/** The redirect list served by next.config.ts: with the WordPress archive switch on, the per-post 301s come first. */
export const legacyRedirects = (wpArchive: boolean): LegacyRedirect[] => (wpArchive ? [...archiveRedirects(), ...LEGACY_REDIRECTS] : LEGACY_REDIRECTS);
