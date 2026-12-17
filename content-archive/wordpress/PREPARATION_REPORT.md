# Archivio WordPress — rapporto di preparazione

Generato da `scripts/archive/build-wp-archive.ts` (2026-12-17). **Nessun articolo è pubblico in Production**:
le pagine `/it/news/archivio` esistono solo con `NEXT_PUBLIC_WP_ARCHIVE` attivo (default: acceso in Preview e in locale, spento in
Production), sono tutte `noindex` e fuori dalla sitemap fino all’approvazione editoriale. Testi verbatim: solo il markup è
stato ripulito (stili, classi, commenti wp-block, iframe di embed, paragrafi vuoti).

- Articoli preparati: **30** (A 7, B 11, C 12); D: 2 (1 duplicato → 301 al gemello, 1 non ripubblicato → 301 generico a /it/news).
- Immagini: 30 in evidenza + immagini nel testo, convertite in WebP (max 1200 px, q80) in `public/archive/wp/`.
- Link esterni: verificati con HEAD (timeout 5 s) il 2026-12-17; "non verificabile" = il sito rifiuta HEAD o risponde lento, non per forza rotto.
- Diritti immagini: **nessuna verificata**. Le note sotto segnalano quelle che sembrano foto di stampa, di terzi o stock.
- Quasi tutti gli articoli parlano di Nuvolab (nome precedente) e della "Tribù": contesto storico, testo non modificato.
- Alt text: 30 immagini in evidenza su 30 non avevano un alt su WordPress: rese decorative (`alt=""`), il titolo è subito sopra. Da scrivere se l’immagine viene tenuta.
- SEO: i title/description Yoast erano quelli generici del sito (tranne 1): usati titolo ed estratto dell’articolo.

| # | Pr. | Slug | Nuovo URL | Immagini | Link riscritti | Problemi |
|---|---|---|---|---|---|---|
| 1 | B | `i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic` | `/it/news/archivio/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic` | 1 | 0 (esterni 2) | dati superati (quote di mercato 2015, previsioni "entro il 2018"); immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare; link rotti: noonic.com (404), nuvolab.com (404) |
| 2 | B | `ogni-startup-innovativa-occupa-solo-tre-persone` | `/it/news/archivio/ogni-startup-innovativa-occupa-solo-tre-persone` | 1 | 0 (esterni 1) | dati superati (startup innovative a giugno 2016, investimenti 2016); immagine: ritaglio di giornale (diritti dell’editore), da sostituire o autorizzare (Il Sole 24 Ore); 1 link non verificabili |
| 3 | A | `le-startup-devono-fare-i-soldi-non-raccoglierli` | `/it/news/archivio/le-startup-devono-fare-i-soldi-non-raccoglierli` | 1 | 0 (esterni 2) | immagine: GIF animata tratta da un film/serie, diritti di terzi: da sostituire; 1 link non verificabili |
| 4 | D | `incubatori-certificati-con-lobbligo-di-metratura-a-500mq-il-mise-certifica-la-sua-visione-superficiale-del-mondo-startup` | `— (/it/news)` | 0 | — | non ripubblicato: resta il 301 generico → `/it/news`; norme 2017 sugli incubatori certificati (MISE) superate |
| 5 | A | `in-tribe-we-trust` | `/it/news/archivio/in-tribe-we-trust` | 1 | 0 (esterni 7) | immagine: GIF animata stock/terzi (uomo sotto la pioggia), diritti da verificare; marchio precedente "Nuvolab"/"Tribù"; link rotti: nuvolab.com (404); 1 link non verificabili |
| 6 | C | `zanzexvi` | `/it/news/archivio/zanzexvi` | 1 | 0 (esterni 3) | invito a prenotare al ristorante: verificare che l’attività sia ancora aperta; immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare; link rotti: www.noonic.com (404) |
| 7 | B | `this-is-not-a-new-tribes-startup` | `/it/news/archivio/this-is-not-a-new-tribes-startup` | 1 | 0 (esterni 2) | dati di settore 2017; sito della startup non più online; link rotti: nuvolab.com (404), www.thisisnotasushibar.com (dominio inesistente) |
| 8 | C | `sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu` | `/it/news/archivio/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu` | 1 | 0 (esterni 2) | immagine con logo Salesforce (marchio di terzi) |
| 9 | B | `rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker` | `/it/news/archivio/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker` | 1 | 0 (esterni 7) | in parte sovrapposto a "exit-coppalandini-e-crowdchicken" (stessa notizia, 2017 e 2021); link rotti: nuvolab.com (404), nuvolab.com (404), nuvolab.com (404); 1 link non verificabili |
| 10 | D | `exit-coppalandini-e-crowdchicken-la-rassegna-stampa` | `→ /it/news/archivio/exit-coppalandini-e-crowdchicken` | 0 | — | duplicato: non ripubblicato, 301 → `/it/news/archivio/exit-coppalandini-e-crowdchicken` |
| 11 | C | `mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate` | `/it/news/archivio/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate` | 1 | 0 (esterni 3) | call scaduta (candidature fino all’11 febbraio 2018), link di iscrizione rotti; immagine: banner dell’evento co-firmato Assolombarda, diritti da verificare; link rotti: www.mobilityconference.it (404), www.mobilityconference.it (404) |
| 12 | B | `this-is-not-a-round` | `/it/news/archivio/this-is-not-a-round` | 1 | 0 (esterni 1) | round 2018 (cifre datate); immagine: illustrazione di origine sconosciuta, diritti da verificare; link rotti: www.thisisnotasushibar.com (dominio inesistente) |
| 13 | C | `il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione` | `/it/news/archivio/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione` | 1 | 0 (esterni 2) | dati del report 2017; il link al report non funziona più; link rotti: www.instilla.it (404) |
| 14 | B | `mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite` | `/it/news/archivio/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite` | 1 | 0 (esterni 2) | round 2018 "in dirittura d’arrivo": esito non indicato; comunicato PDF non più disponibile; immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare; link rotti: nuvolab.com (404) |
| 15 | C | `un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia` | `/it/news/archivio/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia` | 1 | 0 (esterni 3) | testo in stile articolo di stampa con citazioni: verificare che non sia ripreso da una testata; immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare; link rotti: nuvolab.com (404) |
| 16 | C | `abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87` | `/it/news/archivio/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87` | 1 | 0 (esterni 2) | metriche 2018 di un cliente (55%→87%): datate; immagine: sembra stock/terzi, diritti da verificare |
| 17 | C | `nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd` | `/it/news/archivio/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd` | 1 | 0 (esterni 2) | cifre Mamacrowd 2018; immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare |
| 18 | C | `design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd` | `/it/news/archivio/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd` | 1 | 0 (esterni 1) | testo incompleto: "Di seguito il comunicato stampa…" ma il comunicato non c’è nell’export; immagine con loghi DIS/Mamacrowd (marchi di terzi); 1 link non verificabili |
| 19 | C | `le-startup-faticano-a-trovare-risposte` | `/it/news/archivio/le-startup-faticano-a-trovare-risposte` | 1 | 0 (esterni 1) | immagine: ritaglio di giornale (diritti dell’editore), da sostituire o autorizzare (Corriere della Sera) |
| 20 | A | `come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione` | `/it/news/archivio/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione` | 2 | 0 (esterni 1) | immagine: sembra stock/terzi, diritti da verificare (cielo); link rotti: nuvolab.com (404) |
| 21 | C | `round-da-12-milioni-di-euro-per-banale-comunicato-stampa` | `/it/news/archivio/round-da-12-milioni-di-euro-per-banale-comunicato-stampa` | 1 | 0 (esterni 1) | comunicato PDF non più disponibile; immagine: foto del team Banale (probabile foto stampa), diritti da verificare; link rotti: nuvolab.com (404) |
| 22 | A | `lindustria-del-fashion-tra-presente-futuro-e-startup` | `/it/news/archivio/lindustria-del-fashion-tra-presente-futuro-e-startup` | 1 | 10 (esterni 7) | dati di settore 2012–2018 superati; immagine: sembra stock/terzi, diritti da verificare (nome file in stile Pixabay); 10 link di note puntavano a un dominio di test (nuvolab.noonicbeta.com): resi ancore interne; 1 link non verificabili |
| 23 | C | `nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online` | `/it/news/archivio/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online` | 1 | 0 (esterni 1) | comunicato PDF non più disponibile; link rotti: nuvolab.com (404) |
| 24 | A | `venture-acceleration-come-sviluppare-una-startup-da-1-a-10` | `/it/news/archivio/venture-acceleration-come-sviluppare-una-startup-da-1-a-10` | 2 | 0 (esterni 14) | bando Climate-KIC 2019–2020 chiuso; link candidatura Nuvolab rotto; alcuni siti di startup citate non esistono più; immagine: sembra stock/terzi, diritti da verificare (nome file in stile Pixabay, soggetto non pertinente); link rotti: nuvolab.com (404), www.agmageopolimeri.com (dominio inesistente), www.popsmart.it (404), it.zero3.cloud (dominio inesistente), www.art-er.it (404), nuvolab.com (404); 1 link non verificabili |
| 25 | C | `nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa` | `/it/news/archivio/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa` | 1 | 0 (esterni 1) | comunicato PDF non più disponibile; il progetto "rainforest" oggi è Italian Rainforest: valutare una nota di contesto; link rotti: nuvolab.com (404) |
| 26 | B | `exit-coppalandini-e-crowdchicken` | `/it/news/archivio/exit-coppalandini-e-crowdchicken` | 1 | 0 (esterni 3) | riporta ampi brani di articoli di StartupBusiness ed EconomyUp: verificare il diritto di citazione; autore mostrato "admin_rainmakers" (nome utente WordPress); 1 link non verificabili |
| 27 | B | `exit-instilla` | `/it/news/archivio/exit-instilla` | 1 | 0 (esterni 5) | link a Facebook con parametri di tracciamento (__cft__, fbclid) mantenuti verbatim: valutare la pulizia; riporta un titolo di Engage; autore mostrato "admin_rainmakers" (nome utente WordPress) |
| 28 | B | `round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay` | `/it/news/archivio/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay` | 1 | 0 (esterni 2) | round 2020; 1 embed (iframe) rimossi: resta il link testuale; autore mostrato "admin_rainmakers" (nome utente WordPress); 1 link non verificabili |
| 29 | B | `round-di-200-mila-euro-per-cop-chi-odia-paga` | `/it/news/archivio/round-di-200-mila-euro-per-cop-chi-odia-paga` | 1 | 0 (esterni 2) | autore mostrato "admin_rainmakers" (nome utente WordPress); 1 link non verificabili |
| 30 | A | `rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione` | `/it/news/archivio/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione` | 1 | 1 (esterni 9) | contenuto di tesi ancora attuale; "prossimi 10 anni" dal 2021; 2 link non verificabili |
| 31 | A | `industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese` | `/it/news/archivio/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese` | 1 | 0 (esterni 4) | call for ideas con scadenza "15 ottobre" chiusa; stime Roland Berger 2014; immagine: sembra stock/terzi, diritti da verificare (illustrazione); link rotti: nuvolab.com (404) |
| 32 | B | `nasce-ncode-startup-italiana-nocode-nata-da-rainmakers` | `/it/news/archivio/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers` | 1 | 0 (esterni 1) | previsioni Forrester/Gartner al 2024–2025 ormai passate; immagine: foto di persone di una startup del portfolio, consenso/diritti da verificare |

## Link esterni con problemi

- non verificabile (401): http://blogs.wsj.com/accelerators/2013/06/24/steve-blank-the-6-types-of-startups-2/
- non verificabile (403): http://blog.startupitalia.eu/82446-20170120-francesco-inguscio-nuvolab-magia-startup-fare-soldi-call
- non verificabile (403): http://www.chiodiapaga.it/
- non verificabile (403): https://startupitalia.eu/116921-20191028-chi-odia-paga-ecco-la-startup-legaltech-per-denunciare-gli-insulti-sui-social
- non verificabile (403): https://startupitalia.eu/141129-20201116-kampaay-startup-event-as-service-chiude-un-round-580-mila-euro
- non verificabile (403): https://www.designitalianshoes.com/it
- non verificabile (405): https://www.linkedin.com/in/italianrainmaker/
- non verificabile (500): https://www.synapsees.com/
- non verificabile (timeout 5 s): http://crowdchicken.com/
- rotto (404): http://noonic.com/en
- rotto (404): http://www.mobilityconference.it/Call.html
- rotto (404): http://www.mobilityconference.it/Iscrizione-Call.html
- rotto (404): http://www.noonic.com/en
- rotto (404): http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/
- rotto (404): https://nuvolab.com/candidatura-innovation-advisory/
- rotto (404): https://nuvolab.com/fondatori/#coppa
- rotto (404): https://nuvolab.com/fondatori/#landini
- rotto (404): https://nuvolab.com/tasso-di-occupazione-nelle-startup/
- rotto (404): https://nuvolab.com/tribu/
- rotto (404): https://nuvolab.com/venture-acceleration/
- rotto (404): https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf
- rotto (404): https://nuvolab.com/wp-content/uploads/2018/04/CS_Mapadore_fundraising_Gartner_final.pdf
- rotto (404): https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf
- rotto (404): https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf
- rotto (404): https://nuvolab.com/wp-content/uploads/2019/11/IMG_20191017_102516.jpg
- rotto (404): https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf
- rotto (404): https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/
- rotto (404): https://www.art-er.it/2019/06/climate-kic-startup-accelerator-italy-2019-2020/#toggle-id-3
- rotto (404): https://www.instilla.it/report-startup-2017
- rotto (dominio inesistente): http://it.zero3.cloud/
- rotto (dominio inesistente): http://www.thisisnotasushibar.com/
- rotto (dominio inesistente): https://www.agmageopolimeri.com/

