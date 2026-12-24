/**
 * Editorial decisions of Charlotte (2026-12-21) on the WordPress archive, applied by scripts/archive/build-wp-archive.ts.
 * Sources: docs/marketing/ARCHIVIO_WORDPRESS_CHARLOTTE.md (cards A1–A7, B1–B11, C1–C12, "Proposta" lines) and
 * content-archive/wordpress/BROKEN_LINKS_REPLACEMENTS.md (23 broken links + "non verificabili" table).
 * Change the archive here, then regenerate: npm run -s archive:build. Do not edit content/archive/*.ts by hand.
 */
export const DECISIONS_DATE = '2026-12-21';

/**
 * Excluded articles: no page, not listed, not in the sitemap; their old WordPress URL keeps the generic 301 → /it/news.
 * slug → card of ARCHIVIO_WORDPRESS_CHARLOTTE.md
 */
export const EXCLUDED: Record<string, string> = {
  zanzexvi: 'C1',
  'mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate': 'C3',
  'un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia': 'C5',
  'nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd': 'C7',
  'design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd': 'C8',
};

/**
 * Images: no WordPress image is used (rights not verified). Every article shows the same neutral cover
 * (components/archive/ArchiveCover.tsx); images and figures in the text are removed (with their caption).
 */
export const WORDPRESS_IMAGES_ALLOWED = false;

/**
 * Broken external links (BROKEN_LINKS_REPLACEMENTS.md, approved 2026-12-21): original href → new href, or null = remove
 * the link and keep its text. Rows 2, 3 and 4 concern only excluded articles. Row 15: Wayback copy opened on
 * 2026-12-21 (200, application/pdf, 237 KB). Row 18: Wayback (the internal alternative, zanzexvi, is excluded).
 */
export const LINK_REPLACEMENTS: Record<string, string | null> = {
  // 1 — Nuovo URL
  'http://noonic.com/en': 'https://noonic.com/',
  // 5 — Wayback
  'http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/':
    'https://web.archive.org/web/20191209045026/http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/',
  // 6 — Rimuovere ("contattaci qui", A3)
  'https://nuvolab.com/candidatura-innovation-advisory/': null,
  // 7, 8 — Wayback
  'https://nuvolab.com/fondatori/#coppa': 'https://web.archive.org/web/20190917083828/https://nuvolab.com/fondatori/',
  'https://nuvolab.com/fondatori/#landini': 'https://web.archive.org/web/20190917083828/https://nuvolab.com/fondatori/',
  // 9 — Wayback
  'https://nuvolab.com/tasso-di-occupazione-nelle-startup/':
    'https://web.archive.org/web/20201202102155/https://nuvolab.com/tasso-di-occupazione-nelle-startup/',
  // 10 — Wayback
  'https://nuvolab.com/tribu/': 'https://web.archive.org/web/20160612111841/http://nuvolab.com/tribu/',
  // 11 — Wayback
  'https://nuvolab.com/venture-acceleration/': 'https://web.archive.org/web/20191118194645/https://nuvolab.com/venture-acceleration/',
  // 12 — Wayback
  'https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf':
    'https://web.archive.org/web/20201202091544/https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf',
  // 13 — Rimuovere (no copy)
  'https://nuvolab.com/wp-content/uploads/2018/04/CS_Mapadore_fundraising_Gartner_final.pdf': null,
  // 14 — Wayback
  'https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf':
    'https://web.archive.org/web/20201022114614/https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf',
  // 15 — Wayback (checked 2026-12-21: 200)
  'https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf':
    'https://web.archive.org/web/20201022113046/https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf',
  // 16 — Rimuovere (link around the photo, A5)
  'https://nuvolab.com/wp-content/uploads/2019/11/IMG_20191017_102516.jpg': null,
  // 17 — Wayback
  'https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf':
    'https://web.archive.org/web/20201022125203/https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf',
  // 18 — Wayback
  'https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/':
    'https://web.archive.org/web/20190823024004/https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/',
  // 19 — Nuovo URL
  'https://www.art-er.it/2019/06/climate-kic-startup-accelerator-italy-2019-2020/#toggle-id-3':
    'https://www.art-er.it/avvisi-e-gare/altri-avvisi/climate-kic-startup-accelerator-italy-2019-2020',
  // 20 — Wayback
  'https://www.instilla.it/report-startup-2017': 'https://web.archive.org/web/20180208210558/https://www.instilla.it/report-startup-2017',
  // 21 — Nuovo URL
  'http://it.zero3.cloud/': 'https://www.zero3.cloud/',
  // 22 — Wayback
  'http://www.thisisnotasushibar.com/': 'https://web.archive.org/web/20170710033919/http://www.thisisnotasushibar.com/',
  // 23 — Wayback (the 2019 copy: later ones show an unrelated site)
  'https://www.agmageopolimeri.com/': 'https://web.archive.org/web/20191119052109/https://www.agmageopolimeri.com/',
  // "non verificabili" table: CrowdChicken (A2 proposal, also B4 and B7) and StartupItalia (A1)
  'http://crowdchicken.com/': 'https://web.archive.org/web/20170917183820/http://crowdchicken.com/',
  'http://blog.startupitalia.eu/82446-20170120-francesco-inguscio-nuvolab-magia-startup-fare-soldi-call':
    'https://web.archive.org/web/20170123150348/http://blog.startupitalia.eu/82446-20170120-francesco-inguscio-nuvolab-magia-startup-fare-soldi-call',
  // 2026-12-22 (Charlotte): the domain now redirects to a parked advertising page → Wayback copy of 14/10/2020 (opened:
  // "Impresa per Impresa di Confindustria Verona")
  'http://www.impresaperimpresa.com/': 'https://web.archive.org/web/20201014082740/http://www.impresaperimpresa.com/',
  'http://www.impresaperimpresa.com/#ancora_partecipa': 'https://web.archive.org/web/20201014082740/http://www.impresaperimpresa.com/',
  // 2026-12-22 (Charlotte): the site answers HTTP 500 (checked twice the same day) → Wayback copy of 07/12/2019
  'https://www.synapsees.com/': 'https://web.archive.org/web/20191207040434/https://www.synapsees.com/',
  // 2026-12-24 (Charlotte): chiodiapaga.it answers 403 Forbidden → Wayback copy of 01/12/2021 (opened: "Chi Odia Paga - COP Srl")
  'http://www.chiodiapaga.it/': 'https://web.archive.org/web/20211201171900/https://www.chiodiapaga.it/',
};

/** The 23 broken URLs of BROKEN_LINKS_REPLACEMENTS.md (rows 1–23): none may remain in the archive (scripts/test-api.ts) */
export const BROKEN_LINKS_2026_12_17 = [
  'http://noonic.com/en',
  'http://www.noonic.com/en',
  'http://www.mobilityconference.it/Call.html',
  'http://www.mobilityconference.it/Iscrizione-Call.html',
  'http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/',
  'https://nuvolab.com/candidatura-innovation-advisory/',
  'https://nuvolab.com/fondatori/#coppa',
  'https://nuvolab.com/fondatori/#landini',
  'https://nuvolab.com/tasso-di-occupazione-nelle-startup/',
  'https://nuvolab.com/tribu/',
  'https://nuvolab.com/venture-acceleration/',
  'https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf',
  'https://nuvolab.com/wp-content/uploads/2018/04/CS_Mapadore_fundraising_Gartner_final.pdf',
  'https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf',
  'https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf',
  'https://nuvolab.com/wp-content/uploads/2019/11/IMG_20191017_102516.jpg',
  'https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf',
  'https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/',
  'https://www.art-er.it/2019/06/climate-kic-startup-accelerator-italy-2019-2020/#toggle-id-3',
  'https://www.instilla.it/report-startup-2017',
  'http://it.zero3.cloud/',
  'http://www.thisisnotasushibar.com/',
  'https://www.agmageopolimeri.com/',
] as const;

/** query parameters removed from every link (Facebook click tracking, B8) */
export const isTrackingParam = (name: string) => name.startsWith('__') || name === 'fbclid';

/** WordPress user names that are not a person: shown as "Redazione Rainmakers" (B7, B8, B9, B10) */
export const EDITORIAL_AUTHOR = 'Redazione Rainmakers';
export const GENERIC_AUTHORS = new Set(['admin_rainmakers', 'admin']);

const dataNote = (year: number) => `Articolo pubblicato nel ${year}: dati e riferimenti si riferiscono a quel periodo.`;

/** Short italic context note shown at the top of the article (slug → note), only where the card's proposal asks for one */
export const CONTEXT_NOTES: Record<string, string> = {
  // A4 "dati del 2019"
  'lindustria-del-fashion-tra-presente-futuro-e-startup': dataNote(2019),
  // A5 "bando chiuso"
  'venture-acceleration-come-sviluppare-una-startup-da-1-a-10': 'Articolo pubblicato nel 2019: il bando descritto è chiuso.',
  // A7 "call chiusa"
  'industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese': 'Articolo pubblicato nel 2021: la call descritta è chiusa.',
  // B1 and B2 "dati del 2016" (B2 is dated January 2017; the year of the data, as the proposal states)
  'i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic': dataNote(2016),
  'ogni-startup-innovativa-occupa-solo-tre-persone': dataNote(2016),
  // B11 "previsioni del 2021"
  'nasce-ncode-startup-italiana-nocode-nata-da-rainmakers': 'Articolo pubblicato nel 2021: previsioni e riferimenti si riferiscono a quel periodo.',
  // C6 "dati del 2018"
  'abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87': dataNote(2018),
  // B7: source note, wording approved by Charlotte on 2026-12-21 (the text cites StartupBusiness only)
  'exit-coppalandini-e-crowdchicken': 'Il testo riporta brani di un articolo di StartupBusiness, citato come fonte.',
};
