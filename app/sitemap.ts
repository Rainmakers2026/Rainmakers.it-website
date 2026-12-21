import type { MetadataRoute } from 'next';
import { site } from '@/content/shared';
import { ARCHIVE_CONTENT_DATE, archivePosts } from '@/lib/archive/posts';

/**
 * Indexable pages only. /news is left out (placeholder, noindex) until real articles exist;
 * privacy/cookie are noindex until the legal text is validated.
 * lastModified: date of the last content change — update it when a page's copy changes
 * (a build-time date would tell crawlers every page changed on every deploy).
 * WordPress archive (Italian only): the list and its articles, only with NEXT_PUBLIC_WP_ARCHIVE on (archivePosts() is
 * empty when it is off, so the sitemap is then exactly the pages above).
 */
const PAGES: { path: string; lastModified: string }[] = [
  { path: '', lastModified: '2026-10-12' },
  { path: '/join', lastModified: '2026-10-12' },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const locales = ['it', 'en'] as const;
  const posts = archivePosts();
  const archive: MetadataRoute.Sitemap = posts.length
    ? [
        { url: `${site.url}/it/news/archivio`, lastModified: ARCHIVE_CONTENT_DATE, changeFrequency: 'yearly' as const, priority: 0.4 },
        ...posts.map((p) => ({ url: `${site.url}/it/news/archivio/${p.slug}`, lastModified: ARCHIVE_CONTENT_DATE, changeFrequency: 'yearly' as const, priority: 0.3 })),
      ]
    : [];
  const pages = locales.flatMap((locale) =>
    PAGES.map(({ path, lastModified }) => ({
      url: `${site.url}/${locale}${path}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: path ? 0.7 : locale === 'it' ? 1 : 0.9,
      alternates: {
        languages: {
          ...Object.fromEntries(locales.map((alternate) => [alternate, `${site.url}/${alternate}${path}`])),
          'x-default': `${site.url}/it${path}`,
        },
      },
    })),
  );
  return [...pages, ...archive];
}
