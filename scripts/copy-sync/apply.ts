/**
 * Writes approved text changes into the dictionary sources (content/it|en/<section>.ts), nothing else.
 * A change is applied only when the CURRENT site value appears as exactly one string literal in an allowlisted file;
 * otherwise it is a conflict (the site was edited meanwhile, or the same text appears twice) and nothing is written.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_FILES } from './config';
import type { Change } from './mapping';

interface Literal {
  start: number;
  end: number;
  value: string;
}

/** String literals of a TS source ('…', "…", `…` without ${}), skipping comments. */
export function literals(src: string): Literal[] {
  const out: Literal[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) break;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i + 2);
      if (i < 0) break;
      i += 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      const start = i;
      let value = '';
      let template = false;
      i++;
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') {
          const n = src[i + 1];
          const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', b: '\b', f: '\f', v: '\v' };
          if (n === 'u') {
            const m = /^u\{([0-9a-fA-F]+)\}|^u([0-9a-fA-F]{4})/.exec(src.slice(i + 1));
            if (m) {
              value += String.fromCodePoint(parseInt(m[1] ?? m[2], 16));
              i += 1 + m[0].length;
              continue;
            }
          }
          if (n === '\n') {
            i += 2;
            continue;
          }
          value += map[n] ?? n;
          i += 2;
          continue;
        }
        if (c === '`' && src[i] === '$' && src[i + 1] === '{') template = true;
        value += src[i++];
      }
      i++;
      if (!template) out.push({ start, end: i, value });
      continue;
    }
    i++;
  }
  return out;
}

/** Same quoting style as the content files: single quotes, typographic apostrophes untouched. */
export function encode(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n')}'`;
}

export interface ApplyResult {
  applied: Change[];
  conflicts: { change: Change; reason: string }[];
  files: string[];
}

export function applyChanges(root: string, changes: Change[], opts: { write: boolean }): ApplyResult {
  const res: ApplyResult = { applied: [], conflicts: [], files: [] };
  const byFile = new Map<string, Change[]>();
  for (const ch of changes) {
    const rel = ch.file;
    if (!ALLOWED_FILES.test(rel)) {
      res.conflicts.push({ change: ch, reason: `file non autorizzato: ${rel}` });
      continue;
    }
    byFile.set(rel, [...(byFile.get(rel) ?? []), ch]);
  }
  for (const [rel, list] of byFile) {
    const abs = path.join(root, rel);
    let src = fs.readFileSync(abs, 'utf8');
    let touched = false;
    for (const ch of list) {
      const hits = literals(src).filter((l) => l.value === ch.oldText);
      if (hits.length !== 1) {
        res.conflicts.push({ change: ch, reason: hits.length ? `testo presente ${hits.length} volte in ${rel}` : `testo attuale non trovato in ${rel} (modificato nel frattempo?)` });
        continue;
      }
      const h = hits[0];
      src = src.slice(0, h.start) + encode(ch.newText) + src.slice(h.end);
      // verify: the new literal decodes back to the new text
      if (!literals(src).some((l) => l.value === ch.newText)) throw new Error(`copy-sync: verifica fallita per ${ch.id}`);
      res.applied.push(ch);
      touched = true;
    }
    if (touched) {
      res.files.push(rel);
      if (opts.write) fs.writeFileSync(abs, src, 'utf8');
    }
  }
  return res;
}
