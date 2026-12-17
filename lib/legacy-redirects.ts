/**
 * 301 redirects from the old WordPress site (Apache, before the Vercel go-live of 2026-12-17) to the new pages.
 * Source list: the old Yoast sitemaps (post / page / category, 39 URLs) read from the Apache host on 2026-12-17, plus
 * the WordPress feeds and paginations. The new site has no article archive yet, so the old posts (Italian) land on the
 * News page; give a post its own destination here if it is republished under /it/news/<slug>.
 * Used by next.config.ts → redirects(). Status 301 on purpose (Next's `permanent: true` would answer 308).
 */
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
  r('/en/news/:path+', '/en/news'),
  r('/privacy-policy', '/it/privacy'),
  r('/en/privacy-policy', '/en/privacy'),
  r('/cookie-policy', '/it/cookie'),
  r('/en/cookie-policy', '/en/cookie'),
  // taxonomy, authors, feeds, paginations, search
  r('/category/:path*', '/it/news'),
  r('/tag/:path*', '/it/news'),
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
