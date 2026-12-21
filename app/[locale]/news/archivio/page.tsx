import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { headerCopy } from '@/lib/client-copy';
import { buildMetadata, localeUrl } from '@/lib/seo';
import { archiveByYear, archivePosts, formatArchiveDate } from '@/lib/archive/posts';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ArchiveCover } from '@/components/archive/ArchiveCover';

/**
 * Archive of the historical WordPress articles (2016–2021), Italian only: /en/news/archivio is a 404 (no untranslated
 * content). Only with NEXT_PUBLIC_WP_ARCHIVE on; then indexable (editorial approval of 2026-12-21; noindex outside
 * Production through buildMetadata) and in app/sitemap.ts.
 */
const PATH = '/news/archivio';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== 'it' || !archivePosts().length) return {};
  return buildMetadata(getDictionary('it'), PATH, {
    title: 'Archivio articoli 2016–2021 | Rainmakers',
    description: 'Gli articoli pubblicati sul precedente sito Rainmakers tra il 2016 e il 2021, con la loro data originale.',
    // Italian only: canonical to itself, no EN alternate
    alternates: { canonical: localeUrl('it', PATH) },
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const years = archiveByYear();
  if (locale !== 'it' || !years.length) notFound();
  const dict = getDictionary('it');
  return (
    <>
      <Header dict={headerCopy(dict)} locale="it" home={false} />
      <main id="main" className="content-page news-page archive-page">
        <div className="container content-page__inner">
          <p className="eyebrow">News</p>
          <h1 className="h2">Archivio articoli 2016–2021</h1>
          <p className="lead">
            Gli articoli pubblicati sul precedente sito Rainmakers, con la data originale: i contenuti riflettono il momento in cui
            sono stati scritti.
          </p>
          <nav className="news__tags" aria-label="Anni">
            {years.map(([year]) => (
              <a className="news-tag" href={`#anno-${year}`} key={year}>
                {year}
              </a>
            ))}
          </nav>
          {years.map(([year, posts]) => (
            <section className="archive-year" aria-labelledby={`anno-${year}`} key={year}>
              <h2 id={`anno-${year}`} className="archive-year__title">
                {year}
              </h2>
              <div className="news__grid">
                {posts.map((p) => (
                  <article className="news-card" key={p.slug}>
                    <ArchiveCover year={year} size="small" />
                    <h3>
                      <Link href={`/it/news/archivio/${p.slug}`}>{p.title}</Link>
                    </h3>
                    <p>{p.excerpt}</p>
                    <time className="news-card__date" dateTime={p.date}>
                      {formatArchiveDate(p.date)}
                    </time>
                  </article>
                ))}
              </div>
            </section>
          ))}
          <p className="news__founder-link">
            <Link className="link-arrow" href="/it/news">
              ← Torna alle news
            </Link>
          </p>
        </div>
      </main>
      <Footer dict={dict} locale="it" home={false} />
    </>
  );
}
