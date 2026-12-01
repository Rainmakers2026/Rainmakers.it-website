import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/content/types';
import { getDictionary } from '@/lib/i18n';
import { headerCopy } from '@/lib/client-copy';
import { buildMetadata } from '@/lib/seo';
import { articleBySlug, formatDate, publishedArticles, textFor } from '@/lib/news';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NewsletterSignup } from '@/components/NewsletterSignup';

/** One NEWS article (a Gocce di Innovazione issue, editorial workflow): same page shell as the News page. */
export function generateStaticParams() {
  return publishedArticles().flatMap((a) => [{ locale: 'it', slug: a.slug }, { locale: 'en', slug: a.slug }]);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = articleBySlug(slug);
  if (!isLocale(locale) || !a) return {};
  const { text } = textFor(a, locale);
  return buildMetadata(getDictionary(locale), `/news/${a.slug}`, { title: `${text.title} | Rainmakers`, description: text.summary });
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const a = articleBySlug(slug);
  if (!a) notFound();
  const dict = getDictionary(locale);
  const { text, lang } = textFor(a, locale);
  return (
    <>
      <Header dict={headerCopy(dict)} locale={locale} home={false} />
      <main id="main" className="content-page news-page">
        <article className="container content-page__inner" lang={lang}>
          <p className="eyebrow">{a.category}</p>
          <h1 className="h2">{text.title}</h1>
          <p className="lead">{text.summary}</p>
          <time className="news-card__date" dateTime={a.date}>
            {formatDate(a.date, locale)}
          </time>
          {text.body.map((p, i) => (p.startsWith('## ') ? <h2 key={i} className="h3">{p.slice(3)}</h2> : <p key={i}>{p}</p>))}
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
