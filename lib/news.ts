import type { Locale } from '@/content/types';
import raw from '@/content/news/articles.json';
import type { EcosystemKpi } from '@/lib/kpi/rainmakers-os';
import { PLAYER_TYPES, TYPE_BY_KEY } from '@/lib/kpi/taxonomy';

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
 * Live Italian Rainforest figures inside an article (same cache and refresh as the home page, lib/kpi). Tokens
 * `{{NAME|fallback}}` or `{{NAME:arg|fallback}}`; the fallback is the figure of the source text, shown when the live one
 * is not available (snapshot, read error, unknown key):
 *   IRF_PLAYERS · IRF_TYPES · IRF_REGIONS · IRF_CITIES · IRF_ABROAD (organisations based abroad)
 *   IRF_TYPE:<type key>[+<type key>…]  (lib/kpi/taxonomy.ts keys, e.g. vc, private-incubator)
 *   IRF_FAMILY:<personal|business|financial|environmental>
 *   IRF_REGION:<region slug>  (e.g. lombardia)   IRF_CITY:<CITY>  (e.g. MILANO)
 *   IRF_REGION_TYPE:<region slug>:<type key>[+<type key>…]  (e.g. lombardia:vc)
 */
export type IrfFigures = (name: string, arg: string | undefined) => number | undefined;
const nothing: IrfFigures = () => undefined;

export function irfFigures(kpi: EcosystemKpi | null): IrfFigures {
  if (!kpi || kpi.source !== 'airtable') return nothing;
  const byType = new Map(kpi.categories.map((c) => [c.key, c.count]));
  const byRegion = new Map((kpi.regions ?? []).map((c) => [c.key, c.count]));
  const byCity = new Map((kpi.cityCounts ?? []).map((c) => [c.key, c.count]));
  const sum = (keys: string, m: Map<string, number> | Record<string, number> | undefined) => {
    if (!m) return undefined;
    const get = (k: string) => (m instanceof Map ? m.get(k) : m[k]);
    const known = keys.split('+').every((k) => TYPE_BY_KEY.has(k));
    return known ? keys.split('+').reduce((t, k) => t + (get(k) ?? 0), 0) : undefined;
  };
  return (name, arg) => {
    switch (name) {
      case 'IRF_PLAYERS': return kpi.activeOrganisations;
      case 'IRF_TYPES': return kpi.categories.filter((c) => c.count > 0).length || undefined;
      case 'IRF_REGIONS': return kpi.regions?.length || undefined;
      case 'IRF_CITIES': return kpi.cities || undefined;
      case 'IRF_ABROAD': return kpi.international;
      case 'IRF_TYPE': return arg ? sum(arg, byType) : undefined;
      case 'IRF_FAMILY':
        return arg && PLAYER_TYPES.some((t) => t.family === arg)
          ? PLAYER_TYPES.filter((t) => t.family === arg).reduce((t, x) => t + (byType.get(x.key) ?? 0), 0)
          : undefined;
      case 'IRF_REGION': return arg && kpi.regions ? (byRegion.get(arg) ?? 0) : undefined;
      case 'IRF_CITY': return arg && kpi.cityCounts ? (byCity.get(arg) ?? 0) : undefined;
      case 'IRF_REGION_TYPE': {
        const [region, types] = (arg ?? '').split(':');
        return region && types && kpi.regionTypes ? sum(types, kpi.regionTypes[region] ?? {}) : undefined;
      }
      default: return undefined;
    }
  };
}
const fmt = (n: number, locale: Locale) => new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-GB', { useGrouping: 'always' } as Intl.NumberFormatOptions).format(n);
export const fillFigures = (s: string, figures: IrfFigures, locale: Locale) =>
  s.replace(/\{\{(IRF_[A-Z_]+)(?::([^|}]+))?\|(\d+)\}\}/g, (_, name: string, arg: string | undefined, fallback: string) =>
    fmt(figures(name, arg) ?? Number(fallback), locale));
export const filledText = (t: NewsArticleText, figures: IrfFigures, locale: Locale): NewsArticleText => ({
  title: fillFigures(t.title, figures, locale),
  summary: fillFigures(t.summary, figures, locale),
  body: t.body.map((p) => fillFigures(p, figures, locale)),
});
