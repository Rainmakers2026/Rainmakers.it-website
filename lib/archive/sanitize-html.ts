/**
 * Small allowlist HTML sanitizer for the WordPress archive (scripts/archive/build-wp-archive.ts). Runs at generation
 * time only: the pages render the already-clean HTML stored in content/archive/wp-posts.ts. No dependency.
 *
 * - Allowed tags: p, h2–h4, ul/ol/li, a, strong/em/b/i, blockquote, img, figure, figcaption, br, sup (footnote marks).
 *   h1 → h2, h5/h6 → h4 (the caller normalises heading levels first).
 * - Dropped with their content: script, style, iframe, noscript, object, embed, svg, math, form, template, head, title.
 * - Any other tag (div, span, section…) is unwrapped: its text stays, the tag goes.
 * - Attributes: a → href (http/https/mailto, root-relative or #fragment) + id (footnote anchors only);
 *   img → src (root-relative or https), alt, width, height. Everything else (class, style, on*, data-*, srcset…) goes.
 * - Comments (wp-block markers), known WordPress shortcodes and empty paragraphs are removed.
 * Text is kept verbatim (entities are left as they are, a stray "<" is escaped).
 */

export const ALLOWED_TAGS = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'b', 'i', 'blockquote', 'img', 'figure', 'figcaption', 'br', 'sup'] as const;
const ALLOWED = new Set<string>(ALLOWED_TAGS);
const VOID = new Set(['br', 'img', 'hr', 'wbr', 'input', 'meta', 'link', 'source', 'track', 'area', 'base', 'col', 'embed', 'param']);
const DROP_WITH_CONTENT = new Set(['script', 'style', 'iframe', 'noscript', 'object', 'embed', 'svg', 'math', 'form', 'template', 'head', 'title', 'textarea', 'select', 'button']);
const RENAME: Record<string, string> = { h1: 'h2', h5: 'h4', h6: 'h4' };

/** WordPress / page-builder shortcodes only (never "[1]" footnotes or "[COMUNICATO STAMPA]" in titles) */
const SHORTCODE = /\[\/?(?:caption|embed|gallery|video|audio|playlist|contact-form-7|vc_[\w-]*|et_pb_[\w-]*|fusion_[\w-]*)(?:\s[^\]]*)?\]/g;

export interface LinkRewrite {
  href: string;
  /** set on footnote anchors so the rewritten #fragment links have a target */
  id?: string;
}

export interface SanitizeOptions {
  /** decoded href → new href (or null to drop the link and keep its text) */
  rewriteHref?: (href: string) => LinkRewrite | string | null;
  /** decoded src → new src (or null to drop the image) */
  rewriteSrc?: (src: string) => { src: string; width?: number; height?: number } | null;
  /** an href is "external" (gets rel="noopener noreferrer") when it starts with http(s):// */
}

const decodeAttr = (v: string) =>
  v
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
const encodeAttr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function parseAttrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of raw.matchAll(re)) {
    const name = m[1].toLowerCase();
    if (name in out) continue;
    out[name] = decodeAttr(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

/** a URL is acceptable in href: http(s), mailto, root-relative path or same-page fragment; never javascript:/data:/vbscript: */
export function isSafeHref(href: string): boolean {
  const v = href.trim();
  if (!v) return false;
  // control characters and whitespace inside a scheme are a classic bypass ("java\tscript:")
  if (/[\u0000-\u001f\u007f]/.test(v)) return false;
  if (v.startsWith('#')) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  return /^(https?:\/\/|mailto:)/i.test(v);
}

const isSafeSrc = (src: string) => (src.startsWith('/') && !src.startsWith('//')) || /^https:\/\//i.test(src);

const FOOTNOTE_ID = /^_ftn(ref)?\d+$/;

export function sanitizeHtml(input: string, opts: SanitizeOptions = {}): string {
  let html = input.replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '').replace(/<!doctype[^>]*>/gi, '').replace(SHORTCODE, '');
  html = html.replace(/<\?[\s\S]*?\?>/g, '');

  const out: string[] = [];
  const stack: string[] = [];
  /** depth inside a dropped element (script, iframe…), with its tag name */
  let dropping: string | null = null;
  let dropDepth = 0;
  /** <a> elements whose link was dropped: their closing tag is skipped too */
  const unwrappedA: boolean[] = [];

  const token = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|(<)/g;
  for (const m of html.matchAll(token)) {
    const [whole, rawName, rawAttrs = '', text, lt] = m;
    if (text !== undefined || lt !== undefined) {
      if (dropping) continue;
      out.push(text !== undefined ? text.replace(/>/g, '&gt;') : '&lt;');
      continue;
    }
    const closing = whole.startsWith('</');
    const name = rawName.toLowerCase();

    if (dropping) {
      if (name === dropping) dropDepth += closing ? -1 : whole.endsWith('/>') ? 0 : 1;
      if (dropDepth <= 0) dropping = null;
      continue;
    }
    if (DROP_WITH_CONTENT.has(name)) {
      if (!closing && !whole.endsWith('/>') && !VOID.has(name)) {
        dropping = name;
        dropDepth = 1;
      }
      continue;
    }
    const tag = RENAME[name] ?? name;
    if (!ALLOWED.has(tag)) continue; // unwrap: text inside stays

    if (closing) {
      if (tag === 'a' && unwrappedA.length && unwrappedA[unwrappedA.length - 1]) {
        unwrappedA.pop();
        continue;
      }
      const at = stack.lastIndexOf(tag);
      if (at === -1) continue; // stray closing tag
      while (stack.length > at) {
        const t = stack.pop()!;
        if (t === 'a') unwrappedA.pop();
        out.push(`</${t}>`);
      }
      continue;
    }

    const attrs = parseAttrs(rawAttrs);
    if (tag === 'br') {
      out.push('<br>');
      continue;
    }
    if (tag === 'img') {
      let src = attrs.src ?? '';
      let width = attrs.width;
      let height = attrs.height;
      if (opts.rewriteSrc) {
        const r = opts.rewriteSrc(src);
        if (!r) continue;
        src = r.src;
        if (r.width) width = String(r.width);
        if (r.height) height = String(r.height);
      }
      if (!isSafeSrc(src)) continue;
      const parts = [`src="${encodeAttr(src)}"`, `alt="${encodeAttr(attrs.alt ?? '')}"`];
      if (width && /^\d+$/.test(width)) parts.push(`width="${width}"`);
      if (height && /^\d+$/.test(height)) parts.push(`height="${height}"`);
      parts.push('loading="lazy"', 'decoding="async"');
      out.push(`<img ${parts.join(' ')}>`);
      continue;
    }
    if (tag === 'a') {
      let href = attrs.href ?? '';
      let id: string | undefined;
      if (opts.rewriteHref && href) {
        const r = opts.rewriteHref(href);
        if (r === null) href = '';
        else if (typeof r === 'string') href = r;
        else {
          href = r.href;
          id = r.id;
        }
      }
      if (!href || !isSafeHref(href)) {
        unwrappedA.push(true);
        continue;
      }
      // nested links are invalid HTML: close the open one first
      if (stack.includes('a')) {
        const at = stack.lastIndexOf('a');
        while (stack.length > at) out.push(`</${stack.pop()}>`);
        unwrappedA.pop();
      }
      const parts = [`href="${encodeAttr(href)}"`];
      if (id && FOOTNOTE_ID.test(id)) parts.push(`id="${id}"`);
      if (/^https?:\/\//i.test(href)) parts.push('rel="noopener noreferrer"');
      out.push(`<a ${parts.join(' ')}>`);
      stack.push('a');
      unwrappedA.push(false);
      continue;
    }
    out.push(`<${tag}>`);
    stack.push(tag);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);

  return tidy(out.join(''));
}

/** whitespace between blocks, empty elements and empty paragraphs */
function tidy(html: string): string {
  let s = html;
  const blank = '(?:\\s|&nbsp;|&#160;|<br>)*';
  for (let i = 0; i < 3; i++) {
    s = s
      .replace(new RegExp(`<(strong|em|b|i|sup)>${blank}</\\1>`, 'g'), '')
      .replace(new RegExp(`<(p|h2|h3|h4|li|figcaption|blockquote|figure)>${blank}</\\1>`, 'g'), '')
      .replace(/<(ul|ol)>\s*<\/\1>/g, '');
  }
  return s
    .replace(/\s*(<\/?(?:p|h2|h3|h4|ul|ol|li|blockquote|figure|figcaption)>)\s*/g, '$1')
    .replace(/(<\/(?:p|h2|h3|h4|ul|ol|blockquote|figure)>)/g, '$1\n')
    .trim();
}

/** Minimal entity decoder for plain-text fields (titles, excerpts) rendered by React as text */
const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', euro: '€', egrave: 'è', eacute: 'é',
  agrave: 'à', igrave: 'ì', ograve: 'ò', ugrave: 'ù', Egrave: 'È', Eacute: 'É', Agrave: 'À',
};
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, ref: string) => {
    if (ref[0] === '#') {
      const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : whole;
    }
    return NAMED[ref] ?? whole;
  });
}

/** plain text of an HTML fragment (excerpts) */
export const htmlToText = (html: string) => decodeEntities(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
