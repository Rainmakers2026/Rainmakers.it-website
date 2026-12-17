/**
 * Editorial notes per article, read by scripts/archive/build-wp-archive.ts for PREPARATION_REPORT.md.
 * Written on 2026-12-17 after reading the cleaned texts and looking at every image; not shown on the site.
 * Image rights: none verified. "terzi" = looks like a press, stock, film or third-party image.
 */
const STOCK = 'immagine: sembra stock/terzi, diritti da verificare';
const PRESS = 'immagine: ritaglio di giornale (diritti dell’editore), da sostituire o autorizzare';
const PORTFOLIO_PHOTO = 'immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare';

export const EDITORIAL_NOTES: Record<string, string[]> = {
  'i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic': ['dati superati (quote di mercato 2015, previsioni "entro il 2018")', PORTFOLIO_PHOTO],
  'ogni-startup-innovativa-occupa-solo-tre-persone': ['dati superati (startup innovative a giugno 2016, investimenti 2016)', PRESS + ' (Il Sole 24 Ore)'],
  'le-startup-devono-fare-i-soldi-non-raccoglierli': ['immagine: GIF animata tratta da un film/serie, diritti di terzi: da sostituire'],
  'incubatori-certificati-con-lobbligo-di-metratura-a-500mq-il-mise-certifica-la-sua-visione-superficiale-del-mondo-startup': ['norme 2017 sugli incubatori certificati (MISE) superate'],
  'in-tribe-we-trust': ['immagine: GIF animata stock/terzi (uomo sotto la pioggia), diritti da verificare', 'marchio precedente "Nuvolab"/"Tribù"'],
  zanzexvi: ['invito a prenotare al ristorante: verificare che l’attività sia ancora aperta', PORTFOLIO_PHOTO],
  'this-is-not-a-new-tribes-startup': ['dati di settore 2017; sito della startup non più online'],
  'sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu': ['immagine con logo Salesforce (marchio di terzi)'],
  'rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker': ['in parte sovrapposto a "exit-coppalandini-e-crowdchicken" (stessa notizia, 2017 e 2021)'],
  'exit-coppalandini-e-crowdchicken-la-rassegna-stampa': [],
  'mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate': ['call scaduta (candidature fino all’11 febbraio 2018), link di iscrizione rotti', 'immagine: banner dell’evento co-firmato Assolombarda, diritti da verificare'],
  'this-is-not-a-round': ['round 2018 (cifre datate)', 'immagine: illustrazione di origine sconosciuta, diritti da verificare'],
  'il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione': ['dati del report 2017; il link al report non funziona più'],
  'mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite': ['round 2018 "in dirittura d’arrivo": esito non indicato; comunicato PDF non più disponibile', PORTFOLIO_PHOTO],
  'un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia': ['testo in stile articolo di stampa con citazioni: verificare che non sia ripreso da una testata', PORTFOLIO_PHOTO],
  'abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87': ['metriche 2018 di un cliente (55%→87%): datate', STOCK],
  'nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd': ['cifre Mamacrowd 2018', PORTFOLIO_PHOTO],
  'design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd': ['testo incompleto: "Di seguito il comunicato stampa…" ma il comunicato non c’è nell’export', 'immagine con loghi DIS/Mamacrowd (marchi di terzi)'],
  'le-startup-faticano-a-trovare-risposte': [PRESS + ' (Corriere della Sera)'],
  'come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione': [STOCK + ' (cielo)'],
  'round-da-12-milioni-di-euro-per-banale-comunicato-stampa': ['comunicato PDF non più disponibile', 'immagine: foto del team Banale (probabile foto stampa), diritti da verificare'],
  'lindustria-del-fashion-tra-presente-futuro-e-startup': ['dati di settore 2012–2018 superati', STOCK + ' (nome file in stile Pixabay)'],
  'nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online': ['comunicato PDF non più disponibile'],
  'venture-acceleration-come-sviluppare-una-startup-da-1-a-10': ['bando Climate-KIC 2019–2020 chiuso; link candidatura Nuvolab rotto; alcuni siti di startup citate non esistono più', STOCK + ' (nome file in stile Pixabay, soggetto non pertinente)'],
  'nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa': ['comunicato PDF non più disponibile; il progetto "rainforest" oggi è Italian Rainforest: valutare una nota di contesto'],
  'exit-coppalandini-e-crowdchicken': ['riporta ampi brani di articoli di StartupBusiness ed EconomyUp: verificare il diritto di citazione'],
  'exit-instilla': ['link a Facebook con parametri di tracciamento (__cft__, fbclid) mantenuti verbatim: valutare la pulizia', 'riporta un titolo di Engage'],
  'round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay': ['round 2020'],
  'round-di-200-mila-euro-per-cop-chi-odia-paga': [],
  'rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione': ['contenuto di tesi ancora attuale; "prossimi 10 anni" dal 2021'],
  'industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese': ['call for ideas con scadenza "15 ottobre" chiusa; stime Roland Berger 2014', STOCK + ' (illustrazione)'],
  'nasce-ncode-startup-italiana-nocode-nata-da-rainmakers': ['previsioni Forrester/Gartner al 2024–2025 ormai passate', PORTFOLIO_PHOTO],
};
