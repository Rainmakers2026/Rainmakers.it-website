import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/content/types';
import { getDictionary } from '@/lib/i18n';
import { headerCopy } from '@/lib/client-copy';
import { articleJsonLd, buildMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { articleBySlug, filledText, formatDate, irfFigures, publishedArticles, textFor } from '@/lib/news';
import { getEcosystemKpi } from '@/lib/kpi/rainmakers-os';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NewsletterSignup } from '@/components/NewsletterSignup';

/** ISR like the home page: live Italian Rainforest figures (lib/kpi, refreshed every KPI_REFRESH_HOURS) */
export const revalidate = 21600;

/** www.… / https://… / e-mail addresses in the article text become links (the article data is plain text) */
const LINK = /(https?:\/\/[^\s)]+|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s)]*)?|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,})/g;
function linkify(p: string) {
  return p.split(LINK).map((part, i) => {
    if (i % 2 === 0) return part;
    const clean = part.replace(/[.,;:]+$/, '');
    const tail = part.slice(clean.length);
    const href = clean.includes('@') && !clean.startsWith('http') ? `mailto:${clean}` : clean.startsWith('http') ? clean : `https://${clean}`;
    const external = !href.startsWith('mailto:') && !/^https:\/\/(www\.)?rainmakers\.it/.test(href);
    return (
      <span key={i}>
        <a href={href} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>{clean}</a>
        {tail}
      </span>
    );
  });
}

/** One NEWS article (a Gocce di Innovazione issue, editorial workflow): same page shell as the News page. */
export function generateStaticParams() {
  return publishedArticles().flatMap((a) => [{ locale: 'it', slug: a.slug }, { locale: 'en', slug: a.slug }]);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = articleBySlug(slug);
  if (!isLocale(locale) || !a) return {};
  const { text: raw, lang } = textFor(a, locale);
  const text = filledText(raw, irfFigures(await getEcosystemKpi()), lang);
  return buildMetadata(getDictionary(locale), `/news/${a.slug}`, { title: `${text.title} | Rainmakers`, description: text.summary });
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const a = articleBySlug(slug);
  if (!a) notFound();
  const dict = getDictionary(locale);
  const { text: raw, lang } = textFor(a, locale);
  const text = filledText(raw, irfFigures(await getEcosystemKpi()), lang);
  return (
    <>
      <JsonLd
        data={articleJsonLd({ locale, path: `/news/${a.slug}`, headline: text.title, description: text.summary, datePublished: a.date, dateModified: a.publishedAt ?? a.date })}
      />
      <Header dict={headerCopy(dict)} locale={locale} home={false} />
      <main id="main" className="content-page news-page">
        <article className="container content-page__inner" lang={lang}>
          <p className="eyebrow">{a.category}</p>
          <h1 className="h2">{text.title}</h1>
          <p className="lead">{text.summary}</p>
          <time className="news-card__date" dateTime={a.date}>
            {formatDate(a.date, locale)}
          </time>
          {text.body.map((p, i) => (p.startsWith('## ') ? <h2 key={i} className="h3">{p.slice(3)}</h2> : <p key={i}>{linkify(p)}</p>))}
          <p>
            <a href={`/${locale}/news`}>{locale === 'it' ? '← Tutte le news' : '← All news'}</a>
          </p>
        </article>
        <div className="container">
          <NewsletterSignup locale={locale} source="news" />
        </div>
      </main>
      <Footer dict={dict} locale={locale} home={false} />
    </>
  );
}
