import { WP_ARCHIVE_POSTS } from '@/content/archive/wp-posts';
import type { WpArchivePost } from '@/content/archive/types';
import { wpArchiveEnabled } from '@/lib/feature-switches';

/**
 * Historical WordPress articles (Italian only), visible only with NEXT_PUBLIC_WP_ARCHIVE on (lib/feature-switches.ts).
 * Switch off → no article at all: pages 404, no static params.
 */
/** last content change of the archive (editorial decisions applied on 2026-12-21): sitemap lastModified */
export const ARCHIVE_CONTENT_DATE = '2026-12-21';

export const archivePosts = (): WpArchivePost[] => (wpArchiveEnabled() ? WP_ARCHIVE_POSTS : []);

export const archivePostBySlug = (slug: string) => archivePosts().find((p) => p.slug === slug);

/** newest year first, newest article first */
export function archiveByYear(): [string, WpArchivePost[]][] {
  const years = new Map<string, WpArchivePost[]>();
  for (const p of [...archivePosts()].sort((a, b) => b.date.localeCompare(a.date))) {
    const y = p.date.slice(0, 4);
    years.set(y, [...(years.get(y) ?? []), p]);
  }
  return [...years];
}

/** "2 giugno 2017" */
export const formatArchiveDate = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(`${iso}T12:00:00Z`));
