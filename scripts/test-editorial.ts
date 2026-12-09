/** Editorial workflow (scripts/editorial/gdi-issue.ts): document parsing and campaign HTML. No network. */
import assert from 'node:assert/strict';
import { assertGdiRecipients, campaignHtml, docToTexts, gdiKey, gdiListId, gdiSender, slugify } from './editorial/gdi-issue';

const p = (t: string, style = 'Normal', heading_level: number | null = null, has_suggestions = false) => ({ original_text: t, style, heading_level, has_suggestions });
let n = 0;
const test = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log(`✓ ${name}`);
};

test('IT tab + EN tab: title, summary, body with sub-headings', () => {
  const r = docToTexts({
    tabs: [
      { title: 'IT', paragraphs: [p('Gocce di dicembre', 'Title', 0), p(''), p('Il riassunto.'), p('Primo paragrafo.'), p('Eventi', 'Heading 2', 2), p('Secondo.')] },
      { title: 'EN', paragraphs: [p('December drops', 'Title', 0), p('The summary.'), p('First paragraph.')] },
    ],
  });
  assert.deepEqual(r.it, { title: 'Gocce di dicembre', summary: 'Il riassunto.', body: ['Primo paragrafo.', '## Eventi', 'Secondo.'] });
  assert.equal(r.en?.title, 'December drops');
  assert.equal(r.pendingSuggestions, 0);
});

test('single tab → Italian only; pending suggestions are counted (the import stops on them)', () => {
  const r = docToTexts({ tabs: [{ paragraphs: [p('Titolo', 'Heading 1', 1), p('Sommario', 'Normal', null, true), p('Testo')] }] });
  assert.equal(r.en, undefined);
  assert.equal(r.pendingSuggestions, 1);
});

test('slug and campaign HTML: escaped, both languages, unsubscribe link, links to the article', () => {
  assert.equal(slugify('Gocce di Innovazione: l’edizione di Dicembre!'), 'gocce-di-innovazione-l-edizione-di-dicembre');
  const html = campaignHtml(
    { id: 'gdi-2026-12', slug: 'gocce', date: '2026-12-15', category: 'Articoli', status: 'draft', it: { title: 'A <b>', summary: 'S', body: ['## H', 'x'] }, en: { title: 'E', summary: 'S', body: ['y'] }, source: { googleDocId: 'd', importedAt: '' } },
    'https://rainmakers.it',
  );
  assert.ok(html.includes('A &lt;b&gt;') && !html.includes('A <b>'));
  assert.ok(html.includes('{{ unsubscribe }}'));
  assert.ok(html.includes('https://rainmakers.it/it/news/gocce') && html.includes('https://rainmakers.it/en/news/gocce'));
});

test('campaigns: list 6 only (Rainforest Radar 7, 14, request lists 9–12 refused), checked again on Brevo before sending', () => {
  assert.equal(gdiListId(undefined), 6);
  assert.equal(gdiListId('6'), 6);
  for (const id of ['7', '14', '9', '10', '11', '12', 'x']) assert.throws(() => gdiListId(id), /not allowed/);
  assert.doesNotThrow(() => assertGdiRecipients({ recipients: { lists: [6], exclusionLists: [] } }));
  assert.throws(() => assertGdiRecipients({ recipients: { lists: [6, 7] } }), /refused/);
  assert.throws(() => assertGdiRecipients({ recipients: { lists: [14] } }), /refused/);
  assert.throws(() => assertGdiRecipients({ recipients: { lists: [6], segments: [3] } }), /segments/);
  assert.throws(() => assertGdiRecipients({}), /refused/);
});

test('campaigns: dedicated editorial key only (never the website key), Rainmakers sender only', () => {
  const vars = (v: Record<string, string>) => (k: string) => v[k];
  assert.equal(gdiKey(vars({ BREVO_GDI_API_KEY: 'k-gdi', BREVO_API_KEY: 'k-site' })), 'k-gdi');
  assert.throws(() => gdiKey(vars({ BREVO_API_KEY: 'k-site' })), /BREVO_GDI_API_KEY missing/);
  assert.throws(() => gdiKey(vars({ BREVO_GDI_API_KEY: 'same', BREVO_API_KEY: 'same' })), /not the website key/);
  assert.deepEqual(gdiSender('info@rainmakers.it', undefined), { name: 'Il team di Rainmakers', email: 'info@rainmakers.it' });
  assert.deepEqual(gdiSender(' INFO@rainmakers.it ', 'X'), { name: 'X', email: 'info@rainmakers.it' });
  for (const other of ['team@rainmakers.it', 'news@rainmakers.it', 'info@italianrainforest.org', 'info@rainmakers.it.evil.com', undefined]) {
    assert.throws(() => gdiSender(other, undefined), /must be info@rainmakers\.it/);
  }
});

console.log(`\n${n} editorial tests passed`);
