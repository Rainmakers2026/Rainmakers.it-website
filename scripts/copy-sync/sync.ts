/**
 * Rainmakers — Google Docs live copy sync (docs/google-docs-copy-sync.md).
 *
 *   npx tsx scripts/copy-sync/sync.ts status
 *   npx tsx scripts/copy-sync/sync.ts audit   [--local | --docx <file> | --remote] [--out report.md]   read-only
 *   npx tsx scripts/copy-sync/sync.ts init    [--local | --docx <file> | --remote] [--write]            baseline
 *   npx tsx scripts/copy-sync/sync.ts diff    [--local | --docx <file> | --remote]                      dry run
 *   npx tsx scripts/copy-sync/sync.ts apply   [--local | --docx <file> | --remote] [--pr-body f.md]     writes
 *   npx tsx scripts/copy-sync/sync.ts check-remote                                                     cloud, cheap
 *   npx tsx scripts/copy-sync/sync.ts rollback --sync <id> [--write]
 *
 * Writes only: the allowlisted dictionary files (config.ts) and its own state in content/copy-sync/.
 * Never: the Google document (read-only scopes), components, CRM, legal texts, KPI, data files.
 * If the document cannot be read, nothing changes (the site keeps its last valid copy).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildCatalog, norm, type CatalogEntry } from './catalog';
import { LIMITS, MASTER_DOC_ID as REGISTERED_DOC_ID } from './config';
import { parseDocx, type DocParagraph } from './docx';
import { templateDocx } from './template';
import { bindUnits, computeChanges, computeKeyedChanges, contentHash, headingPaths, segments, type Change, type Issue, type Snapshot } from './mapping';
import { applyChanges } from './apply';
import { cloudAuthFromEnv, localExport, remoteMeta, remoteRead, RemoteError } from './remote';

const ROOT = process.env.COPY_SYNC_ROOT ?? process.cwd();
/** read-only check of another document (e.g. the new master before its approval): --doc <id> or COPY_SYNC_DOC_ID */
const argDoc = (() => {
  const i = process.argv.indexOf('--doc');
  return i >= 0 ? process.argv[i + 1] : undefined;
})();
const MASTER_DOC_ID = argDoc ?? process.env.COPY_SYNC_DOC_ID ?? REGISTERED_DOC_ID;
const MASTER_DOC_URL = `https://docs.google.com/document/d/${MASTER_DOC_ID}/edit`;
/** in GitHub Actions the logs of a public repository are public: print counts and ids, never texts */
const CI = process.env.GITHUB_ACTIONS === 'true';
const STATE = path.join(ROOT, 'content', 'copy-sync');
const SNAP = path.join(STATE, 'snapshot.json');
const HISTORY = path.join(STATE, 'history.jsonl');

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};

interface Loaded {
  paragraphs: DocParagraph[];
  keyed: Record<string, string>;
  keyedPending: string[];
  pendingSuggestions: number;
  comments: number;
  modifiedTime: string | null;
  md5: string | null;
  source: string;
}

async function loadDoc(): Promise<Loaded> {
  const file = opt('docx');
  if (file) {
    const d = parseDocx(fs.readFileSync(file));
    return { ...d, modifiedTime: opt('modified') ?? null, md5: null, source: `file ${path.basename(file)}` };
  }
  if (flag('remote')) {
    const { meta, token } = await remoteMeta(MASTER_DOC_ID, cloudAuthFromEnv());
    const d = await remoteRead(meta, token);
    return { ...d, modifiedTime: meta.modifiedTime, md5: meta.md5Checksum, source: 'Google Drive (service account)' };
  }
  // default: local reader (account tecnico di lettura)
  const { doc: d, meta } = localExport(MASTER_DOC_ID);
  return { ...d, modifiedTime: meta.modifiedTime ?? null, md5: meta.md5Checksum ?? null, source: 'Google Drive (lettore locale)' };
}

const readSnap = (): Snapshot | null => (fs.existsSync(SNAP) ? (JSON.parse(fs.readFileSync(SNAP, 'utf8')) as Snapshot) : null);
const writeSnap = (s: Snapshot) => {
  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(SNAP, JSON.stringify(s, null, 1) + '\n', 'utf8');
};

/** One run at a time on this machine (the cloud workflow has its own concurrency group). */
function lock(): () => void {
  const f = path.join(os.tmpdir(), 'rm-copy-sync.lock');
  try {
    const fd = fs.openSync(f, 'wx');
    fs.writeSync(fd, String(process.pid));
    fs.closeSync(fd);
  } catch {
    const age = Date.now() - fs.statSync(f).mtimeMs;
    if (age < 10 * 60_000) throw new Error('un’altra sincronizzazione è in corso (lock attivo)');
    fs.writeFileSync(f, String(process.pid)); // stale lock (> 10 min)
  }
  return () => fs.rmSync(f, { force: true });
}

const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1)}…` : s).replace(/\|/g, '\\|').replace(/\n/g, ' ⏎ ');

/** Token similarity, only to suggest a probable key in the audit (never to write). */
function similarity(a: string, b: string): number {
  const ta = new Set(norm(a).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
  const tb = new Set(norm(b).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / Math.max(ta.size, tb.size);
}

function audit(doc: Loaded, catalog: CatalogEntry[]): string {
  const units = bindUnits(doc.paragraphs, catalog);
  const paths = headingPaths(doc.paragraphs);
  const bound = new Set(units.map((u) => `${u.p}|${u.seg}`));
  const boundIds = new Set(units.flatMap((u) => u.ids));
  const editable = catalog.filter((e) => e.editable);
  const lines: string[] = [];
  const nonEmpty = doc.paragraphs.filter((p) => p.text).length;
  const withSugg = doc.paragraphs.filter((p) => p.hasPendingSuggestions);
  lines.push(
    `# Audit copy sync — ${new Date().toISOString().slice(0, 16)}Z`,
    '',
    `Documento: ${MASTER_DOC_URL} · fonte: ${doc.source} · ultima modifica: ${doc.modifiedTime ?? 'n/d'}`,
    '',
    '| Indicatore | Valore |',
    '|---|---|',
    `| Paragrafi non vuoti | ${nonEmpty} |`,
    `| Revisioni (suggerimenti) in sospeso | ${doc.pendingSuggestions} in ${withSugg.length} paragrafi |`,
    `| Commenti nel file | ${doc.comments} |`,
    `| Parti associate a una chiave del sito (testo identico) | ${units.length} (${units.filter((u) => u.ids.length > 1).length} ambigue) |`,
    `| Chiavi modificabili del sito | ${editable.length}, associate: ${[...boundIds].length} |`,
    '',
    '## Differenze iniziali (testo accettato del documento ≠ sito) — NON applicate',
    '',
    'Per ogni parte non associata: chiave più probabile per somiglianza (solo indicativa), testo del sito, testo del documento (senza suggerimenti) e testo con i suggerimenti accettati.',
    '',
    '| § | Lingua/pagina | Chiave probabile | Sito | Documento (accettato) | Documento (con suggerimenti) |',
    '|---|---|---|---|---|---|',
  );
  doc.paragraphs.forEach((p, pi) => {
    if (!p.text && !p.suggestedText) return;
    if (/^(pagina|page):/i.test(p.text) || p.headingLevel === -1) return;
    if (/\/(privacy|cookie)$/.test(paths[pi].h)) return; // legal pages: out of the sync (never written)
    const segs = segments(p.text);
    const sugg = segments(p.suggestedText);
    segs.forEach((s, si) => {
      if (bound.has(`${pi}|${si}`) || !s) return;
      const locale = paths[pi].locale;
      let best: CatalogEntry | null = null;
      let score = 0;
      for (const e of editable) {
        if (e.locale !== locale) continue;
        const sc = Math.max(similarity(s, e.text), similarity(sugg[si] ?? '', e.text));
        if (sc > score) [best, score] = [e, sc];
      }
      if (!best || score < 0.45) return; // not site copy we can recognise (labels, notes, data texts)
      if (norm(sugg[si] ?? '') === norm(best.text)) {
        lines.push(`| ${pi} | ${paths[pi].h} | \`${best.id}\` | ${clip(best.text)} | ${clip(s)} | = sito (suggerimenti da accettare) |`);
      } else lines.push(`| ${pi} | ${paths[pi].h} | \`${best.id}\` | ${clip(best.text)} | ${clip(s)} | ${clip(sugg[si] ?? '')} |`);
    });
  });
  const missing = editable.filter((e) => !boundIds.has(e.id) && e.text.length > 3);
  lines.push('', `## Chiavi del sito senza corrispondenza esatta nel documento: ${missing.length}`, '');
  for (const e of missing.slice(0, 400)) lines.push(`- \`${e.id}\` — ${clip(e.text, 120)}`);
  return lines.join('\n') + '\n';
}

function prBody(doc: Loaded, applied: Change[], issues: Issue[], conflicts: { change: Change; reason: string }[], syncId: string): string {
  const out = [
    `## Aggiornamento copy dal documento master`,
    '',
    `- Documento: ${MASTER_DOC_URL}`,
    `- Ultima modifica del documento: ${doc.modifiedTime ?? 'n/d'}`,
    `- Sincronizzazione: \`${syncId}\``,
    `- Preview: _in arrivo (commento del workflow)_`,
    `- Test: _vedi i controlli della PR_`,
    '',
    '| Sezione | Lingua | Chiave | Testo precedente | Nuovo testo |',
    '|---|---|---|---|---|',
    ...applied.map((c) => `| ${c.section} | ${c.locale.toUpperCase()} | \`${c.id}\` | ${clip(c.oldText, 300)} | ${clip(c.newText, 300)} |`),
  ];
  const warn = [...issues.map((i) => `- ${i.kind}: ${i.detail}`), ...conflicts.map((c) => `- conflitto: \`${c.change.id}\` — ${c.reason}`)];
  if (warn.length) out.push('', '### Da verificare (non applicato)', '', ...warn);
  out.push('', 'Approva facendo **Merge** di questa PR (anche da smartphone). Nessun merge automatico; la pubblicazione in Production segue la procedura di rilascio esistente.');
  return out.join('\n') + '\n';
}

async function main() {
  const catalog = buildCatalog();
  if (cmd === 'status') {
    const s = readSnap();
    const hist = fs.existsSync(HISTORY) ? fs.readFileSync(HISTORY, 'utf8').trim().split('\n').filter(Boolean) : [];
    console.log(
      JSON.stringify(
        {
          snapshot: s ? { format: s.keyed ? 'keyed' : 'free-form', approvedAt: s.approvedAt, docModifiedTime: s.docModifiedTime, paragraphs: s.paragraphs.length, mappedTexts: s.keyed ? Object.keys(s.keyed).length : s.units.length, contentHash: s.contentHash.slice(0, 12) } : null,
          syncs: hist.length,
          last: hist.length ? JSON.parse(hist[hist.length - 1]) : null,
          editableKeys: catalog.filter((e) => e.editable).length,
        },
        null,
        1,
      ),
    );
    return;
  }
  if (cmd === 'rollback') {
    const id = opt('sync');
    const rec = fs.existsSync(HISTORY)
      ? fs.readFileSync(HISTORY, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((r: { syncId: string }) => r.syncId === id)
      : null;
    if (!rec) throw new Error(`sincronizzazione ${id} non trovata in history.jsonl`);
    const reverse: Change[] = (rec.changes as Change[]).map((c) => ({ ...c, oldText: c.newText, newText: c.oldText }));
    const r = applyChanges(ROOT, reverse, { write: flag('write') });
    console.log(JSON.stringify({ rollback: id, write: flag('write'), restored: r.applied.map((c) => c.id), conflicts: r.conflicts.map((c) => `${c.change.id}: ${c.reason}`) }, null, 1));
    if (flag('write') && r.applied.length)
      fs.appendFileSync(HISTORY, JSON.stringify({ syncId: `rollback-${id}-${Date.now()}`, at: new Date().toISOString(), rollbackOf: id, changes: r.applied }) + '\n');
    return;
  }
  if (cmd === 'check-remote') {
    const { meta } = await remoteMeta(MASTER_DOC_ID, cloudAuthFromEnv());
    const s = readSnap();
    const changed = !s || meta.modifiedTime !== s.docModifiedTime || (meta.md5Checksum !== null && meta.md5Checksum !== s.docMd5);
    console.log(JSON.stringify({ modifiedTime: meta.modifiedTime, changed }));
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
    return;
  }

  if (cmd === 'template') {
    const out = opt('out');
    if (!out) throw new Error('--out <file.docx> obbligatorio');
    const buf = templateDocx(catalog, new Date().toISOString().slice(0, 10));
    fs.writeFileSync(out, buf);
    console.log(JSON.stringify({ out, rows: catalog.filter((e) => e.editable && e.locale === 'it').length, bytes: buf.length }));
    return;
  }

  const unlock = lock();
  try {
    const doc = await loadDoc();
    if (doc.paragraphs.filter((p) => p.text).length < 20) throw new RemoteError('documento vuoto o letto in modo incompleto: nessuna modifica', 'format');

    if (cmd === 'audit') {
      const md = audit(doc, catalog);
      const out = opt('out');
      if (out) fs.writeFileSync(out, md, 'utf8');
      else console.log(md);
      return;
    }
    const isKeyed = Object.keys(doc.keyed).length > 0;
    const keyedSite = () => Object.fromEntries(catalog.filter((e) => e.editable).map((e) => [e.id, e.text]));
    if (cmd === 'init') {
      const paths = headingPaths(doc.paragraphs);
      // keyed format: the approved state is the document as read (differences with the site are reported, not applied)
      const site = keyedSite();
      // only the site's own IDs, never other text of the document (the snapshot is committed to a public repository)
      const keyed = isKeyed ? Object.fromEntries(Object.entries(doc.keyed).filter(([id]) => id in site)) : undefined;
      const diffs = isKeyed ? Object.entries(doc.keyed).filter(([id, v]) => id in site && site[id] !== v).map(([id]) => id) : [];
      const snap: Snapshot = {
        version: 1,
        docId: MASTER_DOC_ID,
        docModifiedTime: doc.modifiedTime,
        docMd5: doc.md5,
        contentHash: contentHash(doc.paragraphs),
        approvedAt: new Date().toISOString(),
        // keyed format: no document paragraphs in the snapshot (public repository; the hash is enough)
        paragraphs: isKeyed ? [] : doc.paragraphs.map((p, i) => ({ h: paths[i].h, text: p.text })),
        units: isKeyed ? [] : bindUnits(doc.paragraphs, catalog),
        ...(keyed ? { keyed } : {}),
      };
      console.log(
        JSON.stringify({
          write: flag('write'),
          format: isKeyed ? 'keyed' : 'free-form',
          paragraphs: snap.paragraphs.length,
          units: isKeyed ? Object.keys(doc.keyed).length : snap.units.length,
          ambiguous: snap.units.filter((u) => u.ids.length > 1).length,
          pendingSuggestions: doc.pendingSuggestions,
          ...(isKeyed ? { differentFromSite: diffs, unknownIds: Object.keys(doc.keyed).filter((id) => !(id in site)) } : {}),
        }),
      );
      if (flag('write') && diffs.length && !flag('accept-differences'))
        throw new Error(`${diffs.length} testi del documento diversi dal sito: baseline non salvata (decidere prima le differenze, poi eventualmente --accept-differences)`);
      if (flag('write')) writeSnap(snap);
      return;
    }
    if (cmd === 'diff' || cmd === 'apply') {
      const snap = readSnap();
      if (!snap) throw new Error('nessuno snapshot approvato: eseguire prima "init --write" (dopo l’audit)');
      if (contentHash(doc.paragraphs) === snap.contentHash) {
        console.log(JSON.stringify({ changed: false, reason: 'documento invariato rispetto allo snapshot' }));
        if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'applied=0\n');
        return;
      }
      if (isKeyed !== Boolean(snap.keyed)) throw new Error('il formato del documento è cambiato rispetto allo snapshot: rifare audit e init');
      let changes: Change[];
      let issues: Issue[];
      let held: Set<number | string>;
      let free: ReturnType<typeof computeChanges> | null = null;
      if (isKeyed) {
        const k = computeKeyedChanges(snap.keyed ?? {}, doc.keyed, catalog, LIMITS);
        [changes, issues, held] = [k.changes, k.issues, k.heldBack];
      } else {
        free = computeChanges(snap, doc.paragraphs, catalog, LIMITS);
        [changes, issues, held] = [free.changes, free.issues, free.heldBack];
      }
      if (isKeyed && doc.keyedPending.length) issues.push({ kind: 'structure', detail: `${doc.keyedPending.length} celle con suggerimenti in sospeso: pubblicato solo il testo accettato (${doc.keyedPending.slice(0, 8).join(', ')})` });
      if (changes.length > LIMITS.maxChangesPerRun) throw new Error(`${changes.length} modifiche in una volta (> ${LIMITS.maxChangesPerRun}): fermato per sicurezza, serve una verifica manuale`);
      const res = applyChanges(ROOT, changes, { write: cmd === 'apply' });
      const syncId = `sync-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 13)}`;
      console.log(
        JSON.stringify(
          {
            cmd,
            syncId,
            format: isKeyed ? 'keyed' : 'free-form',
            source: doc.source,
            docModifiedTime: doc.modifiedTime,
            applied: res.applied.map((c) => (CI ? c.id : { id: c.id, old: clip(c.oldText, 80), new: clip(c.newText, 80) })),
            conflicts: res.conflicts.map((c) => (CI ? c.change.id : `${c.change.id}: ${c.reason}`)),
            issues: issues.map((i) => (CI ? `${i.kind}${i.id ? ` ${i.id}` : ''}` : `${i.kind}: ${i.detail}`)),
            files: res.files,
          },
          null,
          1,
        ),
      );
      if (cmd === 'apply') {
        const updated = catalog.map((e) => {
          const c = res.applied.find((x) => x.id === e.id);
          return c ? { ...e, text: c.newText } : e;
        });
        let paragraphs = snap.paragraphs;
        let units = snap.units;
        let keyed = snap.keyed;
        if (isKeyed) {
          const siteNow = keyedSite();
          // approved state = the document, except the cells NOT applied (kept as before, so the next run reports them again)
          const notApplied = new Set<string>([...(held as Set<string>), ...res.conflicts.map((c) => c.change.id)]);
          keyed = Object.fromEntries(
            Object.entries(doc.keyed)
              // known IDs, plus rows added for a new site text that already matches it (new keys added by a developer)
              .filter(([id, v]) => (snap.keyed && id in snap.keyed) || siteNow[id] === v)
              .map(([id, v]): [string, string] => [id, notApplied.has(id) ? snap.keyed![id] : v]),
          );
          paragraphs = [];
        } else if (free) {
          const notApplied = new Set<number>([...(held as Set<number>), ...res.conflicts.map((c) => c.change.docParagraph)]);
          paragraphs = free.newSnapParagraphs.map((p, i) => {
            const o = free!.newToOld.get(i);
            return notApplied.has(i) && o !== undefined ? { ...p, text: snap.paragraphs[o].text } : p;
          });
          units = bindUnits(paragraphs.map((p, i) => ({ ...doc.paragraphs[i], text: p.text })), updated);
        }
        // a held-back change must be detected again: the stored hash is that of the approved state, not of the doc
        const anyHeld = held.size > 0 || res.conflicts.length > 0;
        writeSnap({
          version: 1,
          docId: MASTER_DOC_ID,
          docModifiedTime: doc.modifiedTime,
          docMd5: doc.md5,
          contentHash: anyHeld ? `held-${contentHash(doc.paragraphs)}` : contentHash(doc.paragraphs),
          approvedAt: new Date().toISOString(),
          paragraphs,
          units,
          ...(keyed ? { keyed } : {}),
        });
        if (res.applied.length) fs.appendFileSync(HISTORY, JSON.stringify({ syncId, at: new Date().toISOString(), docModifiedTime: doc.modifiedTime, changes: res.applied }) + '\n');
        const body = opt('pr-body');
        if (body) fs.writeFileSync(body, prBody(doc, res.applied, issues, res.conflicts, syncId), 'utf8');
        if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `applied=${res.applied.length}\nsync_id=${syncId}\n`);
      }
    }
  } finally {
    unlock();
  }
}

main().catch((e) => {
  const kind = e instanceof RemoteError ? e.kind : 'error';
  console.error(`[copy-sync] ${kind}: ${(e as Error).message}`);
  // unreachable / temporary: the site keeps its last valid copy and the next run retries (no failure spam)
  process.exit(kind === 'unreachable' ? 0 : kind === 'auth' || kind === 'permission' || kind === 'not_found' ? 3 : 1);
});
