/**
 * Copy catalog: every editable string of the site dictionaries (content/it, content/en) with a stable id.
 * Id = `<locale>.<section>.<path>` (e.g. `it.hero.lead`, `en.faq.items.3.answer`): it follows the content model, not the
 * position of a paragraph in the Google Doc. Section `x` lives in `content/<locale>/<x>.ts` (content/<locale>/index.ts).
 */
import it from '../../content/it';
import en from '../../content/en';
import { tribe } from '../../content/data/tribe';
import { advisory } from '../../content/data/advisory';
import { giveback } from '../../content/data/giveback';
import { isAllowedKey, DATA_FIELDS } from './config';

export interface CatalogEntry {
  id: string;
  locale: 'it' | 'en';
  section: string;
  path: string;
  file: string;
  text: string;
  editable: boolean;
}

/** Popup texts of the data files: `{ it, en }` pairs of the fields in DATA_FIELDS, id `<locale>.@<file>.<slug>.<field>`. */
const DATA: Record<string, { slug: string }[]> = { tribe, advisory, giveback };

export function buildCatalog(dicts: { it: unknown; en: unknown } = { it, en }, data: Record<string, { slug: string }[]> = DATA): CatalogEntry[] {
  const out: CatalogEntry[] = [];
  for (const locale of ['it', 'en'] as const) {
    const walk = (v: unknown, path: string[]) => {
      if (typeof v === 'string') {
        const [section, ...rest] = path;
        const id = `${locale}.${path.join('.')}`;
        out.push({ id, locale, section, path: rest.join('.'), file: `content/${locale}/${section}.ts`, text: v, editable: isAllowedKey(id, v) });
        return;
      }
      if (Array.isArray(v)) return v.forEach((x, i) => walk(x, [...path, String(i)]));
      if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!(path.length === 0 && k === 'locale')) walk(x, [...path, k]);
    };
    walk(dicts[locale], []);
    for (const [file, rows] of Object.entries(data))
      for (const row of rows)
        for (const field of DATA_FIELDS) {
          const v = (row as unknown as Record<string, unknown>)[field] as { it?: unknown; en?: unknown } | null | undefined;
          const text = v?.[locale];
          if (typeof text !== 'string') continue;
          const id = `${locale}.@${file}.${row.slug}.${field}`;
          out.push({ id, locale, section: `@${file}`, path: `${row.slug}.${field}`, file: `content/data/${file}.ts`, text, editable: isAllowedKey(id, text) });
        }
  }
  return out;
}

/** Normalised form used to match document text and site text (quotes, dashes, spaces, line breaks). */
export function norm(s: string): string {
  return s
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
