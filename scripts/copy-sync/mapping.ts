/**
 * Document ↔ site mapping (docs/google-docs-copy-sync.md §Mappatura).
 *
 * Unit of mapping = one segment of one document paragraph. A paragraph such as
 *   "[Pulsante] Scopri il profilo"   or   "StartuParty — Occasioni di incontro per l’ecosistema"
 * is cleaned of its "[label]" prefix and split on " — " into segments; a segment (or one line of a multi-line site
 * string) is bound to the site key whose text is IDENTICAL (normalised) in the same language. Bindings are stored in the
 * approved snapshot (content/copy-sync/snapshot.json) with the key ids — stable ids of the content model.
 *
 * At each sync the new document is aligned with the snapshot paragraphs (longest common subsequence on the
 * normalised text, inside the same heading path): unchanged paragraphs are anchors, and a changed paragraph sitting
 * between the same anchors inherits the binding of the old one. Anything ambiguous (a paragraph split or merged, a
 * different number of segments, a text shared by several keys, a key with no counterpart) is reported, never applied.
 */
import { createHash } from 'node:crypto';
import type { DocParagraph } from './docx';
import { norm, type CatalogEntry } from './catalog';

export interface Unit {
  /** index of the paragraph in the snapshot */
  p: number;
  /** segment of the paragraph (split on " — ") */
  seg: number;
  /** line of a multi-line site string (undefined = the whole string) */
  line?: number;
  /** key ids with this exact text (more than one = ambiguous: never written) */
  ids: string[];
  text: string;
}

export interface SnapshotParagraph {
  h: string; // heading path, e.g. "it > Pagina: Home (/it) > Contenuto della pagina"
  text: string;
}

export interface Snapshot {
  version: 1;
  docId: string;
  docModifiedTime: string | null;
  docMd5: string | null;
  contentHash: string;
  approvedAt: string;
  paragraphs: SnapshotParagraph[];
  units: Unit[];
  /** keyed master format: `<locale>.<id>` → approved text (absent for the free-form document) */
  keyed?: Record<string, string>;
}

const LABEL = /^\[[^\]]{1,40}\]\s*/;
export const segments = (text: string) => text.replace(LABEL, '').split(/\s+—\s+/).map((s) => s.trim());

/**
 * Structural context of every paragraph: language + page. The document switches to English at the heading
 * "Versione inglese (English)" and to a new page at each "Pagina: …" heading. Other headings are site copy themselves
 * (the hero title is a Heading2), so their text is never part of the context: editing a title does not move its section.
 */
export function headingPaths(paragraphs: Pick<DocParagraph, 'headingLevel' | 'text'>[]): { locale: 'it' | 'en'; h: string }[] {
  let locale: 'it' | 'en' = 'it';
  let page = '';
  return paragraphs.map((p) => {
    if (p.headingLevel !== 0 && /versione inglese|english version|\(english\)/i.test(p.text)) locale = 'en';
    const pm = p.headingLevel !== 0 ? /^(?:pagina|page):\s*.*?\((\/[^)]*)\)/i.exec(p.text) : null;
    if (pm) page = pm[1].replace(/^\/(it|en)/, '') || '/';
    return { locale, h: `${locale} > ${page || '-'}` };
  });
}

export const contentHash = (paragraphs: { text: string }[]) =>
  createHash('sha256').update(paragraphs.map((p) => p.text).join('\n')).digest('hex');

/** Builds the bindings of a document against the current site text (exact normalised match, same language). */
export function bindUnits(paragraphs: DocParagraph[], catalog: CatalogEntry[]): Unit[] {
  const paths = headingPaths(paragraphs);
  const index = new Map<string, { id: string; line?: number }[]>();
  const add = (k: string, v: { id: string; line?: number }) => k && index.set(k, [...(index.get(k) ?? []), v]);
  for (const e of catalog) {
    if (!e.editable) continue;
    add(`${e.locale}|${norm(e.text)}`, { id: e.id });
    const lines = e.text.split('\n');
    if (lines.length > 1) lines.forEach((l, i) => add(`${e.locale}|${norm(l)}`, { id: e.id, line: i }));
  }
  const units: Unit[] = [];
  paragraphs.forEach((p, pi) => {
    if (!p.text) return;
    segments(p.text).forEach((s, seg) => {
      const hits = index.get(`${paths[pi].locale}|${norm(s)}`);
      if (!hits?.length) return;
      const line = hits.every((x) => x.line === hits[0].line) ? hits[0].line : undefined;
      units.push({ p: pi, seg, ...(line !== undefined ? { line } : {}), ids: [...new Set(hits.map((x) => x.id))], text: s });
    });
  });
  return units;
}

/** LCS alignment of two paragraph lists → pairs old index → new index (unchanged and positionally changed). */
export function align(oldP: SnapshotParagraph[], newP: SnapshotParagraph[]): { equal: Map<number, number>; changed: Map<number, number>; removed: number[]; added: number[] } {
  const a = oldP.map((p) => `${p.h}|${norm(p.text)}`);
  const b = newP.map((p) => `${p.h}|${norm(p.text)}`);
  const n = a.length;
  const m = b.length;
  // LCS table on Uint16 rows (documents of a few thousand paragraphs)
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const equal = new Map<number, number>();
  const changed = new Map<number, number>();
  const removed: number[] = [];
  const added: number[] = [];
  let i = 0;
  let j = 0;
  let gapA: number[] = [];
  let gapB: number[] = [];
  const flush = () => {
    // a gap between two anchors: pair 1:1 only paragraphs of the same heading path, in order, when the counts agree
    const byH = (xs: number[], list: SnapshotParagraph[]) => {
      const g = new Map<string, number[]>();
      for (const x of xs) g.set(list[x].h, [...(g.get(list[x].h) ?? []), x]);
      return g;
    };
    const ga = byH(gapA, oldP);
    const gb = byH(gapB, newP);
    const pairedA = new Set<number>();
    const pairedB = new Set<number>();
    for (const [h, xs] of ga) {
      const ys = gb.get(h);
      if (ys && ys.length === xs.length) xs.forEach((x, k) => (changed.set(x, ys[k]), pairedA.add(x), pairedB.add(ys[k])));
    }
    removed.push(...gapA.filter((x) => !pairedA.has(x)));
    added.push(...gapB.filter((y) => !pairedB.has(y)));
    gapA = [];
    gapB = [];
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      flush();
      equal.set(i, j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) gapA.push(i++);
    else gapB.push(j++);
  }
  while (i < n) gapA.push(i++);
  while (j < m) gapB.push(j++);
  flush();
  return { equal, changed, removed, added };
}

export interface Change {
  id: string;
  locale: 'it' | 'en';
  section: string;
  file: string;
  oldText: string; // current site value
  newText: string;
  docParagraph: number;
}

export interface Issue {
  kind: 'ambiguous' | 'unmapped' | 'removed' | 'empty' | 'denied' | 'shrunk' | 'structure' | 'translation';
  detail: string;
  id?: string;
}

/** Changes between the approved snapshot and the new document, by key, with everything that needs a human. */
export function computeChanges(
  snap: Snapshot,
  newParagraphs: DocParagraph[],
  catalog: CatalogEntry[],
  opts: { minLengthRatio: number },
): { changes: Change[]; issues: Issue[]; newSnapParagraphs: SnapshotParagraph[]; newToOld: Map<number, number>; heldBack: Set<number> } {
  const paths = headingPaths(newParagraphs);
  const newSnapParagraphs: SnapshotParagraph[] = newParagraphs.map((p, k) => ({ h: paths[k].h, text: p.text }));
  const { changed, removed, added } = align(snap.paragraphs, newSnapParagraphs);
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const unitsByP = new Map<number, Unit[]>();
  for (const u of snap.units) unitsByP.set(u.p, [...(unitsByP.get(u.p) ?? []), u]);
  const changes = new Map<string, Change>();
  const issues: Issue[] = [];
  const heldBack = new Set<number>(); // new paragraphs with a change that needs a human
  const newToOld = new Map<number, number>();
  for (const [o, n] of changed) newToOld.set(n, o);

  for (const [oldIdx, newIdx] of changed) {
    const units = unitsByP.get(oldIdx);
    const newText = newSnapParagraphs[newIdx].text;
    if (!units?.length) {
      issues.push({ kind: 'unmapped', detail: `§${newIdx} "${newText.slice(0, 80)}" — testo non associato a una chiave del sito` });
      continue;
    }
    const oldSegs = segments(snap.paragraphs[oldIdx].text);
    const newSegs = segments(newText);
    if (oldSegs.length !== newSegs.length) {
      issues.push({ kind: 'structure', detail: `§${newIdx} "${newText.slice(0, 80)}" — numero di parti cambiato (${oldSegs.length} → ${newSegs.length})` });
      heldBack.add(newIdx);
      continue;
    }
    for (const u of units) {
      const seg = newSegs[u.seg];
      if (norm(seg) === norm(u.text)) continue;
      if (u.ids.length !== 1) {
        issues.push({ kind: 'ambiguous', detail: `§${newIdx} "${seg.slice(0, 80)}" — stesso testo in più chiavi (${u.ids.join(', ')})` });
        heldBack.add(newIdx);
        continue;
      }
      const id = u.ids[0];
      const entry = byId.get(id);
      if (!entry || !entry.editable) {
        issues.push({ kind: 'denied', id, detail: `${id} — chiave fuori dalla allowlist o non più presente` });
        heldBack.add(newIdx);
        continue;
      }
      if (!seg.trim()) {
        issues.push({ kind: 'empty', id, detail: `${id} — il nuovo testo è vuoto: ignorato` });
        heldBack.add(newIdx);
        continue;
      }
      if (seg.length < u.text.length * opts.minLengthRatio) {
        issues.push({ kind: 'shrunk', id, detail: `${id} — il testo passa da ${u.text.length} a ${seg.length} caratteri: serve una verifica` });
        heldBack.add(newIdx);
        continue;
      }
      const prev = changes.get(id);
      const base = prev ? prev.newText : entry.text;
      let value = seg;
      if (u.line !== undefined) {
        const lines = base.split('\n');
        lines[u.line] = seg;
        value = lines.join('\n');
      }
      changes.set(id, { id, locale: entry.locale, section: entry.section, file: entry.file, oldText: entry.text, newText: value, docParagraph: newIdx });
    }
  }
  for (const x of removed) if (unitsByP.has(x)) issues.push({ kind: 'removed', detail: `§${x} "${snap.paragraphs[x].text.slice(0, 80)}" — paragrafo associato rimosso o spostato: il sito resta invariato` });
  for (const y of added) if (newSnapParagraphs[y].text) issues.push({ kind: 'unmapped', detail: `§${y} "${newSnapParagraphs[y].text.slice(0, 80)}" — testo nuovo senza associazione` });

  // translations: an Italian change without the English counterpart (and vice versa) is flagged, never invented
  const list = [...changes.values()];
  for (const c of list) {
    const other = `${c.locale === 'it' ? 'en' : 'it'}${c.id.slice(2)}`;
    if (byId.has(other) && !changes.has(other))
      issues.push({ kind: 'translation', id: other, detail: `${c.id} cambiato, ${other} no: aggiornare anche la versione ${c.locale === 'it' ? 'inglese' : 'italiana'} nel documento` });
  }
  return { changes: list, issues, newSnapParagraphs, newToOld, heldBack };
}

/**
 * Keyed master format (proposed): tables "ID | Italiano | English", one row per site text. The ID cell is the
 * persistent identifier, so a row can move anywhere in the document. A change = a cell whose accepted text differs from
 * the approved snapshot; it is written only if the site still has the snapshot value (otherwise: conflict).
 */
export function computeKeyedChanges(
  snapKeyed: Record<string, string>,
  docKeyed: Record<string, string>,
  catalog: CatalogEntry[],
  opts: { minLengthRatio: number },
): { changes: Change[]; issues: Issue[]; heldBack: Set<string> } {
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const changes: Change[] = [];
  const issues: Issue[] = [];
  const heldBack = new Set<string>();
  for (const [id, value] of Object.entries(docKeyed)) {
    const before = snapKeyed[id];
    if (before === undefined) {
      if (byId.get(id)?.text === value) continue; // row added for a new site text, already identical: adopted silently
      issues.push({ kind: 'unmapped', id, detail: `${id} — riga senza corrispondenza nello snapshot approvato (ID nuovo o modificato)` });
      continue;
    }
    if (value === before) continue;
    const entry = byId.get(id);
    const hold = (kind: Issue['kind'], detail: string) => (issues.push({ kind, id, detail }), heldBack.add(id));
    if (!entry || !entry.editable) hold('denied', `${id} — chiave fuori dalla allowlist o non più presente nel sito`);
    else if (!value.trim()) hold('empty', `${id} — il nuovo testo è vuoto: ignorato`);
    else if (value.length < before.length * opts.minLengthRatio) hold('shrunk', `${id} — il testo passa da ${before.length} a ${value.length} caratteri: serve una verifica`);
    else if (entry.text !== before) hold('ambiguous', `${id} — il testo del sito è cambiato dopo l’ultimo snapshot: conflitto, nessuna sovrascrittura`);
    else changes.push({ id, locale: entry.locale, section: entry.section, file: entry.file, oldText: entry.text, newText: value, docParagraph: -1 });
  }
  for (const id of Object.keys(snapKeyed)) if (!(id in docKeyed)) issues.push({ kind: 'removed', id, detail: `${id} — riga rimossa dal documento: il sito resta invariato` });
  const changed = new Set(changes.map((c) => c.id));
  for (const c of changes) {
    const other = `${c.locale === 'it' ? 'en' : 'it'}${c.id.slice(2)}`;
    if (byId.has(other) && !changed.has(other))
      issues.push({ kind: 'translation', id: other, detail: `${c.id} cambiato, ${other} no: aggiornare anche la colonna ${c.locale === 'it' ? 'English' : 'Italiano'}` });
  }
  return { changes, issues, heldBack };
}
