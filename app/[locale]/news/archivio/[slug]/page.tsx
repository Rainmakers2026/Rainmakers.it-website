import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { headerCopy } from '@/lib/client-copy';
import { articleJsonLd, buildMetadata, localeUrl } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { archivePostBySlug, archivePosts, formatArchiveDate } from '@/lib/archive/posts';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ArchiveCover } from '@/components/archive/ArchiveCover';

/**
 * One historical WordPress article (content/archive/wp-posts.ts, generated). Italian only; switch off → no params, 404.
 * The HTML was cleaned and sanitised at generation time (lib/archive/sanitize-html.ts, allowlist of tags/attributes).
 * Editorial decisions of 2026-12-21: indexable (robots index, follow; noindex outside Production through buildMetadata),
 * neutral cover instead of the WordPress image, the site's default share image (buildMetadata → shareImage).
 */
export function generateStaticParams() {
  return archivePosts().map((p) => ({ locale: 'it', slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = locale === 'it' ? archivePostBySlug(slug) : undefined;
  if (!p) return {};
  const path = `/news/archivio/${p.slug}`;
  return buildMetadata(getDictionary('it'), path, {
    title: `${p.seoTitle} | Rainmakers`,
    description: p.seoDescription,
    alternates: { canonical: localeUrl('it', path) },
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const p = locale === 'it' ? archivePostBySlug(slug) : undefined;
  if (!p) notFound();
  const dict = getDictionary('it');
  const date = formatArchiveDate(p.date);
  return (
    <>
      <JsonLd
        data={articleJsonLd({ locale: 'it', path: `/news/archivio/${p.slug}`, headline: p.title, description: p.seoDescription, datePublished: p.date, dateModified: p.modified, author: p.author })}
      />
      <Header dict={headerCopy(dict)} locale="it" home={false} />
      <main id="main" className="content-page news-page archive-page">
        <article className="container content-page__inner archive-article" lang="it">
          <p className="eyebrow">
            <Link href="/it/news/archivio">Archivio articoli</Link>
          </p>
          <h1 className="h2 archive-article__title">{p.title}</h1>
          <p className="archive-article__meta">
            <time dateTime={p.date}>{date}</time>
            <span aria-hidden="true"> · </span>
            <span>{p.author}</span>
          </p>
          <p className="archive-article__note" role="note">
            Articolo pubblicato il {date} sul precedente sito Rainmakers; i contenuti riflettono quella data.
          </p>
          <ArchiveCover year={p.date.slice(0, 4)} />
          {p.contextNote && (
            <p className="archive-article__context">
              <em>{p.contextNote}</em>
            </p>
          )}
          <div className="archive-article__body" dangerouslySetInnerHTML={{ __html: p.html }} />
          <p className="news__founder-link">
            <Link className="link-arrow" href="/it/news/archivio">
              ← Tutti gli articoli dell’archivio
            </Link>
          </p>
        </article>
      </main>
      <Footer dict={dict} locale="it" home={false} />
    </>
  );
}
