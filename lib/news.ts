import type { Locale } from '@/content/types';
import raw from '@/content/news/articles.json';

/**
 * NEWS articles from the monthly "Gocce di Innovazione" issue (editorial workflow, scripts/editorial/gdi-issue.ts):
 * Google Doc → content/news/articles.json (draft) → review → published here + Brevo campaign (draft, sent only on
 * explicit approval). Only `published` articles are shown; the existing cards of the News page are not touched.
 */
export interface NewsArticleText {
  title: string;
  summary: string;
  /** paragraphs; a paragraph starting with "## " is a sub-heading */
  body: string[];
}
export interface NewsArticle {
  /** unique editorial id, e.g. "gdi-2026-12" (one per issue: re-running the workflow updates, never duplicates) */
  id: string;
  slug: string;
  date: string; // YYYY-MM-DD
  category: string;
  status: 'draft' | 'published';
  it: NewsArticleText;
  en?: NewsArticleText;
  source: { googleDocId: string; importedAt: string };
  newsletter?: { brevoCampaignId: number; status: 'draft' | 'sent'; sentAt?: string };
  publishedAt?: string;
}

const ALL = raw as NewsArticle[];

export const publishedArticles = () => ALL.filter((a) => a.status === 'published').sort((a, b) => b.date.localeCompare(a.date));
export const articleBySlug = (slug: string) => publishedArticles().find((a) => a.slug === slug) ?? null;
/** The text in the visitor's language, falling back to Italian when the issue has no English version */
export const textFor = (a: NewsArticle, locale: Locale): { text: NewsArticleText; lang: Locale } =>
  locale === 'en' && a.en ? { text: a.en, lang: 'en' } : { text: a.it, lang: 'it' };
export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(`${iso}T12:00:00Z`));
