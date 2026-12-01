/** Editorial workflow (scripts/editorial/gdi-issue.ts): document parsing and campaign HTML. No network. */
import assert from 'node:assert/strict';
import { campaignHtml, docToTexts, slugify } from './editorial/gdi-issue';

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

console.log(`\n${n} editorial tests passed`);
