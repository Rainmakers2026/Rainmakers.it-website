# Archivio WordPress: link esterni rotti e sostituti proposti

Ricontrollo del 2026-12-17 (curl, timeout 15–20 s, redirect seguiti, prima HEAD poi GET, user agent da browser).
Copie d'archivio cercate con l'API Wayback Machine (`https://archive.org/wayback/available?url=…&timestamp=<data articolo>`)
e con l'indice CDX, scegliendo la copia **più vicina alla data dell'articolo** (non la più recente: per alcuni domini
scaduti la copia recente mostra un sito diverso o spam).

**Approvata da Charlotte e applicata il 2026-12-21** (dati in `scripts/archive/wp-editorial-decisions.ts` →
`npm run -s archive:build`). Righe 2, 3 e 4: non applicate perché riguardano solo articoli esclusi (C1, C3). Riga 15:
copia Wayback aperta il 2026-12-21 (risposta 200, PDF), quindi usata. Riga 18: usata la copia Wayback (l'alternativa
interna, zanzexvi, è esclusa). Dalla tabella "non verificabili" sono state applicate solo le copie Wayback di
crowdchicken.com e del link blog.startupitalia.eu; le altre righe (opzionali) non sono state toccate.

Documento operativo collegato: [`docs/marketing/ARCHIVIO_WORDPRESS_CHARLOTTE.md`](../../docs/marketing/ARCHIVIO_WORDPRESS_CHARLOTTE.md).

## Riepilogo

- Link rotti segnalati da `PREPARATION_REPORT.md`: **23** (URL distinti). Ricontrollati oggi: **23 su 23 ancora rotti**.
- **4** recuperabili con un **nuovo URL ufficiale** (stesso soggetto, sito attuale).
- **15** recuperabili con una **copia Wayback Machine**.
- **4** da **rimuovere** (il link diventa testo semplice): 2 sono moduli/inviti scaduti (copia Wayback esistente ma
  inutile per il lettore), **2 non hanno alcuna copia** (non recuperabili).

Legenda tipo: **Nuovo URL** = stesso contenuto/soggetto all'indirizzo attuale · **Wayback** = copia storica su
web.archive.org · **Rimuovere** = togliere il link, lasciare il testo.

## Tabella: 23 link rotti

| # | Articolo (slug) | Link originale | Stato oggi | Sostituto proposto | Tipo |
|---|---|---|---|---|---|
| 1 | i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic | `http://noonic.com/en` | 404 | https://noonic.com/ (sito attuale di Noonic, Padova; la sezione /en non esiste più). In alternativa: https://web.archive.org/web/20160611122029/http://noonic.com/en | Nuovo URL |
| 2 | zanzexvi | `http://www.noonic.com/en` | 404 | https://noonic.com/ (come sopra). Alternativa: https://web.archive.org/web/20170607144941/http://noonic.com/en | Nuovo URL |
| 3 | mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate (ancora "sito") | `http://www.mobilityconference.it/Call.html` | 404 | https://web.archive.org/web/20180121225916/http://www.mobilityconference.it/Call.html (titolo verificato: "CALL 4X4: MUOVERSI NEL FUTURO CON LE STARTUP") | Wayback |
| 4 | mce4x4-2018-… (2 link: "candidature per la call…" e l'URL scritto per esteso) | `http://www.mobilityconference.it/Iscrizione-Call.html` | 404 | Togliere il link: è il modulo di candidatura di una call chiusa l'11/02/2018. Copia esistente, se si preferisce tenerlo: https://web.archive.org/web/20180118185419/http://www.mobilityconference.it/Iscrizione-Call.html | Rimuovere |
| 5 | venture-acceleration-come-sviluppare-una-startup-da-1-a-10 (testo del link: "http://www.popsmart.it") | `http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/` | 404; il dominio oggi è una pagina di parcheggio Aruba | https://web.archive.org/web/20191209045026/http://www.popsmart.it/2019/09/24/pop-smart-ed-il-nuovo-supporto-climate-kic/ (titolo verificato) | Wayback |
| 6 | come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione ("contattaci qui") | `https://nuvolab.com/candidatura-innovation-advisory/` | 404 | Togliere il link (invito a contattare Nuvolab nel 2019, oggi fuorviante). Copia: https://web.archive.org/web/20190823023543/https://nuvolab.com/candidatura-innovation-advisory/ | Rimuovere |
| 7 | rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker ("Marcello") | `https://nuvolab.com/fondatori/#coppa` | 404 | https://web.archive.org/web/20190917083828/https://nuvolab.com/fondatori/ (titolo verificato: "Scopri i fondatori della Tribù dei Rainmaker") | Wayback |
| 8 | rainmaking-time-… ("Andrea") | `https://nuvolab.com/fondatori/#landini` | 404 | stessa copia del n. 7 | Wayback |
| 9 | in-tribe-we-trust ("qui") | `https://nuvolab.com/tasso-di-occupazione-nelle-startup/` | 404 | https://web.archive.org/web/20201202102155/https://nuvolab.com/tasso-di-occupazione-nelle-startup/ (titolo verificato: "Tasso di occupazione nelle startup: poco più di 9mila occupati in tutta Italia") | Wayback |
| 10 | i-fattori-da-considerare-… ("Tribù") | `https://nuvolab.com/tribu/` | 404 | https://web.archive.org/web/20160612111841/http://nuvolab.com/tribu/ (titolo verificato: "La nostra tribù – Nuvolab") | Wayback |
| 11 | venture-acceleration-… ("qui", invito a candidarsi) e industria-4-0-e-open-innovation-… ("acceleratore di startup") | `https://nuvolab.com/venture-acceleration/` | 404 | https://web.archive.org/web/20191118194645/https://nuvolab.com/venture-acceleration/ (titolo verificato). Nell'articolo venture-acceleration il link è un invito a candidarsi: valutare di toglierlo | Wayback |
| 12 | rainmaking-time-… ("Comunicato stampa") | `https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf` | 404 | https://web.archive.org/web/20201202091544/https://nuvolab.com/wp-content/uploads/2017/09/Nuvolab_Exit_CL_CrowdChicken_CS.pdf (PDF aperto, 490 KB) | Wayback |
| 13 | mapadore-round-dinvestimento-di-1-milione-… ("comunicato stampa") | `https://nuvolab.com/wp-content/uploads/2018/04/CS_Mapadore_fundraising_Gartner_final.pdf` | 404 | Nessuna copia (API e indice CDX vuoti). Togliere il link; eventualmente chiedere il PDF a Mapadore/Nuvolab | Rimuovere (non recuperabile) |
| 14 | round-da-12-milioni-di-euro-per-banale-comunicato-stampa ("leggi il comunicato") | `https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf` | 404 | https://web.archive.org/web/20201022114614/https://nuvolab.com/wp-content/uploads/2019/09/20190908_CS_Investimento__banale_final.pdf (PDF aperto, 150 KB) | Wayback |
| 15 | nasce-chi-odia-paga-la-prima-piattaforma-legaltech-… ("comunicato stampa") | `https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf` | 404 | https://web.archive.org/web/20201022113046/https://nuvolab.com/wp-content/uploads/2019/10/20191028_CS_LANCIO_COP.pdf (copia indicata disponibile dall'API; apertura non ricontrollata per limite di richieste di archive.org: aprirla una volta prima di usarla) | Wayback |
| 16 | venture-acceleration-… (link attorno alla foto "Il Nostro CEO Francesco Inguscio durante l'incontro") | `https://nuvolab.com/wp-content/uploads/2019/11/IMG_20191017_102516.jpg` | 404 | Nessuna copia. La foto è già nel sito (copia locale): togliere solo il link attorno all'immagine | Rimuovere (non recuperabile) |
| 17 | nasce-guida-startup-… ("qui") | `https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf` | 404 | https://web.archive.org/web/20201022125203/https://nuvolab.com/wp-content/uploads/2019/12/20191218_guida-startup_CS_final-1.pdf (PDF aperto, 77 KB) | Wayback |
| 18 | this-is-not-a-new-tribes-startup ("ZanzeXVI") e un-anno-di-zanze-xvi-… ("esattamente un anno fa") | `https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/` | 404 | https://web.archive.org/web/20190823024004/https://nuvolab.com/zanze-xvi-innovazione-e-ristorazione-a-venezia-nuova-apertura-ristorante/ (titolo verificato: "Zanze XVI: innovazione e ristorazione a Venezia"). Alternativa interna da valutare: l'articolo d'archivio `/it/news/archivio/zanzexvi` (stesso annuncio, testo diverso) | Wayback |
| 19 | venture-acceleration-… ("cliccando qui", bando) | `https://www.art-er.it/2019/06/climate-kic-startup-accelerator-italy-2019-2020/#toggle-id-3` | 404 | https://www.art-er.it/avvisi-e-gare/altri-avvisi/climate-kic-startup-accelerator-italy-2019-2020 (200, titolo "Climate-KIC Startup Accelerator Italy 2019-2020 – ART-ER": stesso bando sul sito attuale) | Nuovo URL |
| 20 | il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione ("Il secondo report di Instilla") | `https://www.instilla.it/report-startup-2017` | 404 | https://web.archive.org/web/20180208210558/https://www.instilla.it/report-startup-2017 (titolo verificato più tardi: "Report Startup 2017 – Instilla") | Wayback |
| 21 | venture-acceleration-… ("ZERO 3") | `http://it.zero3.cloud/` | dominio non risolve | https://www.zero3.cloud/ (200: Zero3 srl, "Gas Stabilizer" per il biogas, coerente con la descrizione dell'articolo) | Nuovo URL |
| 22 | this-is-not-a-new-tribes-startup e this-is-not-a-round ("This is not a Sushi Bar") | `http://www.thisisnotasushibar.com/` | dominio non risolve | https://web.archive.org/web/20170710033919/http://www.thisisnotasushibar.com/ (titolo verificato: "Sushi Milano: This is not a Sushi Bar") | Wayback |
| 23 | venture-acceleration-… ("AGMA") | `https://www.agmageopolimeri.com/` | dominio non risolve | https://web.archive.org/web/20191119052109/https://www.agmageopolimeri.com/ (titolo verificato: "A.G.MA. GEOPOLIMERI – Un nuovo modo di costruire"). **Non usare la copia più recente**: dal 2023 il dominio mostra un sito estraneo | Wayback |

## Link segnalati come "non verificabili" (non contati nei 23)

Ricontrollati per completezza. Applicate il 2026-12-21 solo le righe crowdchicken.com e blog.startupitalia.eu (copie
Wayback); le altre non sono state toccate.

| Link | Articoli | Esito oggi | Proposta |
|---|---|---|---|
| `http://crowdchicken.com/` | in-tribe-we-trust, rainmaking-time-…, exit-coppalandini-e-crowdchicken | **ora rotto**: il nome risolve ma il server non risponde (HEAD e GET) | Wayback vicino al 2017: https://web.archive.org/web/20170917183820/http://crowdchicken.com/ (dall'indice CDX, stato 200) |
| `http://blog.startupitalia.eu/82446-20170120-francesco-inguscio-nuvolab-magia-startup-fare-soldi-call` | le-startup-devono-fare-i-soldi-non-raccoglierli | **ora rotto**: errore 522 (server non raggiungibile); l'equivalente su startupitalia.eu risponde 403 | Wayback: https://web.archive.org/web/20170123150348/http://blog.startupitalia.eu/82446-20170120-francesco-inguscio-nuvolab-magia-startup-fare-soldi-call |
| `https://www.synapsees.com/` | venture-acceleration-… | errore 500 | Ricontrollare fra qualche giorno; copia 2019: https://web.archive.org/web/20191207040434/https://www.synapsees.com/ |
| `https://startupitalia.eu/116921-…chi-odia-paga…` | round-di-200-mila-euro-per-cop-chi-odia-paga | funziona (redirect → https://startupitalia.eu/startup/chi-odia-paga-ecco-la-startup-legaltech-per-denunciare-gli-insulti-sui-social/) | opzionale: usare direttamente l'URL finale |
| `https://startupitalia.eu/141129-…kampaay…` | round-da-580-mila-euro-…-kampaay | funziona (redirect → https://startupitalia.eu/economy/economia-digitale/kampaay-la-startup-degli-eventi-digitali-chiude-un-round-da-580-mila-euro/) | opzionale: usare direttamente l'URL finale |
| `https://www.linkedin.com/in/italianrainmaker/` | rainmakers-perche-… | funziona (GET 200; LinkedIn rifiuta solo HEAD) | nessuna |
| `http://blogs.wsj.com/accelerators/2013/06/24/steve-blank-the-6-types-of-startups-2/` | ogni-startup-innovativa-occupa-solo-tre-persone | redirect al nuovo URL WSJ, poi 401 (contenuto a pagamento) | nessuna: il contenuto esiste dietro paywall |
| `http://www.chiodiapaga.it/` | rainmakers-perche-… | 403 (protezione anti-bot) | verificare a mano nel browser; copia 2021: https://web.archive.org/web/20210209102054/https://www.chiodiapaga.it/ |
| `https://www.designitalianshoes.com/it` | design-italian-shoes-…, lindustria-del-fashion-… | 403 (protezione anti-bot) | verificare a mano nel browser; copia 2018: https://web.archive.org/web/20180929152846/https://www.designitalianshoes.com/it |

## Aggiornamento 2026-12-22 (controllo link sul sito ufficiale)

| URL originale | Articolo | Problema | Sostituzione (approvata da Charlotte) |
|---|---|---|---|
| `http://www.impresaperimpresa.com/` e `…/#ancora_partecipa` | industria-4-0-e-open-innovation-impresa-x-impresa-… | dominio scaduto: rimanda a una pagina di parcheggio pubblicitaria | https://web.archive.org/web/20201014082740/http://www.impresaperimpresa.com/ (copia del 14/10/2020, "Impresa per Impresa di Confindustria Verona") |
| `https://www.synapsees.com/` | venture-acceleration-come-sviluppare-una-startup-da-1-a-10 | errore 500 (ricontrollato due volte il 22/12) | https://web.archive.org/web/20191207040434/https://www.synapsees.com/ (copia del 07/12/2019) |
