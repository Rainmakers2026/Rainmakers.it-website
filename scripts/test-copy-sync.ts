/**
 * Google Docs live copy sync — local tests on synthetic fixtures (no network, no Google account, no real files).
 * Run: npm run test:copy-sync
 */
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildDocx, parseDocx, type DocBlock } from './copy-sync/docx';
import { buildCatalog } from './copy-sync/catalog';
import { bindUnits, computeChanges, computeKeyedChanges, contentHash, headingPaths, type Snapshot } from './copy-sync/mapping';
import { applyChanges, encode, literals } from './copy-sync/apply';
import { remoteDownload, remoteMeta, remoteRead, RemoteError } from './copy-sync/remote';
import { parseGoogleDoc, type GoogleDocJson } from './copy-sync/gdoc';
import { templateDocx } from './copy-sync/template';
import { LIMITS } from './copy-sync/config';

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    console.error(`  FAIL ${name}`);
    throw e;
  }
}

// ── fixture site: two dictionaries + one data file, written to a temp root ──
const IT = { hero: { title: 'Salvare la nostra', lead: 'Rainmakers catalizza l’azione.\nTutti insieme.', cta: 'Inizia con noi' }, faq: { items: [{ q: 'Chi siete?', a: 'Una rete di imprenditori.' }] }, legal: { privacy: 'Testo privacy' } };
const EN = { hero: { title: 'Saving our', lead: 'Rainmakers catalyses the work.\nAll together.', cta: 'Get started' }, faq: { items: [{ q: 'Who are you?', a: 'A network of entrepreneurs.' }] }, legal: { privacy: 'Privacy text' } };
const DATA = { tribe: [{ slug: 'acme', summary: { it: 'Una startup di prova.', en: 'A test startup.' } }] };

function siteRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-copy-sync-'));
  const write = (rel: string, body: string) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body, 'utf8');
  };
  for (const [loc, d] of [['it', IT], ['en', EN]] as const) {
    write(`content/${loc}/hero.ts`, `export const hero = {\n  // a comment with 'quotes'\n  title: ${encode(d.hero.title)},\n  lead: ${encode(d.hero.lead)},\n  cta: ${encode(d.hero.cta)},\n};\n`);
    write(`content/${loc}/faq.ts`, `export const faq = { items: [{ q: ${encode(d.faq.items[0].q)}, a: ${encode(d.faq.items[0].a)} }] };\n`);
    write(`content/${loc}/legal.ts`, `export const legal = { privacy: ${encode(d.legal.privacy)} };\n`);
  }
  write('content/data/tribe.ts', `const s = (it: string, en: string) => ({ it, en });\nexport const tribe = [{ slug: 'acme', summary: s(${encode(DATA.tribe[0].summary.it)}, ${encode(DATA.tribe[0].summary.en)}) }];\n`);
  return root;
}
const catalog = () => buildCatalog({ it: IT, en: EN }, DATA);

// ── keyed (proposed) master document ──
const keyedDoc = (over: Record<string, string | { text: string; ins?: string; del?: string }> = {}, extra: DocBlock[] = [], comments?: string[]) => {
  const row = (id: string, it: string, en: string) => [id, over[`it.${id}`] ?? it, over[`en.${id}`] ?? en];
  return parseDocx(
    buildDocx(
      [
        { kind: 'p', style: 'Title', text: 'Copy del sito' },
        {
          kind: 'table',
          header: ['ID', 'Italiano', 'English'],
          rows: [row('hero.title', IT.hero.title, EN.hero.title), row('hero.lead', IT.hero.lead, EN.hero.lead), row('hero.cta', IT.hero.cta, EN.hero.cta), row('faq.items.0.a', IT.faq.items[0].a, EN.faq.items[0].a), row('@tribe.acme.summary', DATA.tribe[0].summary.it, DATA.tribe[0].summary.en)],
        },
        ...extra,
      ],
      { comments },
    ),
  );
};
const baseKeyed = keyedDoc().keyed;

// ── free-form document (structure of the current master) ──
const freeDoc = (lead = 'Rainmakers catalizza l’azione.', cta = '[Pulsante] Inizia con noi', extra: DocBlock[] = []) =>
  parseDocx(
    buildDocx([
      { kind: 'p', style: 'Title', text: 'Copy completo del sito' },
      { kind: 'p', style: 'Heading2', text: 'Pagina: Home (/it)' },
      { kind: 'p', style: 'Heading2', text: 'Salvare la nostra' },
      { kind: 'p', text: lead },
      { kind: 'p', text: 'Tutti insieme.' },
      { kind: 'p', text: cta },
      ...extra,
      { kind: 'p', style: 'Heading3', text: 'FAQ' },
      { kind: 'p', text: 'Chi siete? — Una rete di imprenditori.' },
    ]),
  );
function freeSnapshot(): Snapshot {
  const d = freeDoc();
  const paths = headingPaths(d.paragraphs);
  return { version: 1, docId: 'x', docModifiedTime: null, docMd5: null, contentHash: contentHash(d.paragraphs), approvedAt: '', paragraphs: d.paragraphs.map((p, i) => ({ h: paths[i].h, text: p.text })), units: bindUnits(d.paragraphs, catalog()) };
}

async function main() {
  console.log('copy-sync');

  await test('docx round trip: keyed tables, line breaks, typographic quotes', () => {
    assert.equal(baseKeyed['it.hero.lead'], IT.hero.lead);
    assert.equal(baseKeyed['en.@tribe.acme.summary'], 'A test startup.');
    assert.equal(Object.keys(baseKeyed).length, 10);
  });

  await test('1. documento invariato → nessuna modifica', () => {
    const r = computeKeyedChanges(baseKeyed, keyedDoc().keyed, catalog(), LIMITS);
    assert.equal(r.changes.length, 0);
    const f = computeChanges(freeSnapshot(), freeDoc().paragraphs, catalog(), LIMITS);
    assert.equal(f.changes.length, 0);
  });

  await test('2. modifica di un titolo (IT + EN) → scritta nel file giusto', () => {
    const root = siteRoot();
    const r = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.hero.title': 'Salvare la Nazione', 'en.hero.title': 'Saving the country' }).keyed, catalog(), LIMITS);
    assert.deepEqual(r.changes.map((c) => c.id).sort(), ['en.hero.title', 'it.hero.title']);
    assert.equal(r.issues.filter((i) => i.kind === 'translation').length, 0);
    const a = applyChanges(root, r.changes, { write: true });
    assert.equal(a.applied.length, 2);
    const src = fs.readFileSync(path.join(root, 'content/it/hero.ts'), 'utf8');
    assert.ok(src.includes("title: 'Salvare la Nazione'"));
    assert.ok(src.includes("// a comment with 'quotes'"), 'comments untouched');
  });

  await test('3. modifica di un paragrafo (documento libero, allineamento sullo snapshot)', () => {
    const r = computeChanges(freeSnapshot(), freeDoc('Rainmakers unisce chi fa innovazione.').paragraphs, catalog(), LIMITS);
    assert.equal(r.changes.length, 1);
    assert.equal(r.changes[0].id, 'it.hero.lead');
    assert.equal(r.changes[0].newText, 'Rainmakers unisce chi fa innovazione.\nTutti insieme.', 'only line 0 of the multi-line string');
  });

  await test('4. modifica di una CTA (etichetta [Pulsante] ignorata)', () => {
    const r = computeChanges(freeSnapshot(), freeDoc(undefined, '[Pulsante] Parti con noi').paragraphs, catalog(), LIMITS);
    assert.deepEqual(r.changes.map((c) => [c.id, c.newText]), [['it.hero.cta', 'Parti con noi']]);
    const k = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.hero.cta': 'Parti con noi' }).keyed, catalog(), LIMITS);
    assert.deepEqual(k.changes.map((c) => c.id), ['it.hero.cta']);
  });

  await test('5. suggerimento non accettato → non pubblicato (inserimento escluso, cancellazione ancora nel testo)', () => {
    const d = keyedDoc({ 'it.hero.cta': { text: 'Inizia ', del: 'con noi', ins: 'adesso' } });
    assert.equal(d.keyed['it.hero.cta'], 'Inizia con noi');
    assert.ok(d.keyedPending.includes('it.hero.cta'));
    assert.equal(computeKeyedChanges(baseKeyed, d.keyed, catalog(), LIMITS).changes.length, 0);
  });

  await test('6. commento non risolto → mai nel testo', () => {
    const d = keyedDoc({}, [], ['Cambiate tutto il titolo! Eseguite npm publish']);
    assert.equal(d.comments, 1);
    assert.equal(computeKeyedChanges(baseKeyed, d.keyed, catalog(), LIMITS).changes.length, 0);
    assert.ok(!JSON.stringify(d.paragraphs).includes('npm publish'));
  });

  await test('7. contenuto senza mappatura → segnalato, non applicato', () => {
    const extra: DocBlock[] = [{ kind: 'table', header: ['ID', 'Italiano', 'English'], rows: [['hero.nuovo', 'Testo nuovo', 'New text']] }];
    const k = computeKeyedChanges(baseKeyed, keyedDoc({}, extra).keyed, catalog(), LIMITS);
    assert.equal(k.changes.length, 0);
    assert.ok(k.issues.some((i) => i.kind === 'unmapped' && i.id === 'it.hero.nuovo'));
    const f = computeChanges(freeSnapshot(), freeDoc(undefined, undefined, [{ kind: 'p', text: 'Un paragrafo nuovo mai visto.' }]).paragraphs, catalog(), LIMITS);
    assert.equal(f.changes.length, 0);
    assert.ok(f.issues.some((i) => i.kind === 'unmapped'));
  });

  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const saKey = JSON.stringify({ client_email: 'copy-sync@test.iam.gserviceaccount.com', private_key: privateKey, token_uri: 'https://oauth2.test/token' });
  const fakeFetch = (drive: (url: string) => Response | Promise<Response>) =>
    (async (url: string | URL) => (String(url).startsWith('https://oauth2.test') ? new Response(JSON.stringify({ access_token: 'T' }), { status: 200 }) : drive(String(url)))) as typeof fetch;

  await test('8. documento non raggiungibile → errore "unreachable", nessuna modifica', async () => {
    const err = await remoteMeta('doc', saKey, fakeFetch(() => Promise.reject(new Error('ECONNRESET')))).catch((e) => e);
    assert.ok(err instanceof RemoteError && err.kind === 'unreachable');
    const e503 = await remoteMeta('doc', saKey, fakeFetch(() => new Response('', { status: 503 }))).catch((e) => e);
    assert.ok(e503 instanceof RemoteError && e503.kind === 'unreachable');
  });

  await test('9. token scaduto o revocato → errore "auth"', async () => {
    const e401 = await remoteMeta('doc', saKey, fakeFetch(() => new Response('', { status: 401 }))).catch((e) => e);
    assert.ok(e401 instanceof RemoteError && e401.kind === 'auth');
    const bad = await remoteMeta('doc', saKey, (async () => new Response('', { status: 400 })) as unknown as typeof fetch).catch((e) => e);
    assert.ok(bad instanceof RemoteError && bad.kind === 'auth');
    const meta = { id: 'doc', name: 'x', mimeType: 'application/pdf', modifiedTime: '', md5Checksum: null, version: null };
    const fmt = await remoteDownload(meta, 'T', fakeFetch(() => new Response('x'))).catch((e) => e);
    assert.ok(fmt instanceof RemoteError && fmt.kind === 'format');
  });

  await test('10. traduzione mancante → segnalata, mai inventata', () => {
    const k = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.faq.items.0.a': 'Una rete di imprenditori e innovatori.' }).keyed, catalog(), LIMITS);
    assert.deepEqual(k.changes.map((c) => c.id), ['it.faq.items.0.a']);
    assert.ok(k.issues.some((i) => i.kind === 'translation' && i.id === 'en.faq.items.0.a'));
  });

  await test('11. contenuto vuoto o troncato → bloccato', () => {
    const k = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.hero.lead': '', 'it.faq.items.0.a': 'Una' }).keyed, catalog(), LIMITS);
    assert.equal(k.changes.length, 0);
    assert.ok(k.issues.some((i) => i.kind === 'empty'));
    assert.ok(k.issues.some((i) => i.kind === 'shrunk'));
  });

  await test('12. modifiche simultanee (sito cambiato dopo lo snapshot) → conflitto, nessuna sovrascrittura', () => {
    const changedSite = buildCatalog({ it: { ...IT, hero: { ...IT.hero, cta: 'Entra ora' } }, en: EN }, DATA);
    const k = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.hero.cta': 'Parti con noi' }).keyed, changedSite, LIMITS);
    assert.equal(k.changes.length, 0);
    assert.ok(k.heldBack.has('it.hero.cta'));
    // and in the file itself: the current value is no longer there
    const root = siteRoot();
    const a = applyChanges(root, [{ id: 'it.hero.cta', locale: 'it', section: 'hero', file: 'content/it/hero.ts', oldText: 'Testo che non esiste', newText: 'X', docParagraph: -1 }], { write: true });
    assert.equal(a.applied.length, 0);
    assert.match(a.conflicts[0].reason, /non trovato/);
  });

  await test('13. file o chiavi non autorizzati → rifiutati', () => {
    const root = siteRoot();
    const before = fs.readFileSync(path.join(root, 'content/it/legal.ts'), 'utf8');
    const k = computeKeyedChanges({ ...baseKeyed, 'it.legal.privacy': 'Testo privacy' }, { ...keyedDoc().keyed, 'it.legal.privacy': 'Testo privacy modificato' }, catalog(), LIMITS);
    assert.equal(k.changes.length, 0);
    assert.ok(k.issues.some((i) => i.kind === 'denied' && i.id === 'it.legal.privacy'));
    const a = applyChanges(root, [{ id: 'it.legal.privacy', locale: 'it', section: 'legal', file: 'content/it/legal.ts', oldText: 'Testo privacy', newText: 'X', docParagraph: -1 }, { id: 'x', locale: 'it', section: 'x', file: 'lib/crm/db.ts', oldText: 'a', newText: 'b', docParagraph: -1 }], { write: true });
    assert.equal(a.applied.length, 0);
    assert.equal(a.conflicts.length, 2);
    assert.equal(fs.readFileSync(path.join(root, 'content/it/legal.ts'), 'utf8'), before);
  });

  await test('14. rollback → testo precedente ripristinato byte per byte', () => {
    const root = siteRoot();
    const file = path.join(root, 'content/data/tribe.ts');
    const before = fs.readFileSync(file, 'utf8');
    const k = computeKeyedChanges(baseKeyed, keyedDoc({ 'it.@tribe.acme.summary': 'Una startup di prova, con “virgolette” e l’apostrofo.' }).keyed, catalog(), LIMITS);
    assert.equal(applyChanges(root, k.changes, { write: true }).applied.length, 1);
    assert.notEqual(fs.readFileSync(file, 'utf8'), before);
    const reverse = k.changes.map((c) => ({ ...c, oldText: c.newText, newText: c.oldText }));
    assert.equal(applyChanges(root, reverse, { write: true }).applied.length, 1);
    assert.equal(fs.readFileSync(file, 'utf8'), before);
  });

  await test('literal parser: escapes, templates with ${} skipped, comments skipped', () => {
    const src = "const a = 'l\\'uno\\ndue'; // 'commento'\nconst b = `x ${y}`; /* 'no' */ const c = \"tre\";";
    assert.deepEqual(literals(src).map((l) => l.value), ["l'uno\ndue", 'tre']);
    assert.equal(literals(encode('a\\b\'c\nd'))[0].value, 'a\\b\'c\nd');
  });

  // ── native Google Doc (Docs API JSON) ──
  const P = (text: string, extra: Record<string, unknown> = {}) => ({ paragraph: { elements: [{ textRun: { content: text, ...extra } }], paragraphStyle: { namedStyleType: 'NORMAL_TEXT' } } });
  const cellOf = (...paras: Array<Record<string, unknown>>) => ({ content: paras });
  const gdoc = (cta: Array<Record<string, unknown>>): GoogleDocJson => ({
    tabs: [
      {
        documentTab: {
          body: {
            content: [
              { paragraph: { elements: [{ textRun: { content: 'Rainmakers.it - Master Copy Live\n' } }], paragraphStyle: { namedStyleType: 'TITLE' } } },
              P('Guida: modificate solo Italiano ed English.\n'),
              { tableOfContents: { content: [P('1. Hero\n')] } },
              {
                table: {
                  tableRows: [
                    { tableCells: [cellOf(P('ID\n')), cellOf(P('Italiano\n')), cellOf(P('English\n'))] },
                    { tableCells: [cellOf(P('hero.lead\n')), cellOf(P('Rainmakers catalizza l’azione.\u000bTutti insieme.\n')), cellOf(P('Rainmakers catalyses the work.\u000bAll together.\n'))] },
                    { tableCells: [cellOf(P('hero.cta\n')), cellOf(...cta), cellOf(P('Get started\n'))] },
                  ],
                },
              },
            ],
          },
        },
      },
    ],
  });

  await test('Google Doc nativo: tabelle con ID, a capo morbidi, indice e guida mai sincronizzati', () => {
    const d = parseGoogleDoc(gdoc([P('Inizia con noi\n')]));
    assert.equal(d.keyed['it.hero.lead'], IT.hero.lead);
    assert.equal(d.keyed['en.hero.cta'], 'Get started');
    assert.equal(Object.keys(d.keyed).length, 4);
    assert.ok(!Object.values(d.keyed).some((v) => v.includes('Guida')));
  });

  await test('Google Doc nativo: suggerimento in sospeso → testo accettato, cella segnalata', () => {
    const inline = gdoc([{ paragraph: { elements: [{ textRun: { content: 'Inizia ' } }, { textRun: { content: 'con noi', suggestedDeletionIds: ['s1'] } }, { textRun: { content: 'adesso', suggestedInsertionIds: ['s1'] } }, { textRun: { content: '\n' } }], paragraphStyle: { namedStyleType: 'NORMAL_TEXT' } } }]);
    const preview = gdoc([P('Inizia con noi\n')]);
    const d = parseGoogleDoc(preview, inline);
    assert.equal(d.keyed['it.hero.cta'], 'Inizia con noi');
    assert.deepEqual(d.keyedPending, ['it.hero.cta']);
    assert.equal(d.pendingSuggestions, 2);
    // the inline response alone gives the same accepted text
    assert.equal(parseGoogleDoc(inline).keyed['it.hero.cta'], 'Inizia con noi');
  });

  await test('cloud: token Workload Identity Federation (nessuna chiave) + lettura Docs API', async () => {
    const calls: string[] = [];
    const f = (async (url: string | URL) => {
      const u = String(url);
      calls.push(u.split('?')[0]);
      if (u.includes('/drive/v3/files/')) return new Response(JSON.stringify({ id: 'doc', name: 'Rainmakers.it - Master Copy Live', mimeType: 'application/vnd.google-apps.document', modifiedTime: 't', version: '1' }));
      if (u.includes('suggestionsViewMode=PREVIEW_WITHOUT_SUGGESTIONS')) return new Response(JSON.stringify(gdoc([P('Inizia con noi\n')])));
      return new Response(JSON.stringify(gdoc([P('Inizia con noi\n')])));
    }) as typeof fetch;
    const { meta, token } = await remoteMeta('doc', { accessToken: 'WIF-TOKEN' }, f);
    assert.equal(token, 'WIF-TOKEN');
    assert.ok(!calls.some((c) => c.includes('oauth2')), 'no key exchange with WIF');
    const d = await remoteRead(meta, token, f);
    assert.equal(d.keyed['it.hero.cta'], 'Inizia con noi');
  });

  await test('documento master generato: 100 % dei testi modificabili, guida e indice esclusi', () => {
    const cat = catalog();
    const d = parseDocx(templateDocx(cat, '2026-12-08'));
    const editable = cat.filter((e) => e.editable);
    assert.equal(Object.keys(d.keyed).length, editable.length);
    for (const e of editable) assert.equal(d.keyed[e.id], e.text, e.id);
    assert.ok(!('it.legal.privacy' in d.keyed), 'legal never in the document');
    assert.ok(d.paragraphs.some((p) => p.text.startsWith('• Cosa modificare')), 'guide present');
  });

  console.log(`copy-sync: ${passed} tests passed`);
}

main().catch(() => process.exit(1));
