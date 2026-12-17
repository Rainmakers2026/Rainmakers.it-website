/**
 * WordPress archive generator: content-archive/wordpress (posts.json + images/ + MIGRATION_PLAN.md, read-only export of
 * the old site) → the files the site reads, committed to Git (content-archive/ itself is never deployed):
 *
 *   content/archive/wp-posts.ts      the 30 republishable articles (priorities A/B/C), cleaned + sanitised HTML
 *   content/archive/wp-redirects.ts  old dated path → archive slug (D duplicate → its twin; D retired post left out)
 *   public/archive/wp/*.webp         the images used, max 1200 px wide, WebP q80 (animated GIFs stay animated)
 *   content-archive/wordpress/PREPARATION_REPORT.md   per-article report for the editorial review
 *
 * Text is kept verbatim: only markup is cleaned (lib/archive/sanitize-html.ts), links to the old domain are pointed at
 * the archive pages, images at the local copies. The pages stay behind NEXT_PUBLIC_WP_ARCHIVE (lib/feature-switches.ts).
 *
 * Run: npm run -s archive:build            (add -- --check-links to HEAD-check the external links, 5 s each)
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { decodeEntities, htmlToText, sanitizeHtml, type LinkRewrite } from '../../lib/archive/sanitize-html';
import type { ArchivePriority, WpArchiveImage, WpArchivePost, WpArchiveRedirect } from '../../content/archive/types';
import { EDITORIAL_NOTES } from './wp-archive-notes';

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'content-archive', 'wordpress');
const OUT_IMG_DIR = path.join(ROOT, 'public', 'archive', 'wp');
const OUT_IMG_URL = '/archive/wp';
const ARCHIVE_URL = '/it/news/archivio';
const MAX_WIDTH = 1200;
const CHECK_LINKS = process.argv.includes('--check-links');

interface RawPost {
  id: number;
  slug: string;
  path: string;
  date: string;
  modified: string;
  title: string;
  excerpt: string;
  featured_image: { url: string; alt: string; archived: string } | null;
  inline_images: { url: string; archived: string }[];
  words: number;
  seo: { title: string; description: string };
  content_html: string;
  author: { wp_user_id: number; display_name: string };
}

/** site-wide Yoast defaults of the old site: not specific to an article, replaced by its title / excerpt */
const GENERIC_SEO_TITLES = new Set(['Rainmakers', '']);
const GENERIC_SEO_DESCRIPTION = /^Creatori di meaningful innovation/;

const stripSlash = (p: string) => p.replace(/\/+$/, '');

/** "| 1 | A | 2017-02-01 | Titolo | `/2017/…/slug/` | `/it/news/archivio/slug` | 330 |" rows of MIGRATION_PLAN.md §3 */
async function readPlan() {
  const md = await readFile(path.join(SRC, 'MIGRATION_PLAN.md'), 'utf8');
  const rows = new Map<string, { priority: ArchivePriority | 'D'; destination: string }>();
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*\d+\s*\|\s*([ABCD])\s*\|[^|]*\|[^|]*\|\s*`([^`]+)`\s*\|\s*([^|]+)\|/);
    if (!m) continue;
    const slug = stripSlash(m[2]).split('/').pop()!;
    rows.set(slug, { priority: m[1] as ArchivePriority | 'D', destination: m[3].trim() });
  }
  return rows;
}

function excerptText(raw: string) {
  return htmlToText(raw).replace(/\s*\[(?:…|\.\.\.)\]\s*$/, '…');
}

function shortDescription(text: string, max = 160) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).replace(/[\s,;:.–-]+$/, '')}…`;
}

/** shift the article's headings so its top level is h2 (h1 is the page title), at most h4 */
function normaliseHeadings(html: string) {
  const levels = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  if (!levels.length) return html;
  const offset = Math.min(...levels) - 2;
  return html.replace(/<(\/?)h([1-6])\b/gi, (_, slash: string, n: string) => `<${slash}h${Math.min(4, Math.max(2, Number(n) - offset))}`);
}

async function convertImage(archived: string, cache: Map<string, WpArchiveImage>) {
  const hit = cache.get(archived);
  if (hit) return hit;
  const input = path.join(SRC, archived);
  const base = path.basename(archived).replace(/\.[^.]+$/, '');
  const animated = /\.gif$/i.test(archived);
  const output = path.join(OUT_IMG_DIR, `${base}.webp`);
  const info = await sharp(input, { animated })
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toFile(output);
  // animated: info.height is the height of the whole strip of frames; metadata() of the file reads one frame
  const meta = await sharp(output).metadata();
  const img: WpArchiveImage = { src: `${OUT_IMG_URL}/${base}.webp`, width: meta.width ?? info.width, height: meta.height ?? info.height, alt: '' };
  cache.set(archived, img);
  return img;
}

type LinkStat = { rewritten: number; external: Set<string>; footnotes: number };

async function main() {
  const { posts } = JSON.parse(await readFile(path.join(SRC, 'posts.json'), 'utf8')) as { posts: RawPost[] };
  const plan = await readPlan();
  const missing = posts.filter((p) => !plan.has(p.slug)).map((p) => p.slug);
  if (missing.length) throw new Error(`not in MIGRATION_PLAN.md: ${missing.join(', ')}`);

  const published = posts.filter((p) => plan.get(p.slug)!.priority !== 'D');
  const publishedSlugs = new Set(published.map((p) => p.slug));

  // old dated path → archive slug: every published post, plus D duplicates pointing at their twin
  const redirects: WpArchiveRedirect[] = [];
  const retired: string[] = [];
  const slugTarget = new Map<string, string>();
  for (const p of posts) {
    const row = plan.get(p.slug)!;
    if (row.priority !== 'D') slugTarget.set(p.slug, p.slug);
    else {
      const twin = row.destination.match(/\/it\/news\/archivio\/([a-z0-9-]+)/)?.[1];
      if (twin && publishedSlugs.has(twin)) slugTarget.set(p.slug, twin);
      else retired.push(stripSlash(p.path));
    }
  }
  for (const p of [...posts].sort((a, b) => a.date.localeCompare(b.date))) {
    const target = slugTarget.get(p.slug);
    if (target) redirects.push({ source: stripSlash(p.path), slug: target });
  }

  // archived copy of every image URL of the old site
  const archivedByUrl = new Map<string, string>();
  for (const p of posts) {
    if (p.featured_image?.archived) archivedByUrl.set(p.featured_image.url, p.featured_image.archived);
    for (const i of p.inline_images) archivedByUrl.set(i.url, i.archived);
  }
  const imageKey = (u: string) => u.replace(/^https?:\/\/(www\.)?rainmakers\.it/i, '');
  const archivedByPath = new Map([...archivedByUrl].map(([u, a]) => [imageKey(u), a]));

  await rm(OUT_IMG_DIR, { recursive: true, force: true });
  await mkdir(OUT_IMG_DIR, { recursive: true });
  const cache = new Map<string, WpArchiveImage>();

  const out: WpArchivePost[] = [];
  const stats = new Map<string, { images: number; links: LinkStat; embedsRemoved: number; issues: string[] }>();

  for (const p of published) {
    const link: LinkStat = { rewritten: 0, external: new Set(), footnotes: 0 };
    const issues: string[] = [];
    const usedImages: string[] = [];

    // images used in the text: convert first (the sanitizer callback is synchronous)
    const inlineSrcs = [...p.content_html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => decodeEntities(m[1]));
    const inline = new Map<string, WpArchiveImage>();
    for (const src of inlineSrcs) {
      const archived = archivedByPath.get(imageKey(src));
      if (!archived) {
        issues.push(`immagine nel testo senza copia locale, rimossa: ${src}`);
        continue;
      }
      inline.set(src, await convertImage(archived, cache));
      usedImages.push(archived);
    }
    // links to image files of the old site
    const linkedUploads = new Map<string, string>();
    for (const m of p.content_html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
      const href = decodeEntities(m[1]);
      const archived = archivedByPath.get(imageKey(href));
      if (archived && /rainmakers\.it\/wp-content\//i.test(href)) linkedUploads.set(href, (await convertImage(archived, cache)).src);
    }

    const rewriteHref = (href: string): LinkRewrite | string | null => {
      let url: URL;
      try {
        url = new URL(href, 'https://www.rainmakers.it/');
      } catch {
        issues.push(`link non valido rimosso: ${href}`);
        return null;
      }
      if (!/^https?:$/.test(url.protocol) && url.protocol !== 'mailto:') return href;
      // footnotes of "L'industria del fashion": they pointed at a test domain of the old site → same-page anchors
      const ftn = url.hostname === 'nuvolab.noonicbeta.com' && url.hash.match(/^#(_ftn(?:ref)?)(\d+)$/);
      if (ftn) {
        link.footnotes++;
        link.rewritten++;
        const back = ftn[1] === '_ftn' ? '_ftnref' : '_ftn';
        return { href: `#${ftn[1]}${ftn[2]}`, id: `${back}${ftn[2]}` };
      }
      if (/^(www\.)?rainmakers\.it$/i.test(url.hostname)) {
        const local = linkedUploads.get(href);
        if (local) {
          link.rewritten++;
          return local;
        }
        const dated = stripSlash(url.pathname).match(/^\/\d{4}\/\d{2}\/\d{2}\/([^/]+)$/);
        const target = dated && slugTarget.get(dated[1]);
        if (target) {
          link.rewritten++;
          return `${ARCHIVE_URL}/${target}`;
        }
        if (url.pathname === '/' || url.pathname === '') {
          link.rewritten++;
          return '/it';
        }
        issues.push(`link al vecchio dominio non riscritto: ${href}`);
        return url.href;
      }
      if (url.protocol === 'mailto:') return href;
      link.external.add(url.href);
      return href;
    };
    const rewriteSrc = (src: string) => inline.get(decodeEntities(src)) ?? null;

    const embedsRemoved = (p.content_html.match(/<iframe\b/gi) ?? []).length;
    const html = sanitizeHtml(normaliseHeadings(p.content_html), { rewriteHref, rewriteSrc });

    let image: WpArchiveImage | null = null;
    if (p.featured_image?.archived && existsSync(path.join(SRC, p.featured_image.archived))) {
      image = { ...(await convertImage(p.featured_image.archived, cache)), alt: decodeEntities(p.featured_image.alt ?? '').trim() };
      usedImages.unshift(p.featured_image.archived);
    } else if (p.featured_image) issues.push('immagine in evidenza senza copia locale');

    const title = decodeEntities(p.title).trim();
    const excerpt = excerptText(p.excerpt);
    const seoTitle = GENERIC_SEO_TITLES.has(p.seo.title.trim()) ? title : decodeEntities(p.seo.title).trim();
    const seoDescription = GENERIC_SEO_DESCRIPTION.test(p.seo.description) || !p.seo.description.trim() ? shortDescription(excerpt) : decodeEntities(p.seo.description).trim();

    out.push({
      slug: p.slug,
      oldPath: stripSlash(p.path),
      date: p.date.slice(0, 10),
      modified: p.modified.slice(0, 10),
      title,
      excerpt,
      seoTitle,
      seoDescription,
      author: p.author.display_name,
      priority: plan.get(p.slug)!.priority as ArchivePriority,
      image,
      html,
      words: p.words,
    });
    stats.set(p.slug, { images: usedImages.length, links: link, embedsRemoved, issues });
  }
  out.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

  const header = '// GENERATED by scripts/archive/build-wp-archive.ts from content-archive/wordpress — do not edit by hand.\n';
  await writeFile(
    path.join(ROOT, 'content', 'archive', 'wp-posts.ts'),
    `${header}import type { WpArchivePost } from './types';\n\nexport const WP_ARCHIVE_POSTS: WpArchivePost[] = ${JSON.stringify(out, null, 2)};\n`,
  );
  await writeFile(
    path.join(ROOT, 'content', 'archive', 'wp-redirects.ts'),
    `${header}import type { WpArchiveRedirect } from './types';\n\n` +
      `/** old dated path → archive slug (the 301s are built in lib/legacy-redirects.ts, only when the archive switch is on) */\n` +
      `export const WP_ARCHIVE_REDIRECTS: WpArchiveRedirect[] = ${JSON.stringify(redirects, null, 2)};\n\n` +
      `/** old posts not republished (MIGRATION_PLAN.md priority D): they keep the generic 301 → /it/news */\n` +
      `export const WP_ARCHIVE_RETIRED: string[] = ${JSON.stringify(retired, null, 2)};\n`,
  );

  // ── optional: HEAD check of the external links (5 s each, 8 at a time) ──
  const linkResults = new Map<string, string>();
  if (CHECK_LINKS) {
    const all = [...new Set([...stats.values()].flatMap((s) => [...s.links.external]))];
    const queue = [...all];
    const worker = async () => {
      for (let u = queue.shift(); u; u = queue.shift()) linkResults.set(u, await headCheck(u));
    };
    await Promise.all(Array.from({ length: 8 }, worker));
  }

  await writeFile(path.join(SRC, 'PREPARATION_REPORT.md'), report(out, posts, plan, slugTarget, stats, linkResults));
  console.log(`archive: ${out.length} articles, ${redirects.length} redirects, ${retired.length} retired, ${cache.size} images${CHECK_LINKS ? `, ${linkResults.size} links checked` : ''}`);
}

/** "ok" | "rotto (404)" | "non verificabile (403)" … */
async function headCheck(url: string): Promise<string> {
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(5000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-check)' } });
    if (res.status < 400) return 'ok';
    if ([404, 410].includes(res.status)) return `rotto (${res.status})`;
    return `non verificabile (${res.status})`;
  } catch (e) {
    const cause = (e as { cause?: { code?: string } }).cause?.code ?? (e as Error).name;
    if (cause === 'ENOTFOUND' || cause === 'EAI_AGAIN') return 'rotto (dominio inesistente)';
    if (cause === 'TimeoutError') return 'non verificabile (timeout 5 s)';
    return `non verificabile (${cause})`;
  }
}

function report(
  out: WpArchivePost[],
  posts: RawPost[],
  plan: Map<string, { priority: string; destination: string }>,
  slugTarget: Map<string, string>,
  stats: Map<string, { images: number; links: LinkStat; embedsRemoved: number; issues: string[] }>,
  linkResults: Map<string, string>,
) {
  const rows = [...posts].sort((a, b) => a.date.localeCompare(b.date));
  const esc = (s: string) => s.replace(/\|/g, '\\|');
  const lines: string[] = [];
  lines.push('# Archivio WordPress — rapporto di preparazione');
  lines.push('');
  lines.push(`Generato da \`scripts/archive/build-wp-archive.ts\` (${new Date().toISOString().slice(0, 10)}). **Nessun articolo è pubblico in Production**:`);
  lines.push('le pagine `/it/news/archivio` esistono solo con `NEXT_PUBLIC_WP_ARCHIVE` attivo (default: acceso in Preview e in locale, spento in');
  lines.push('Production), sono tutte `noindex` e fuori dalla sitemap fino all’approvazione editoriale. Testi verbatim: solo il markup è');
  lines.push('stato ripulito (stili, classi, commenti wp-block, iframe di embed, paragrafi vuoti).');
  lines.push('');
  lines.push(`- Articoli preparati: **${out.length}** (A ${out.filter((p) => p.priority === 'A').length}, B ${out.filter((p) => p.priority === 'B').length}, C ${out.filter((p) => p.priority === 'C').length}); D: 2 (1 duplicato → 301 al gemello, 1 non ripubblicato → 301 generico a /it/news).`);
  lines.push(`- Immagini: ${new Set(out.flatMap((p) => (p.image ? [p.image.src] : []))).size} in evidenza + immagini nel testo, convertite in WebP (max ${MAX_WIDTH} px, q80) in \`public/archive/wp/\`.`);
  lines.push(`- Link esterni: ${linkResults.size ? `verificati con HEAD (timeout 5 s) il ${new Date().toISOString().slice(0, 10)}; "non verificabile" = il sito rifiuta HEAD o risponde lento, non per forza rotto.` : 'non verificati (rilanciare con `--check-links`).'}`);
  lines.push('- Diritti immagini: **nessuna verificata**. Le note sotto segnalano quelle che sembrano foto di stampa, di terzi o stock.');
  lines.push('- Quasi tutti gli articoli parlano di Nuvolab (nome precedente) e della "Tribù": contesto storico, testo non modificato.');
  lines.push(`- Alt text: ${out.filter((p) => p.image && !p.image.alt).length} immagini in evidenza su ${out.filter((p) => p.image).length} non avevano un alt su WordPress: rese decorative (\`alt=""\`), il titolo è subito sopra. Da scrivere se l’immagine viene tenuta.`);
  lines.push('- SEO: i title/description Yoast erano quelli generici del sito (tranne 1): usati titolo ed estratto dell’articolo.');
  lines.push('');
  lines.push('| # | Pr. | Slug | Nuovo URL | Immagini | Link riscritti | Problemi |');
  lines.push('|---|---|---|---|---|---|---|');
  rows.forEach((p, i) => {
    const pr = plan.get(p.slug)!.priority;
    const target = slugTarget.get(p.slug);
    const s = stats.get(p.slug);
    const issues: string[] = [];
    if (pr === 'D') issues.push(target ? `duplicato: non ripubblicato, 301 → \`${ARCHIVE_URL}/${target}\`` : 'non ripubblicato: resta il 301 generico → `/it/news`');
    issues.push(...(EDITORIAL_NOTES[p.slug] ?? []));
    if (s) {
      if (s.embedsRemoved) issues.push(`${s.embedsRemoved} embed (iframe) rimossi: resta il link testuale`);
      if (s.links.footnotes) issues.push(`${s.links.footnotes} link di note puntavano a un dominio di test (nuvolab.noonicbeta.com): resi ancore interne`);
      issues.push(...s.issues);
      const art = out.find((o) => o.slug === p.slug)!;
      if (!art.image) issues.push('nessuna immagine in evidenza');
      if (art.author !== 'Redazione Rainmakers') issues.push(`autore mostrato "${art.author}" (nome utente WordPress)`);
      const broken = [...s.links.external].filter((u) => linkResults.get(u)?.startsWith('rotto'));
      const unknown = [...s.links.external].filter((u) => linkResults.get(u)?.startsWith('non verificabile'));
      if (broken.length) issues.push(`link rotti: ${broken.map((u) => `${new URL(u).hostname} ${linkResults.get(u)!.replace('rotto ', '')}`).join(', ')}`);
      if (unknown.length) issues.push(`${unknown.length} link non verificabili`);
    }
    const url = pr === 'D' ? (target ? `→ ${ARCHIVE_URL}/${target}` : '— (/it/news)') : `${ARCHIVE_URL}/${p.slug}`;
    const links = s ? `${s.links.rewritten} (esterni ${s.links.external.size})` : '—';
    lines.push(`| ${i + 1} | ${pr} | \`${p.slug}\` | \`${url}\` | ${s ? s.images : 0} | ${links} | ${esc(issues.join('; ') || '—')} |`);
  });
  if (linkResults.size) {
    lines.push('');
    lines.push('## Link esterni con problemi');
    lines.push('');
    const bad = [...linkResults].filter(([, r]) => r !== 'ok').sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
    if (!bad.length) lines.push('Nessuno.');
    for (const [u, r] of bad) lines.push(`- ${r}: ${u.length > 140 ? `${u.slice(0, 140)}…` : u}`);
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
