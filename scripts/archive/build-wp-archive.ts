/**
 * WordPress archive generator: content-archive/wordpress (posts.json + images/ + MIGRATION_PLAN.md, read-only export of
 * the old site) → the files the site reads, committed to Git (content-archive/ itself is never deployed):
 *
 *   content/archive/wp-posts.ts      the 25 published articles (priorities A/B/C), cleaned + sanitised HTML
 *   content/archive/wp-redirects.ts  old dated path → archive slug (D duplicate → its twin; D retired post and the
 *                                    excluded articles left out: they keep the generic 301 → /it/news)
 *   content-archive/wordpress/PREPARATION_REPORT.md   per-article report for the editorial review
 *
 * Editorial decisions of 2026-12-21 (scripts/archive/wp-editorial-decisions.ts): 5 articles excluded, no WordPress
 * image (neutral cover on the site; images and figures in the text removed, public/archive/wp/ deleted), broken links
 * replaced / unlinked, Facebook tracking parameters removed, context notes, "Redazione Rainmakers" for generic authors.
 * Text is otherwise verbatim: only markup is cleaned (lib/archive/sanitize-html.ts), links to the old domain are pointed
 * at the archive pages. The pages stay behind NEXT_PUBLIC_WP_ARCHIVE (lib/feature-switches.ts).
 *
 * Run: npm run -s archive:build            (add -- --check-links to HEAD-check the external links, 5 s each)
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decodeEntities, htmlToText, sanitizeHtml, type LinkRewrite } from '../../lib/archive/sanitize-html';
import type { ArchivePriority, WpArchivePost, WpArchiveRedirect } from '../../content/archive/types';
import { EDITORIAL_NOTES } from './wp-archive-notes';
import {
  CONTEXT_NOTES,
  DECISIONS_DATE,
  EDITORIAL_AUTHOR,
  EXCLUDED,
  GENERIC_AUTHORS,
  LINK_REPLACEMENTS,
  WORDPRESS_IMAGES_ALLOWED,
  isTrackingParam,
} from './wp-editorial-decisions';

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'content-archive', 'wordpress');
/** WebP copies served until 2026-12-21: deleted (images with unverified rights must not stay publicly reachable) */
const OLD_IMG_DIR = path.join(ROOT, 'public', 'archive', 'wp');
const ARCHIVE_URL = '/it/news/archivio';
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

/** figures with an image (and their caption, which describes it) and any other image: removed (no WordPress image) */
function removeImages(html: string) {
  if (WORDPRESS_IMAGES_ALLOWED) return html;
  return html.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi, (fig) => (/<img\b/i.test(fig) ? '' : fig)).replace(/<img\b[^>]*>/gi, '');
}

/** href without the Facebook click-tracking parameters (__cft__[0], __tn__, __eep__, fbclid) */
function stripTracking(href: string) {
  if (!/[?&](?:__|fbclid=)/.test(href)) return href;
  const url = new URL(href);
  for (const name of [...url.searchParams.keys()]) if (isTrackingParam(name)) url.searchParams.delete(name);
  return url.href;
}

type LinkStat = { rewritten: number; external: Set<string>; footnotes: number; replaced: number; unlinked: number; tracking: number };

async function main() {
  const { posts } = JSON.parse(await readFile(path.join(SRC, 'posts.json'), 'utf8')) as { posts: RawPost[] };
  const plan = await readPlan();
  const missing = posts.filter((p) => !plan.has(p.slug)).map((p) => p.slug);
  if (missing.length) throw new Error(`not in MIGRATION_PLAN.md: ${missing.join(', ')}`);

  const unknownExcluded = Object.keys(EXCLUDED).filter((slug) => !posts.some((p) => p.slug === slug));
  if (unknownExcluded.length) throw new Error(`excluded slug not in posts.json: ${unknownExcluded.join(', ')}`);
  const published = posts.filter((p) => plan.get(p.slug)!.priority !== 'D' && !(p.slug in EXCLUDED));
  const publishedSlugs = new Set(published.map((p) => p.slug));

  // old dated path → archive slug: every published post, plus D duplicates pointing at their twin
  const redirects: WpArchiveRedirect[] = [];
  const retired: string[] = [];
  const excluded: string[] = [];
  const slugTarget = new Map<string, string>();
  for (const p of [...posts].sort((a, b) => a.date.localeCompare(b.date))) {
    const row = plan.get(p.slug)!;
    if (p.slug in EXCLUDED) excluded.push(stripSlash(p.path));
    else if (row.priority !== 'D') slugTarget.set(p.slug, p.slug);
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

  // no image is generated any more: remove the copies served until 2026-12-21
  await rm(OLD_IMG_DIR, { recursive: true, force: true });
  const usedReplacements = new Set<string>();

  const out: WpArchivePost[] = [];
  const stats = new Map<string, { imagesRemoved: number; links: LinkStat; embedsRemoved: number; issues: string[] }>();

  for (const p of published) {
    const link: LinkStat = { rewritten: 0, external: new Set(), footnotes: 0, replaced: 0, unlinked: 0, tracking: 0 };
    const issues: string[] = [];
    const imagesRemoved = (p.content_html.match(/<img\b/gi) ?? []).length + (p.featured_image ? 1 : 0);
    const content = removeImages(p.content_html);

    const rewriteHref = (raw: string): LinkRewrite | string | null => {
      // editorial decisions first: broken links replaced or unlinked (text kept), tracking parameters removed
      if (raw in LINK_REPLACEMENTS) {
        usedReplacements.add(raw);
        const replacement = LINK_REPLACEMENTS[raw];
        if (replacement === null) {
          link.unlinked++;
          return null;
        }
        link.replaced++;
        link.external.add(replacement);
        return replacement;
      }
      let href = raw;
      try {
        href = stripTracking(raw);
      } catch {
        /* invalid URL: handled below */
      }
      if (href !== raw) link.tracking++;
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
        if (/^\/wp-content\//i.test(url.pathname)) {
          issues.push(`link a un file del vecchio sito rimosso: ${href}`);
          return null;
        }
        const dated = stripSlash(url.pathname).match(/^\/\d{4}\/\d{2}\/\d{2}\/([^/]+)$/);
        const target = dated && slugTarget.get(dated[1]);
        if (target) {
          link.rewritten++;
          return `${ARCHIVE_URL}/${target}`;
        }
        if (dated) {
          issues.push(`link a un articolo non ripubblicato → /it/news: ${href}`);
          return '/it/news';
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
    const rewriteSrc = () => null;

    const embedsRemoved = (content.match(/<iframe\b/gi) ?? []).length;
    const html = sanitizeHtml(normaliseHeadings(content), { rewriteHref, rewriteSrc });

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
      author: GENERIC_AUTHORS.has(p.author.display_name) ? EDITORIAL_AUTHOR : p.author.display_name,
      priority: plan.get(p.slug)!.priority as ArchivePriority,
      contextNote: CONTEXT_NOTES[p.slug] ?? null,
      html,
      words: p.words,
    });
    stats.set(p.slug, { imagesRemoved, links: link, embedsRemoved, issues });
  }
  const unusedNotes = Object.keys(CONTEXT_NOTES).filter((slug) => !out.some((o) => o.slug === slug));
  if (unusedNotes.length) throw new Error(`context note for an unpublished slug: ${unusedNotes.join(', ')}`);
  const unusedLinks = Object.keys(LINK_REPLACEMENTS).filter((u) => !usedReplacements.has(u));
  if (unusedLinks.length) throw new Error(`link replacement never applied (check the exact href): ${unusedLinks.join(', ')}`);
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
      `export const WP_ARCHIVE_RETIRED: string[] = ${JSON.stringify(retired, null, 2)};\n\n` +
      `/** articles excluded by the editorial decisions of ${DECISIONS_DATE}: they keep the generic 301 → /it/news */\n` +
      `export const WP_ARCHIVE_EXCLUDED: string[] = ${JSON.stringify(excluded, null, 2)};\n`,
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
  console.log(`archive: ${out.length} articles, ${redirects.length} redirects, ${retired.length} retired, ${excluded.length} excluded, ${usedReplacements.size} link decisions applied${CHECK_LINKS ? `, ${linkResults.size} links checked` : ''}`);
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
  stats: Map<string, { imagesRemoved: number; links: LinkStat; embedsRemoved: number; issues: string[] }>,
  linkResults: Map<string, string>,
) {
  const rows = [...posts].sort((a, b) => a.date.localeCompare(b.date));
  const esc = (s: string) => s.replace(/\|/g, '\\|');
  const lines: string[] = [];
  lines.push('# Archivio WordPress — rapporto di preparazione');
  lines.push('');
  lines.push(`Generato da \`scripts/archive/build-wp-archive.ts\` (${new Date().toISOString().slice(0, 10)}), con le decisioni editoriali di Charlotte del`);
  lines.push(`${DECISIONS_DATE} (\`scripts/archive/wp-editorial-decisions.ts\`). Le pagine \`/it/news/archivio\` esistono solo con`);
  lines.push('`NEXT_PUBLIC_WP_ARCHIVE` attivo (default: acceso in Preview e in locale, spento in Production); con l’interruttore acceso');
  lines.push('sono indicizzabili (in Production) e in sitemap. Testi verbatim: solo il markup è stato ripulito (stili, classi, commenti');
  lines.push('wp-block, iframe di embed, paragrafi vuoti) e sono state applicate le decisioni sotto.');
  lines.push('');
  lines.push(`- Articoli pubblicati: **${out.length}** (A ${out.filter((p) => p.priority === 'A').length}, B ${out.filter((p) => p.priority === 'B').length}, C ${out.filter((p) => p.priority === 'C').length}); esclusi: ${Object.keys(EXCLUDED).length} (${Object.values(EXCLUDED).join(', ')}: 301 generico a /it/news); D: 2 (1 duplicato → 301 al gemello, 1 non ripubblicato → 301 generico a /it/news).`);
  lines.push(`- Immagini: **nessuna immagine WordPress** (diritti non verificati): copertina neutra uguale per tutti (\`components/archive/ArchiveCover.tsx\`), immagini nel testo rimosse, \`public/archive/wp/\` eliminata. Le copie originali restano solo in \`content-archive/wordpress/images\` (non pubblicato).`);
  lines.push(`- Link: tabella \`BROKEN_LINKS_REPLACEMENTS.md\` applicata (nuovi URL, copie Wayback, link tolti con testo mantenuto); parametri di tracciamento Facebook rimossi.`);
  lines.push(`- Link esterni: ${linkResults.size ? `verificati con HEAD (timeout 5 s) il ${new Date().toISOString().slice(0, 10)}; "non verificabile" = il sito rifiuta HEAD o risponde lento, non per forza rotto.` : 'non verificati (rilanciare con `--check-links`).'}`);
  lines.push('- Quasi tutti gli articoli parlano di Nuvolab (nome precedente) e della "Tribù": contesto storico, testo non modificato.');
  lines.push('- SEO: i title/description Yoast erano quelli generici del sito (tranne 1): usati titolo ed estratto dell’articolo; immagine di condivisione = quella del sito.');
  lines.push('');
  lines.push('Le note "immagine: …" vengono dalla revisione del 2026-12-17 e restano come storico: nessuna di quelle immagini è pubblicata.');
  lines.push('');
  lines.push('| # | Pr. | Slug | Nuovo URL | Immagini tolte | Link riscritti | Problemi / decisioni |');
  lines.push('|---|---|---|---|---|---|---|');
  rows.forEach((p, i) => {
    const pr = plan.get(p.slug)!.priority;
    const target = slugTarget.get(p.slug);
    const s = stats.get(p.slug);
    const card = EXCLUDED[p.slug];
    const issues: string[] = [];
    if (card) issues.push(`**escluso** (decisione del ${DECISIONS_DATE}, ${card}): resta il 301 generico → \`/it/news\``);
    else if (pr === 'D') issues.push(target ? `duplicato: non ripubblicato, 301 → \`${ARCHIVE_URL}/${target}\`` : 'non ripubblicato: resta il 301 generico → `/it/news`');
    issues.push(...(EDITORIAL_NOTES[p.slug] ?? []));
    if (s) {
      const art = out.find((o) => o.slug === p.slug)!;
      if (art.contextNote) issues.push(`nota in testa: "${art.contextNote}"`);
      if (s.links.replaced) issues.push(`${s.links.replaced} link sostituiti (nuovo URL o Wayback)`);
      if (s.links.unlinked) issues.push(`${s.links.unlinked} link tolti (testo mantenuto)`);
      if (s.links.tracking) issues.push(`${s.links.tracking} link ripuliti dai parametri di tracciamento`);
      if (s.embedsRemoved) issues.push(`${s.embedsRemoved} embed (iframe) rimossi: resta il link testuale`);
      if (s.links.footnotes) issues.push(`${s.links.footnotes} link di note puntavano a un dominio di test (nuvolab.noonicbeta.com): resi ancore interne`);
      issues.push(...s.issues);
      if (art.author !== EDITORIAL_AUTHOR) issues.push(`autore mostrato "${art.author}"`);
      else if (GENERIC_AUTHORS.has(p.author.display_name)) issues.push(`firma "${EDITORIAL_AUTHOR}" (su WordPress: ${p.author.display_name})`);
      const broken = [...s.links.external].filter((u) => linkResults.get(u)?.startsWith('rotto'));
      const unknown = [...s.links.external].filter((u) => linkResults.get(u)?.startsWith('non verificabile'));
      if (broken.length) issues.push(`link rotti: ${broken.map((u) => `${new URL(u).hostname} ${linkResults.get(u)!.replace('rotto ', '')}`).join(', ')}`);
      if (unknown.length) issues.push(`${unknown.length} link non verificabili`);
    }
    const url = card ? '— (/it/news)' : pr === 'D' ? (target ? `→ ${ARCHIVE_URL}/${target}` : '— (/it/news)') : `${ARCHIVE_URL}/${p.slug}`;
    const links = s ? `${s.links.rewritten + s.links.replaced} (esterni ${s.links.external.size})` : '—';
    lines.push(`| ${i + 1} | ${pr} | \`${p.slug}\` | \`${url}\` | ${s ? s.imagesRemoved : 0} | ${links} | ${esc(issues.join('; ') || '—')} |`);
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
