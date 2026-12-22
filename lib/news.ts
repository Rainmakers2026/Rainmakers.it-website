import type { Locale } from '@/content/types';
import raw from '@/content/news/articles.json';
import type { EcosystemKpi } from '@/lib/kpi/rainmakers-os';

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

/**
 * Live Italian Rainforest figures inside an article: {{IRF_PLAYERS|1123}}, {{IRF_TYPES|21}}, {{IRF_REGIONS|20}},
 * {{IRF_CITIES|179}} → the current figure of the IRF PUBLIC view (same cache and refresh as the home page, lib/kpi),
 * or the value after "|" (the figure of the source text) when the live one is not available (snapshot, read error).
 */
export function irfFigures(kpi: EcosystemKpi | null): Record<string, number | undefined> {
  if (!kpi || kpi.source !== 'airtable') return {};
  return {
    IRF_PLAYERS: kpi.activeOrganisations,
    IRF_TYPES: kpi.categories.filter((c) => c.count > 0).length || undefined,
    IRF_REGIONS: kpi.regions?.length || undefined,
    IRF_CITIES: kpi.cities || undefined,
  };
}
const fmt = (n: number, locale: Locale) => new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-GB', { useGrouping: 'always' } as Intl.NumberFormatOptions).format(n);
export const fillFigures = (s: string, figures: Record<string, number | undefined>, locale: Locale) =>
  s.replace(/\{\{(IRF_[A-Z]+)\|(\d+)\}\}/g, (_, key: string, fallback: string) => fmt(figures[key] ?? Number(fallback), locale));
export const filledText = (t: NewsArticleText, figures: Record<string, number | undefined>, locale: Locale): NewsArticleText => ({
  title: fillFigures(t.title, figures, locale),
  summary: fillFigures(t.summary, figures, locale),
  body: t.body.map((p) => fillFigures(p, figures, locale)),
});
