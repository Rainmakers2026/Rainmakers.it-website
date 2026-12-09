/**
 * The master document "Rainmakers.it - Master Copy Live", generated from the CURRENT site copy (100 % of the editable
 * texts). Structure: title → short editorial guide → navigable index → one macro-section per part of the site
 * (Heading 1) → sub-sections (Heading 2), each with a table "ID | Italiano | English".
 * Only the tables are synced; the guide, the titles and the index are never read as site copy.
 */
import type { CatalogEntry } from './catalog';
import { buildDocx, type DocBlock } from './docx';

export const MASTER_TITLE = 'Rainmakers.it - Master Copy Live';

/** Macro-sections in the order of the home page; each lists the catalog sections it contains. */
const MACRO: { title: string; sections: string[] }[] = [
  { title: 'Generale: SEO, menu e pulsanti', sections: ['meta', 'ui'] },
  { title: 'Hero', sections: ['hero'] },
  { title: 'Perché: il futuro come opportunità', sections: ['benefits'] },
  { title: 'Cosa fa Rainmakers', sections: ['what'] },
  { title: 'Il founder', sections: ['founder'] },
  { title: 'Track record: Giveback, Open Venture Building, Advisory', sections: ['track', '@giveback', '@tribe', '@advisory'] },
  { title: 'Come lavoriamo e mantra', sections: ['how', 'mantras'] },
  { title: 'Italian Rainforest', sections: ['rainforest'] },
  { title: 'Dicono di noi', sections: ['proof'] },
  { title: 'Come vuoi iniziare? (testi dei popup)', sections: ['connect'] },
  { title: 'Domande frequenti (FAQ)', sections: ['faq'] },
  { title: 'Chiusura e footer', sections: ['final', 'footer'] },
];

/** Readable Italian names: whole sections, and the sub-sections of the large ones (first segment of the key). */
const LABEL: Record<string, string> = {
  meta: 'SEO e anteprima social',
  ui: 'Menu, pulsanti ed etichette',
  hero: 'Hero',
  benefits: 'Perché',
  founder: 'Founder e popup del profilo',
  how: 'Come lavoriamo (mappa interattiva)',
  mantras: 'Mantra',
  rainforest: 'Italian Rainforest',
  connect: 'Come vuoi iniziare?',
  faq: 'FAQ',
  final: 'Chiusura: percorsi e newsletter',
  footer: 'Footer',
  '@giveback': 'Iniziative di Giveback (popup)',
  '@tribe': 'Open Venture Building: startup (popup)',
  '@advisory': 'Advisory: progetti (popup)',
  'what.meaningful': 'Meaningful innovation e le 3 P',
  'what.structure': 'Schema Giveback / Open Venture Building / Advisory e relativi popup',
  'what.giveback': 'Giveback',
  'what.stats': 'Numeri (etichette)',
  'track.stats': 'Numeri (etichette)',
  'track.tribe': 'Open Venture Building: introduzione',
  'track.giveback': 'Giveback: introduzione',
  'track.advisory': 'Advisory: introduzione',
  'track.cards': 'Schede',
  'track.explorer': 'Esplora i progetti (filtri ed etichette)',
  'proof.review': 'Lascia una recensione (popup)',
  'proof.carousel': 'Carosello',
  'proof.testimonials': 'Testimonianze',
};
const MAIN = 'Titoli e testi principali';
/** a section with more texts than this is split into sub-sections */
const SPLIT_ABOVE = 30;

export function templateDocx(catalog: CatalogEntry[], generatedOn: string): Buffer {
  const it = catalog.filter((e) => e.editable && e.locale === 'it');
  const en = new Map(catalog.filter((e) => e.editable && e.locale === 'en').map((e) => [e.id.slice(3), e.text]));
  const covered = new Set<string>();

  type Sub = { label: string; rows: string[][] };
  const subsOf = (section: string): Sub[] => {
    const entries = it.filter((e) => e.section === section);
    entries.forEach((e) => covered.add(e.id));
    const row = (e: CatalogEntry) => [e.id.slice(3), e.text, en.get(e.id.slice(3)) ?? ''];
    if (!entries.length) return [];
    if (section.startsWith('@') || entries.length <= SPLIT_ABOVE) return [{ label: LABEL[section] ?? section, rows: entries.map(row) }];
    const groups = new Map<string, CatalogEntry[]>([[MAIN, []]]);
    for (const e of entries) {
      const g = `${section}.${e.path.split('.')[0]}`;
      const key = LABEL[g] ?? MAIN;
      groups.set(key, [...(groups.get(key) ?? []), e]);
    }
    return [...groups].filter(([, es]) => es.length).map(([label, es]) => ({ label, rows: es.map(row) }));
  };

  const body: DocBlock[] = [];
  const toc: { text: string; anchor: string; level: 1 | 2 }[] = [];
  MACRO.forEach((m, mi) => {
    const subs = m.sections.flatMap(subsOf);
    if (!subs.length) return;
    const a1 = `sez_${mi + 1}`;
    const t1 = `${mi + 1}. ${m.title}`;
    toc.push({ text: t1, anchor: a1, level: 1 });
    body.push({ kind: 'p', style: 'Heading1', text: t1, bookmark: a1 });
    subs.forEach((s, si) => {
      const a2 = `${a1}_${si + 1}`;
      const t2 = `${mi + 1}.${si + 1} ${s.label}`;
      if (subs.length > 1) {
        toc.push({ text: t2, anchor: a2, level: 2 });
        body.push({ kind: 'p', style: 'Heading2', text: t2, bookmark: a2 });
      }
      body.push({ kind: 'table', header: ['ID', 'Italiano', 'English'], rows: s.rows, widths: [2900, 6050, 6050], mutedCol: 0 });
    });
  });
  const missing = it.filter((e) => !covered.has(e.id));
  if (missing.length) throw new Error(`template: ${missing.length} testi senza macro-sezione (${missing.slice(0, 5).map((e) => e.id).join(', ')})`);

  const guide: DocBlock[] = [
    { kind: 'p', style: 'Title', text: MASTER_TITLE },
    { kind: 'p', text: `Il copy del sito Rainmakers.it, in italiano e in inglese. Generato dal sito pubblicato il ${generatedOn}.`, color: '4B5563' },
    { kind: 'p', style: 'Heading2', text: 'Guida editoriale (questa parte non viene pubblicata)' },
    { kind: 'p', text: '• Cosa modificare: solo le colonne «Italiano» ed «English». Ogni riga è un testo del sito; un a capo nella cella è un a capo sul sito.' },
    { kind: 'p', text: '• Cosa non modificare: la colonna «ID» (grigia). È l’identificativo permanente del testo: non cambiatela, non cancellatela e non copiatela in altre righe. Le righe si possono spostare; le tabelle si possono riordinare.' },
    { kind: 'p', text: '• Traduzioni: quando cambiate l’italiano aggiornate anche l’inglese nella stessa riga (e viceversa). Se manca, la modifica arriva comunque ma viene segnalata «traduzione da aggiornare».' },
    { kind: 'p', text: '• Commenti e suggerimenti: usateli liberamente per discutere e proporre. Non vengono mai pubblicati: un suggerimento va sul sito solo dopo che qualcuno lo ha accettato.' },
    { kind: 'p', text: '• Approvazione: ogni modifica diventa una proposta (Pull Request) con il testo prima e dopo e il link alla Preview del sito. Niente va online finché non viene approvata; la pubblicazione ufficiale segue la procedura di rilascio esistente.' },
    { kind: 'p', text: '• Fuori da questo documento: privacy e cookie policy, campi e consensi dei form, numeri e statistiche aggiornati automaticamente, loghi e immagini.' },
    { kind: 'p', style: 'Heading2', text: 'Indice' },
    { kind: 'toc', entries: toc },
  ];
  return buildDocx([...guide, ...body]);
}
