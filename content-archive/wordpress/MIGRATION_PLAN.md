# Archivio WordPress — piano di migrazione (proposta, da approvare)

Preparato il 2026-12-17. **Nessun articolo viene ripubblicato senza approvazione editoriale** (Charlotte).
Fonte: `posts.json` (32 articoli, 2016-06-12 → 2021-05-18, tutti IT, autore come da campo `author` (firma Yoast), categoria
"Non categorizzato") e `images/` (34 immagini).

## 1. Situazione oggi

Tutti i 32 URL datati (`/aaaa/mm/gg/slug/`) rispondono **301 → /it/news** in un solo passaggio. Funziona per gli
utenti, ma Google può trattare molti redirect verso una pagina generica come **soft 404**: il valore SEO di quei link
si perde progressivamente. È una soluzione provvisoria.

## 2. Proposta di priorità

| Priorità | Significato | Articoli |
|---|---|---|
| **A** | tesi e brand, contenuti sempre validi: ripubblicare per primi | 7 |
| **B** | tappe del portfolio (exit, round, startup della tribe): archivio "dalla tribe" | 11 |
| **C** | comunicati brevi, notizie datate: archivio compatto o redirect generico mantenuto | 12 |
| **D** | duplicati o contenuti superati: non ripubblicare | 2 |

## 3. Mappatura URL storici → nuove pagine (proposta)

Percorso proposto: `/it/news/archivio/<slug originale>` (slug invariato, data originale visibile, canonical sulla
nuova pagina, `noindex` per i C se ripubblicati in forma breve). Gli articoli in inglese non esistono: nessuna
versione EN, quindi niente hreflang EN.

| # | Pr. | Data | Titolo | URL storico | Destinazione proposta | Parole |
|---|---|---|---|---|---|---|
| 1 | A | 2017-02-01 | LE STARTUP DEVONO FARE I SOLDI, NON RACCOGLIERLI | `/2017/02/01/le-startup-devono-fare-i-soldi-non-raccoglierli/` | `/it/news/archivio/le-startup-devono-fare-i-soldi-non-raccoglierli` | 330 |
| 2 | A | 2017-06-02 | IN TRIBE WE TRUST | `/2017/06/02/in-tribe-we-trust/` | `/it/news/archivio/in-tribe-we-trust` | 799 |
| 3 | A | 2019-04-16 | COME IL “COLLABORATIVE RAINMAKING” AIUTA LO SVILUPPO DEI PROGETTI D’IN | `/2019/04/16/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione/` | `/it/news/archivio/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione` | 565 |
| 4 | A | 2019-10-01 | L’INDUSTRIA DEL FASHION TRA PRESENTE, FUTURO E STARTUP | `/2019/10/01/lindustria-del-fashion-tra-presente-futuro-e-startup/` | `/it/news/archivio/lindustria-del-fashion-tra-presente-futuro-e-startup` | 1238 |
| 5 | A | 2019-11-28 | VENTURE ACCELERATION: COME SVILUPPARE UNA STARTUP DA 1 A 10 | `/2019/11/28/venture-acceleration-come-sviluppare-una-startup-da-1-a-10/` | `/it/news/archivio/venture-acceleration-come-sviluppare-una-startup-da-1-a-10` | 1044 |
| 6 | A | 2021-02-12 | Rainmakers: perché con imprenditoria e innovazione possiamo cambiare l | `/2021/02/12/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione/` | `/it/news/archivio/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione` | 1657 |
| 7 | A | 2021-05-07 | INDUSTRIA 4.0 E OPEN INNOVATION: IMPRESA X IMPRESA UN’OPPORTUNITA’ PER | `/2021/05/07/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese/` | `/it/news/archivio/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese` | 1153 |
| 8 | B | 2016-06-12 | I FATTORI DA CONSIDERARE PER PORTARE LA PROPRIA STARTUP IN INDIA: IL C | `/2016/06/12/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic/` | `/it/news/archivio/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic` | 2220 |
| 9 | B | 2017-01-20 | OGNI STARTUP INNOVATIVA OCCUPA SOLO TRE PERSONE | `/2017/01/20/ogni-startup-innovativa-occupa-solo-tre-persone/` | `/it/news/archivio/ogni-startup-innovativa-occupa-solo-tre-persone` | 1641 |
| 10 | B | 2017-07-01 | THIS IS NOT A (NEW) TRIBE’S STARTUP | `/2017/07/01/this-is-not-a-new-tribes-startup/` | `/it/news/archivio/this-is-not-a-new-tribes-startup` | 541 |
| 11 | B | 2017-09-14 | RAINMAKING TIME: LE PRIME DUE EXIT CHE CI CONFERMANO CHE L’ITALIA È PI | `/2017/09/14/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker/` | `/it/news/archivio/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker` | 519 |
| 12 | B | 2018-02-02 | THIS IS NOT A ROUND | `/2018/02/02/this-is-not-a-round/` | `/it/news/archivio/this-is-not-a-round` | 470 |
| 13 | B | 2018-04-26 | MAPADORE, ROUND D’INVESTIMENTO DI 1 MILIONE PER GARTNER È AL TOP MONDI | `/2018/04/26/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite/` | `/it/news/archivio/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite` | 174 |
| 14 | B | 2021-02-02 | EXIT COPPA+LANDINI E CROWDCHICKEN | `/2021/02/02/exit-coppalandini-e-crowdchicken/` | `/it/news/archivio/exit-coppalandini-e-crowdchicken` | 336 |
| 15 | B | 2021-02-02 | EXIT INSTILLA | `/2021/02/02/exit-instilla/` | `/it/news/archivio/exit-instilla` | 225 |
| 16 | B | 2021-02-02 | Round da 580 mila euro per la startup della tribe Rainmakers Kampaay | `/2021/02/02/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay/` | `/it/news/archivio/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay` | 274 |
| 17 | B | 2021-02-02 | Round di 200 mila euro per COP – Chi Odia Paga | `/2021/02/02/round-di-200-mila-euro-per-cop-chi-odia-paga/` | `/it/news/archivio/round-di-200-mila-euro-per-cop-chi-odia-paga` | 170 |
| 18 | B | 2021-05-18 | Nasce “Ncode”, la prima startup in Italia ad usare lo sviluppo No Code | `/2021/05/18/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers/` | `/it/news/archivio/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers` | 858 |
| 19 | C | 2017-06-07 | ZANZEXVI | `/2017/06/07/zanzexvi/` | `/it/news/archivio/zanzexvi` | 361 |
| 20 | C | 2017-08-23 | SALES EFFICIENCY E SCALABILITÀ: MAPADORE ENTRA NELLA TRIBÙ | `/2017/08/23/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu/` | `/it/news/archivio/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu` | 465 |
| 21 | C | 2018-01-10 | MCE4X4 2018: LE STARTUP CHE INNOVANO LA MOBILITÀ INCONTRANO LE CORPORA | `/2018/01/10/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate/` | `/it/news/archivio/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate` | 619 |
| 22 | C | 2018-02-09 | IL REPORT SULLA DIGITALIZZAZIONE DELLE STARTUP ITALIANE 2017 – SECONDA | `/2018/02/09/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione/` | `/it/news/archivio/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione` | 747 |
| 23 | C | 2018-06-08 | UN ANNO DI ZANZE XVI, L’OSTERIA MODERNA DOVE LA CUCINA STELLATA SPOSA  | `/2018/06/08/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia/` | `/it/news/archivio/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia` | 558 |
| 24 | C | 2018-07-03 | ABITARE IN SCEGLIE MAPADORE: MENO TELEFONATE E PIÙ CONVERSIONI (DAL 55 | `/2018/07/03/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87/` | `/it/news/archivio/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87` | 327 |
| 25 | C | 2018-09-12 | NUVOLAB INVESTE IN DIS: PRIMO PROGETTO FASHIONTECH DELLA TRIBÙ E LANCI | `/2018/09/12/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd/` | `/it/news/archivio/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd` | 131 |
| 26 | C | 2018-11-21 | DESIGN ITALIAN SHOES, CROWDFUNDING DI SUCCESSO RACCOLTO IL 264% DELL’O | `/2018/11/21/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd/` | `/it/news/archivio/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd` | 87 |
| 27 | C | 2018-12-18 | LE STARTUP FATICANO A TROVARE RISPOSTE | `/2018/12/18/le-startup-faticano-a-trovare-risposte/` | `/it/news/archivio/le-startup-faticano-a-trovare-risposte` | 244 |
| 28 | C | 2019-09-25 | ROUND DA 1,2 MILIONI DI EURO PER BANALE [COMUNICATO STAMPA] | `/2019/09/25/round-da-12-milioni-di-euro-per-banale-comunicato-stampa/` | `/it/news/archivio/round-da-12-milioni-di-euro-per-banale-comunicato-stampa` | 131 |
| 29 | C | 2019-10-28 | NASCE CHI ODIA PAGA, LA PRIMA PIATTAFORMA LEGALTECH ITALIANA PER DIFEN | `/2019/10/28/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online/` | `/it/news/archivio/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online` | 256 |
| 30 | C | 2019-12-18 | Nasce Guida Startup, la guida per chi vuole fare startup in Italia  [C | `/2019/12/18/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa/` | `/it/news/archivio/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa` | 191 |
| 31 | D | 2017-02-01 | INCUBATORI CERTIFICATI: CON L’OBBLIGO DI METRATURA A 500MQ, IL MISE CE | `/2017/02/01/incubatori-certificati-con-lobbligo-di-metratura-a-500mq-il-mise-certifica-la-sua-visione-superficiale-del-mondo-startup/` | `410 (o /it/news)` | 1951 |
| 32 | D | 2017-09-27 | EXIT COPPA+LANDINI E CROWDCHICKEN: LA RASSEGNA STAMPA | `/2017/09/27/exit-coppalandini-e-crowdchicken-la-rassegna-stampa/` | `/it/news/archivio/exit-coppalandini-e-crowdchicken` | 252 |

## 4. Piano per eliminare i redirect generici

1. Charlotte approva le priorità (tabella §3), eventualmente rivedendo i testi: 1–2 giorni.
2. Sviluppo della pagina archivio e del modello articolo storico (legge `posts.json`; immagini da `images/`
   ottimizzate in `public/`; testo HTML ripulito da stili WordPress; data originale; nota "Articolo pubblicato nel
   2017 sul vecchio sito"): circa 1 giorno.
3. Per ogni articolo pubblicato, una regola dedicata in `lib/legacy-redirects.ts`
   (`/aaaa/mm/gg/slug` → `/it/news/archivio/slug`, 301) **prima** della regola generica; test automatico che ogni
   destinazione risponda 200.
4. Per i D: 301 al gemello (duplicato) o 410 Gone (contenuto ritirato).
5. Sitemap: aggiungere le pagine archivio pubblicate (priorità bassa).
6. Search Console: dopo il rilascio, "Controllo URL" sui 5 articoli A più importanti e verifica del rapporto
   "Pagine" → "Pagina con reindirizzamento".

Le correzioni SEO già validate non aspettano questa migrazione.

## 5. Diritti e qualità

- Immagini: verificare i diritti d'uso (molte sembrano foto di stampa o di startup terze).
- Testi: alcuni dati (norme 2017, round) sono datati. La data originale va mostrata in modo evidente.
