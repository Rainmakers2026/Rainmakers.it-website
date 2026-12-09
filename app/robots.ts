import type { MetadataRoute } from 'next';
import { site } from '@/content/shared';
import { isIndexable } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  // Preview / development: keep every crawler out (the page metadata and X-Robots-Tag say noindex too)
  if (!isIndexable) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    // Generative-engine crawlers are explicitly welcome (PRD §17.4 — GEO). APIs are not content.
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
