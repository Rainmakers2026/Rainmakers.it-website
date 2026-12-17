# Archivio articoli WordPress (vecchio rainmakers.it)

**Non pubblico.** Escluso dal deploy (`.vercelignore`) e non letto dal codice del sito. Serve a decidere in futuro se e
come ripubblicare gli articoli storici (archivio news con URL dedicati al posto del redirect generico).

**Preparazione (2026-12-17):** `npm run -s archive:build` (`scripts/archive/build-wp-archive.ts`, `-- --check-links` per
verificare i link esterni) genera da questa cartella `content/archive/wp-posts.ts`, `content/archive/wp-redirects.ts`,
`public/archive/wp/*.webp` e `PREPARATION_REPORT.md`. Le pagine `/it/news/archivio` e i 301 dedicati esistono solo con
`NEXT_PUBLIC_WP_ARCHIVE` attivo (default: Preview sì, Production no), sempre `noindex`, fuori sitemap, in attesa
dell'approvazione editoriale.

- Fonte: REST API del vecchio WordPress (`/wp-json/wp/v2/posts`, `media`, `categories`, `tags`) sul server Apache
  46.105.248.129, ancora attivo per il rollback; lettura sola, export del 2026-12-17.
- Conteggio: **32 articoli** (REST `X-WP-Total: 32` = 32 URL datati della sitemap Yoast `post-sitemap.xml`),
  tutti in italiano, categoria "Non categorizzato", dal 2016-06-12 al 2021-05-18, 20534 parole in tutto.
- `posts.json`: per articolo id, slug, URL, path, data e ultima modifica, titolo, estratto, categorie, tag, immagine in
  evidenza (URL, alt, dimensioni, copia locale), autore (id WordPress + firma Yoast), immagini nel testo, metadati Yoast (title, description, canonical,
  og:image, robots), HTML completo del contenuto.
- `images/`: le 34 immagini usate (in evidenza + nel testo), nome = percorso `wp-content/uploads` con `-`.
  Diritti d'autore delle immagini da verificare prima di una ripubblicazione.
- Oggi ogni URL datato risponde **301 → /it/news** (`lib/legacy-redirects.ts`): soluzione provvisoria, non definitiva per
  la SEO. Opzione consigliata: ripubblicare gli articoli con valore (o una pagina archivio) e cambiare i redirect
  uno a uno verso la nuova pagina; per quelli non ripubblicati valutare 410.

| # | Data | Titolo | Vecchio path | Parole | Meta description |
|---|---|---|---|---|---|
| 1 | 2016-06-12 | I FATTORI DA CONSIDERARE PER PORTARE LA PROPRIA STARTUP IN INDIA: IL CASO NOONIC | `/2016/06/12/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic/` | 2220 | sì |
| 2 | 2017-01-20 | OGNI STARTUP INNOVATIVA OCCUPA SOLO TRE PERSONE | `/2017/01/20/ogni-startup-innovativa-occupa-solo-tre-persone/` | 1641 | sì |
| 3 | 2017-02-01 | LE STARTUP DEVONO FARE I SOLDI, NON RACCOGLIERLI | `/2017/02/01/le-startup-devono-fare-i-soldi-non-raccoglierli/` | 330 | sì |
| 4 | 2017-02-01 | INCUBATORI CERTIFICATI: CON L’OBBLIGO DI METRATURA A 500MQ, IL MISE CERTIFICA LA SUA VISIONE “SUPERFICIALE” DEL MONDO STARTUP | `/2017/02/01/incubatori-certificati-con-lobbligo-di-metratura-a-500mq-il-mise-certifica-la-sua-visione-superficiale-del-mondo-startup/` | 1951 | sì |
| 5 | 2017-06-02 | IN TRIBE WE TRUST | `/2017/06/02/in-tribe-we-trust/` | 799 | sì |
| 6 | 2017-06-07 | ZANZEXVI | `/2017/06/07/zanzexvi/` | 361 | sì |
| 7 | 2017-07-01 | THIS IS NOT A (NEW) TRIBE’S STARTUP | `/2017/07/01/this-is-not-a-new-tribes-startup/` | 541 | sì |
| 8 | 2017-08-23 | SALES EFFICIENCY E SCALABILITÀ: MAPADORE ENTRA NELLA TRIBÙ | `/2017/08/23/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu/` | 465 | sì |
| 9 | 2017-09-14 | RAINMAKING TIME: LE PRIME DUE EXIT CHE CI CONFERMANO CHE L’ITALIA È PIENA DI RAINMAKER! | `/2017/09/14/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker/` | 519 | sì |
| 10 | 2017-09-27 | EXIT COPPA+LANDINI E CROWDCHICKEN: LA RASSEGNA STAMPA | `/2017/09/27/exit-coppalandini-e-crowdchicken-la-rassegna-stampa/` | 252 | sì |
| 11 | 2018-01-10 | MCE4X4 2018: LE STARTUP CHE INNOVANO LA MOBILITÀ INCONTRANO LE CORPORATE | `/2018/01/10/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate/` | 619 | sì |
| 12 | 2018-02-02 | THIS IS NOT A ROUND | `/2018/02/02/this-is-not-a-round/` | 470 | sì |
| 13 | 2018-02-09 | IL REPORT SULLA DIGITALIZZAZIONE DELLE STARTUP ITALIANE 2017 – SECONDA EDIZIONE | `/2018/02/09/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione/` | 747 | sì |
| 14 | 2018-04-26 | MAPADORE, ROUND D’INVESTIMENTO DI 1 MILIONE PER GARTNER È AL TOP MONDIALE FRA LE SOLUZIONI PER OTTIMIZZARE LE VENDITE | `/2018/04/26/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite/` | 174 | sì |
| 15 | 2018-06-08 | UN ANNO DI ZANZE XVI, L’OSTERIA MODERNA DOVE LA CUCINA STELLATA SPOSA LA TECNOLOGIA | `/2018/06/08/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia/` | 558 | sì |
| 16 | 2018-07-03 | ABITARE IN SCEGLIE MAPADORE: MENO TELEFONATE E PIÙ CONVERSIONI (DAL 55% ALL’87%) | `/2018/07/03/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87/` | 327 | sì |
| 17 | 2018-09-12 | NUVOLAB INVESTE IN DIS: PRIMO PROGETTO FASHIONTECH DELLA TRIBÙ E LANCIO DEL CROWDFUNDING SU MAMACROWD | `/2018/09/12/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd/` | 131 | sì |
| 18 | 2018-11-21 | DESIGN ITALIAN SHOES, CROWDFUNDING DI SUCCESSO RACCOLTO IL 264% DELL’OBIETTIVO E LANCIA LA PARTNERSHIP CON MAMACROWD | `/2018/11/21/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd/` | 87 | sì |
| 19 | 2018-12-18 | LE STARTUP FATICANO A TROVARE RISPOSTE | `/2018/12/18/le-startup-faticano-a-trovare-risposte/` | 244 | sì |
| 20 | 2019-04-16 | COME IL “COLLABORATIVE RAINMAKING” AIUTA LO SVILUPPO DEI PROGETTI D’INNOVAZIONE | `/2019/04/16/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione/` | 565 | sì |
| 21 | 2019-09-25 | ROUND DA 1,2 MILIONI DI EURO PER BANALE [COMUNICATO STAMPA] | `/2019/09/25/round-da-12-milioni-di-euro-per-banale-comunicato-stampa/` | 131 | sì |
| 22 | 2019-10-01 | L’INDUSTRIA DEL FASHION TRA PRESENTE, FUTURO E STARTUP | `/2019/10/01/lindustria-del-fashion-tra-presente-futuro-e-startup/` | 1238 | sì |
| 23 | 2019-10-28 | NASCE CHI ODIA PAGA, LA PRIMA PIATTAFORMA LEGALTECH ITALIANA PER DIFENDERSI DALL’ODIO ONLINE | `/2019/10/28/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online/` | 256 | sì |
| 24 | 2019-11-28 | VENTURE ACCELERATION: COME SVILUPPARE UNA STARTUP DA 1 A 10 | `/2019/11/28/venture-acceleration-come-sviluppare-una-startup-da-1-a-10/` | 1044 | sì |
| 25 | 2019-12-18 | Nasce Guida Startup, la guida per chi vuole fare startup in Italia  [Comunicato Stampa] | `/2019/12/18/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa/` | 191 | sì |
| 26 | 2021-02-02 | EXIT COPPA+LANDINI E CROWDCHICKEN | `/2021/02/02/exit-coppalandini-e-crowdchicken/` | 336 | sì |
| 27 | 2021-02-02 | EXIT INSTILLA | `/2021/02/02/exit-instilla/` | 225 | sì |
| 28 | 2021-02-02 | Round da 580 mila euro per la startup della tribe Rainmakers Kampaay | `/2021/02/02/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay/` | 274 | sì |
| 29 | 2021-02-02 | Round di 200 mila euro per COP – Chi Odia Paga | `/2021/02/02/round-di-200-mila-euro-per-cop-chi-odia-paga/` | 170 | sì |
| 30 | 2021-02-12 | Rainmakers: perché con imprenditoria e innovazione possiamo cambiare la nostra nazione in una sola generazione | `/2021/02/12/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione/` | 1657 | sì |
| 31 | 2021-05-07 | INDUSTRIA 4.0 E OPEN INNOVATION: IMPRESA X IMPRESA UN’OPPORTUNITA’ PER TUTTO IL PAESE | `/2021/05/07/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese/` | 1153 | sì |
| 32 | 2021-05-18 | Nasce “Ncode”, la prima startup in Italia ad usare lo sviluppo No Code per aiutare imprenditori e professionisti | `/2021/05/18/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers/` | 858 | sì |
