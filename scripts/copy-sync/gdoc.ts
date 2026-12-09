/**
 * Reader of a NATIVE Google Doc (Docs API `documents.get`, includeTabsContent=true).
 *
 * Text = the response with suggestionsViewMode=PREVIEW_WITHOUT_SUGGESTIONS (Google removes pending suggestions itself).
 * The same parser also accepts a SUGGESTIONS_INLINE response: runs with `suggestedInsertionIds` are dropped and runs with
 * `suggestedDeletionIds` kept — the same result. Pending suggestions are counted from the inline response when given.
 * Comments are not part of the Docs API body (they live in Drive): they can never reach the text.
 */
import type { DocParagraph, ParsedDoc } from './docx';

interface TextRun {
  content?: string;
  suggestedInsertionIds?: string[];
  suggestedDeletionIds?: string[];
}
interface ParagraphEl {
  textRun?: TextRun;
}
interface StructuralElement {
  paragraph?: { elements?: ParagraphEl[]; paragraphStyle?: { namedStyleType?: string } };
  table?: { tableRows?: { tableCells?: { content?: StructuralElement[] }[] }[] };
  tableOfContents?: { content?: StructuralElement[] };
}
interface Tab {
  documentTab?: { body?: { content?: StructuralElement[] } };
  childTabs?: Tab[];
}
export interface GoogleDocJson {
  documentId?: string;
  title?: string;
  tabs?: Tab[];
  body?: { content?: StructuralElement[] };
}

const level = (style = '') => (style === 'TITLE' ? -1 : /^HEADING_(\d)$/.test(style) ? Number(style.slice(8)) : 0);

/** Text of one paragraph: pending insertions out, pending deletions in; soft line breaks (\u000b) → \n. */
function paraText(p: NonNullable<StructuralElement['paragraph']>): { text: string; pending: number } {
  let text = '';
  let pending = 0;
  for (const el of p.elements ?? []) {
    const r = el.textRun;
    if (!r?.content) continue;
    if (r.suggestedInsertionIds?.length) {
      pending++;
      continue;
    }
    if (r.suggestedDeletionIds?.length) pending++;
    text += r.content;
  }
  return { text: text.replace(/\u000b/g, '\n').replace(/[ \t]+\n/g, '\n').trim(), pending };
}

function bodies(doc: GoogleDocJson): StructuralElement[][] {
  const out: StructuralElement[][] = [];
  const walk = (tabs: Tab[] = []) => {
    for (const t of tabs) {
      if (t.documentTab?.body?.content) out.push(t.documentTab.body.content);
      walk(t.childTabs);
    }
  };
  walk(doc.tabs);
  if (!out.length && doc.body?.content) out.push(doc.body.content);
  return out;
}

export function parseGoogleDoc(preview: GoogleDocJson, inline?: GoogleDocJson): ParsedDoc {
  const paragraphs: DocParagraph[] = [];
  const keyed: Record<string, string> = {};
  const keyedPending: string[] = [];
  let pendingSuggestions = 0;

  // pending suggestions per keyed cell, from the inline response (same structure as the preview)
  const pendingCells = new Set<string>();
  const collect = (doc: GoogleDocJson | undefined, onCell: ((id: string, loc: 'it' | 'en', text: string, pending: number) => void) | null, onPara: ((p: DocParagraph) => void) | null) => {
    if (!doc) return;
    const visit = (els: StructuralElement[]) => {
      for (const el of els) {
        if (el.paragraph) {
          const { text, pending } = paraText(el.paragraph);
          onPara?.({ index: 0, style: el.paragraph.paragraphStyle?.namedStyleType ?? '', headingLevel: level(el.paragraph.paragraphStyle?.namedStyleType), text, suggestedText: text, hasPendingSuggestions: pending > 0 });
          if (!onPara) pendingSuggestions += pending;
        } else if (el.table) {
          const rows = (el.table.tableRows ?? []).map((r) =>
            (r.tableCells ?? []).map((c) => {
              const ps = (c.content ?? []).filter((x) => x.paragraph).map((x) => paraText(x.paragraph!));
              return { text: ps.map((p) => p.text).join('\n').trim(), pending: ps.reduce((n, p) => n + p.pending, 0) };
            }),
          );
          // the cells' paragraphs are part of the document text too (content hash)
          for (const c of (el.table.tableRows ?? []).flatMap((r) => r.tableCells ?? [])) visit(c.content ?? []);
          if (!rows.length || !onCell) continue;
          const head = rows[0].map((c) => c.text.trim().toLowerCase());
          const col = { id: head.indexOf('id'), it: head.findIndex((h) => /^(italiano|it)$/.test(h)), en: head.findIndex((h) => /^(english|inglese|en)$/.test(h)) };
          if (col.id < 0 || (col.it < 0 && col.en < 0)) continue;
          for (const row of rows.slice(1)) {
            const id = row[col.id]?.text.replace(/\s+/g, '');
            if (!id || !/^[@\w.-]+$/.test(id)) continue;
            for (const loc of ['it', 'en'] as const) if (col[loc] >= 0 && row[col[loc]]) onCell(id, loc, row[col[loc]].text, row[col[loc]].pending);
          }
        } else if (el.tableOfContents) {
          // the generated index repeats the headings: not copy, never synced
        }
      }
    };
    for (const b of bodies(doc)) visit(b);
  };

  collect(inline, (id, loc, _t, pending) => pending > 0 && pendingCells.add(`${loc}.${id}`), null);
  collect(
    preview,
    (id, loc, text) => {
      keyed[`${loc}.${id}`] = text;
      if (pendingCells.has(`${loc}.${id}`)) keyedPending.push(`${loc}.${id}`);
    },
    (p) => paragraphs.push({ ...p, index: paragraphs.length }),
  );
  return { paragraphs, keyed, keyedPending, pendingSuggestions, comments: 0 };
}
