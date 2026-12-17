import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { headerCopy } from '@/lib/client-copy';
import { buildMetadata, localeUrl } from '@/lib/seo';
import { archivePostBySlug, archivePosts, formatArchiveDate } from '@/lib/archive/posts';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

/**
 * One historical WordPress article (content/archive/wp-posts.ts, generated). Italian only; switch off → no params, 404.
 * The HTML was cleaned and sanitised at generation time (lib/archive/sanitize-html.ts, allowlist of tags/attributes).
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
    // pending the editorial approval: never indexed, whatever the environment
    robots: { index: false, follow: true },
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
          {p.image && (
            <figure className="archive-article__cover">
              <Image src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} priority unoptimized sizes="(max-width: 960px) 100vw, 960px" />
            </figure>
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
