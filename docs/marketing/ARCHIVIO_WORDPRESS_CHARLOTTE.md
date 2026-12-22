# Archivio WordPress: cosa decidere (per Charlotte)

## Decisioni di Charlotte del 21/12/2026

Decisioni prese e applicate il 21/12/2026 (dati: `scripts/archive/wp-editorial-decisions.ts`, rigenerati con
`npm run -s archive:build`). L'archivio resta dietro l'interruttore `NEXT_PUBLIC_WP_ARCHIVE`: acceso in Preview,
spento in Production finché non viene attivato con un passo a parte.

- **Articoli**: pubblicati **25**; **esclusi 5**: C1 ZanzeXVI, C3 MCE4x4 2018, C5 Un anno di Zanze XVI, C7 Nuvolab
  investe in DIS, C8 Design Italian Shoes. Gli esclusi non hanno pagina, non sono nell'elenco né nella sitemap; il loro
  vecchio indirizzo porta (301) alla pagina `/it/news`.
- **Immagini**: nessuna immagine WordPress è usata. Tutti gli articoli (elenco e pagina) hanno la stessa **copertina
  neutra** nello stile del sito (ombrello Rainmakers, "Archivio Rainmakers", anno dell'articolo). Tolte anche le due
  foto nel testo (A3 e A5, con le didascalie). Le copie pubblicate in `public/archive/wp/` sono state cancellate; gli
  originali restano solo nel repository (`content-archive/wordpress/images`, non pubblicato). Per la condivisione sui
  social gli articoli usano l'immagine standard del sito.
- **Link**: approvata e applicata la tabella dei link rotti (nuovi indirizzi, copie Wayback, link tolti lasciando il
  testo), più le copie Wayback per crowdchicken.com (A2, B4, B7) e per il link StartupItalia di A1. La copia Wayback
  del comunicato COP (riga 15) è stata aperta il 21/12: risponde, quindi è usata.
- **Testi**: note brevi in corsivo in testa ad A4, A5, A7, B1, B2, B11, C6 (testo esatto nelle schede); firma
  "Redazione Rainmakers" per B7, B8, B9, B10; parametri di tracciamento Facebook tolti dai link di B8. Nessun altro
  testo modificato.
- **Indicizzazione**: con l'interruttore acceso, l'elenco e i 25 articoli sono indicizzabili e nella sitemap, e ogni
  vecchio indirizzo WordPress porta (301) al proprio articolo. Con l'interruttore spento non cambia nulla.
- **Decisi il 21/12/2026 (seconda risposta)**: B7 con la nota "Il testo riporta brani di un articolo di StartupBusiness,
  citato come fonte."; C9 va bene così (la fonte, il Corriere della Sera, è già nominata nel testo).

Preparato il 2026-12-17. Documento di lavoro: **non pubblica nulla**. Gli articoli storici sono visibili **solo nella
Preview** (interruttore `RM_WP_ARCHIVE` / `NEXT_PUBLIC_WP_ARCHIVE`, spento in Production). Fino al 21/12/2026 erano
`noindex` e fuori sitemap; dopo le decisioni sopra, con l'interruttore acceso sono indicizzabili e in sitemap. Sul sito ufficiale i 32 vecchi indirizzi WordPress portano ancora tutti (301) alla pagina `/it/news`.

## In sintesi: cosa devi decidere

1. **Per ognuno dei 30 articoli** (sotto, divisi in A / B / C): pubblicare così com'è, aggiornare (una nota o un
   taglio), oppure escludere. Spunta una casella per articolo.
2. **Per le immagini**: solo una ha la licenza verificata (Pixabay, A4); le altre 31 hanno diritti d'uso non verificati. Per ognuna scegli: tenerla (dopo aver chiesto il permesso
   a chi l'ha fatta), sostituirla con una copertina neutra nello stile del sito, oppure toglierla. Vedi la sezione
   "Immagini con diritti non verificati".
3. **Per i 23 link esterni rotti**: approvare la tabella dei sostituti
   ([`content-archive/wordpress/BROKEN_LINKS_REPLACEMENTS.md`](../../content-archive/wordpress/BROKEN_LINKS_REPLACEMENTS.md)):
   4 nuovi indirizzi ufficiali, 15 copie d'archivio (Wayback Machine), 4 link da togliere.
4. **Dopo la pubblicazione** (quando lo deciderai): Search Console e aggiornamento delle anteprime di Facebook e
   LinkedIn, passo per passo nelle ultime due sezioni.

**Tempo stimato**

| Attività | Tempo |
|---|---|
| Leggere e decidere i 7 articoli A (testi lunghi, di tesi) | 60–75 min |
| 11 articoli B (tappe del portfolio) | 50–60 min |
| 12 articoli C (comunicati brevi) | 30–40 min |
| Decisioni sulle immagini | 30–45 min (+ i tempi di risposta delle startup a cui chiedere il permesso) |
| Approvare la tabella dei link rotti | 15 min |
| Search Console + anteprime social (dopo il rilascio) | 45–60 min |
| **Totale** | **circa 4 ore**, divisibili in più sessioni |

Tutti i 30 indirizzi Preview elencati sotto sono stati aperti il 2026-12-17: **rispondono tutti 200**. Anche la
pagina elenco https://rainmakers-preview.vercel.app/it/news/archivio risponde 200.

**Problemi comuni a tutti gli articoli** (non li ripeto in ogni scheda):

- **Testo alternativo (alt) mancante**: su WordPress nessuna immagine in evidenza aveva un alt; oggi sono trattate come
  decorative. Se un'immagine viene tenuta, va scritto un alt di una riga (lo scrivi tu o lo propone lo sviluppo, e lo
  approvi tu).
- **Marchio precedente**: quasi tutti i testi parlano di "Nuvolab" e della "Tribù". Il testo è stato lasciato com'era;
  sulla pagina è indicata la data originale. Se vuoi, una sola nota di contesto valida per tutti (da scrivere e
  approvare: non è stata scritta qui per non inventare contenuti).
- **Diritti delle immagini**: verificata solo la licenza di una immagine (dettagli per immagine nella sezione dedicata).

Legenda delle proposte: **Pubblicare così** · **Aggiornare** (cosa) · **Escludere** (resta il redirect generico a
`/it/news`, oppure 410 se lo decidi).

---

## Priorità A: tesi e brand (7)

### A1. LE STARTUP DEVONO FARE I SOLDI, NON RACCOGLIERLI — 01/02/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/le-startup-devono-fare-i-soldi-non-raccoglierli
- Vecchio URL: https://www.rainmakers.it/2017/02/01/le-startup-devono-fare-i-soldi-non-raccoglierli/
- Problemi: link a StartupItalia (blog.startupitalia.eu) oggi non raggiungibile → copia Wayback disponibile.
- Immagine: `magic.gif`, GIF animata tratta da un film o una serie → **diritti di terzi**, quasi certamente non
  utilizzabile.
- Proposta: **Aggiornare** (sostituire l'immagine; link StartupItalia → copia Wayback).
- Decisione (21/12/2026): **Aggiornare** — copertina neutra; link StartupItalia → copia Wayback.

### A2. IN TRIBE WE TRUST — 02/06/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/in-tribe-we-trust
- Vecchio URL: https://www.rainmakers.it/2017/06/02/in-tribe-we-trust/
- Problemi: link rotti a nuvolab.com (tasso di occupazione) e a crowdchicken.com → copie Wayback; nomi "Nuvolab"/"Tribù".
- Immagine: `Rainmaking.gif`, GIF animata (uomo sotto la pioggia), origine sconosciuta: probabile stock o terzi.
- Proposta: **Aggiornare** (immagine; 2 link → Wayback).
- Decisione (21/12/2026): **Aggiornare** — copertina neutra; 2 link → Wayback (nuvolab.com tasso di occupazione, crowdchicken.com).

### A3. COME IL "COLLABORATIVE RAINMAKING" AIUTA LO SVILUPPO DEI PROGETTI D'INNOVAZIONE — 16/04/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione
- Vecchio URL: https://www.rainmakers.it/2019/04/16/come-il-collaborative-rainmaking-aiuta-lo-sviluppo-dei-progetti-dinnovazione/
- Problemi: "contattaci qui" porta a una pagina di candidatura Nuvolab che non esiste più → togliere il link.
- Immagini: in evidenza `Sky.png` (cielo con nuvole, sembra stock, fonte sconosciuta); nel testo
  `Inguscio-Bosio-Nuvolab-Mapadore` (foto di persone, Nuvolab/Mapadore; fotografo sconosciuto). Anche l'immagine nel
  testo non ha alt.
- Proposta: **Aggiornare** (togliere il link; copertina neutra al posto del cielo; foto nel testo solo con consenso).
- Decisione (21/12/2026): **Aggiornare** — link "contattaci qui" tolto (il testo resta); foto Inguscio-Bosio nel testo tolta con la didascalia; copertina neutra.

### A4. L'INDUSTRIA DEL FASHION TRA PRESENTE, FUTURO E STARTUP — 01/10/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/lindustria-del-fashion-tra-presente-futuro-e-startup
- Vecchio URL: https://www.rainmakers.it/2019/10/01/lindustria-del-fashion-tra-presente-futuro-e-startup/
- Problemi: dati di settore 2012–2018 superati; le note a piè di pagina puntavano a un sito di test (già trasformate in
  rimandi interni); sito di Design Italian Shoes da verificare a mano (blocca i controlli automatici).
- Immagine: `smart-watch-821557_640`, foto **Pixabay n. 821557** ("Smartwatch with weather forecast on wrist",
  utente fancycrave1, Pixabay Content License): fonte verificata il 2026-12-17. Mostra un orologio di marca: va bene
  come illustrazione editoriale, non per pubblicità.
- Proposta: **Aggiornare** (nota "dati del 2019" in testa; immagine utilizzabile se confermi la fonte Pixabay).
- Decisione (21/12/2026): **Aggiornare** — nota in testa "Articolo pubblicato nel 2019: dati e riferimenti si riferiscono a quel periodo."; copertina neutra (anche la foto Pixabay non è usata).

### A5. VENTURE ACCELERATION: COME SVILUPPARE UNA STARTUP DA 1 A 10 — 28/11/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/venture-acceleration-come-sviluppare-una-startup-da-1-a-10
- Vecchio URL: https://www.rainmakers.it/2019/11/28/venture-acceleration-come-sviluppare-una-startup-da-1-a-10/
- Problemi: bando Climate-KIC 2019–2020 chiuso; **7 link rotti** (nuovo URL per ART-ER e Zero3; Wayback per Pop&Smart,
  AGMA, Nuvolab; da togliere il link attorno alla foto); Synapsees risponde con errore 500.
- Immagini: in evidenza `fashiontech_3476369_1280` (foto "Contract" in stile **Pixabay n. 3476369**, ma la pagina
  Pixabay oggi non esiste più: licenza **non verificabile**; soggetto poco pertinente). Nel testo
  `IMG_20191017_102516` (foto scattata dal team Nuvolab all'evento ASTER del 17/10/2019, con persona riconoscibile e
  loghi sulla slide: probabilmente propria, da confermare).
- Proposta: **Aggiornare** (link come da tabella; copertina neutra; nota "bando chiuso").
- Decisione (21/12/2026): **Aggiornare** — link come da tabella (ART-ER e Zero3 nuovi URL; Pop&Smart, AGMA, Nuvolab → Wayback; tolto il link attorno alla foto); foto IMG_20191017_102516 tolta con la didascalia; nota "Articolo pubblicato nel 2019: il bando descritto è chiuso."; copertina neutra. Synapsees non toccato.

### A6. Rainmakers: perché con imprenditoria e innovazione possiamo cambiare la nostra nazione in una sola generazione — 12/02/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione
- Vecchio URL: https://www.rainmakers.it/2021/02/12/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione/
- Problemi: tesi ancora attuale; "prossimi 10 anni" contati dal 2021; chiodiapaga.it da verificare a mano (blocca i
  controlli automatici).
- Immagine: `rnmkrs_page-0001`, foto di gruppo del team con logo Rainmakers: **materiale Rainmakers**; confermare chi
  l'ha scattata e che le persone ritratte siano d'accordo.
- Proposta: **Pubblicare così** (dopo la conferma sulla foto). È l'articolo più adatto a essere ripreso.
- Decisione (21/12/2026): **Pubblicare così** — con la copertina neutra (la foto del team non è usata).

### A7. INDUSTRIA 4.0 E OPEN INNOVATION: IMPRESA X IMPRESA UN'OPPORTUNITA' PER TUTTO IL PAESE — 07/05/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese
- Vecchio URL: https://www.rainmakers.it/2021/05/07/industria-4-0-e-open-innovation-impresa-x-impresa-unopportunita-per-tutto-il-paese/
- Problemi: call for ideas con scadenza "15 ottobre" chiusa; stime Roland Berger 2014; link a nuvolab.com rotto → Wayback.
- Immagine: `Immagine1` (illustrazione vettoriale di una stretta di mano uomo/robot, stile banca d'immagini; fonte
  sconosciuta).
- Proposta: **Aggiornare** (nota "call chiusa"; copertina neutra; link → Wayback).
- Decisione (21/12/2026): **Aggiornare** — nota "Articolo pubblicato nel 2021: la call descritta è chiusa."; link Nuvolab → Wayback; copertina neutra.

---

## Priorità B: tappe del portfolio (11)

### B1. I FATTORI DA CONSIDERARE PER PORTARE LA PROPRIA STARTUP IN INDIA: IL CASO NOONIC — 12/06/2016
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic
- Vecchio URL: https://www.rainmakers.it/2016/06/12/i-fattori-da-considerare-per-portare-la-propria-startup-in-india-il-caso-noonic/
- Problemi: quote di mercato 2015 e previsioni "entro il 2018" superate; 2 link rotti (Noonic → sito attuale noonic.com;
  Nuvolab "Tribù" → Wayback).
- Immagine: `Noonic-Padova-India`, foto di persone di Noonic (startup del portfolio): chiedere il consenso a Noonic.
- Proposta: **Aggiornare** (nota "dati del 2016"; link come da tabella).
- Decisione (21/12/2026): **Aggiornare** — nota "Articolo pubblicato nel 2016: dati e riferimenti si riferiscono a quel periodo."; Noonic → https://noonic.com/; "Tribù" → Wayback; copertina neutra.

### B2. OGNI STARTUP INNOVATIVA OCCUPA SOLO TRE PERSONE — 20/01/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/ogni-startup-innovativa-occupa-solo-tre-persone
- Vecchio URL: https://www.rainmakers.it/2017/01/20/ogni-startup-innovativa-occupa-solo-tre-persone/
- Problemi: dati 2016; link al Wall Street Journal funzionante ma a pagamento.
- Immagine: `Ogni-startup-innovativa-occupa-tre-persone`, **ritaglio de Il Sole 24 Ore**: diritti dell'editore,
  da sostituire (o da autorizzare dall'editore).
- Proposta: **Aggiornare** (sostituire l'immagine; nota "dati del 2016").
- Decisione (21/12/2026): **Aggiornare** — nota "Articolo pubblicato nel 2016: dati e riferimenti si riferiscono a quel periodo." (anno dei dati, come da proposta); copertina neutra al posto del ritaglio.

### B3. THIS IS NOT A (NEW) TRIBE'S STARTUP — 01/07/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/this-is-not-a-new-tribes-startup
- Vecchio URL: https://www.rainmakers.it/2017/07/01/this-is-not-a-new-tribes-startup/
- Problemi: il sito di This is not a Sushi Bar non esiste più; 2 link rotti → Wayback.
- Immagine: `Tinasb-rainmaking-bianco`, grafica promozionale di This is not a Sushi Bar (foto di cibo, logo, ombrello
  Rainmakers): materiale della startup, chiedere il consenso.
- Proposta: **Aggiornare** (link → Wayback; immagine solo con consenso).
- Decisione (21/12/2026): **Aggiornare** — 2 link → Wayback (ZanzeXVI su nuvolab.com, This is not a Sushi Bar); copertina neutra.

### B4. RAINMAKING TIME: LE PRIME DUE EXIT CHE CI CONFERMANO CHE L'ITALIA È PIENA DI RAINMAKER! — 14/09/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker
- Vecchio URL: https://www.rainmakers.it/2017/09/14/rainmaking-time-le-prime-due-exit-che-ci-confermano-che-litalia-e-piena-di-rainmaker/
- Problemi: in parte sovrapposto a B7 (stessa notizia, 2017 e 2021); 4 link rotti a nuvolab.com (fondatori e
  comunicato PDF) → Wayback; crowdchicken.com non risponde → Wayback.
- Immagine: `EXIT-CL-CC-def-Blog`, grafica interna (orologio con ombrello, "It's rainmaking time") con i loghi
  Coppa+Landini e CrowdChicken: **materiale Rainmakers/Nuvolab**; i loghi sono delle aziende citate (uso descrittivo).
- Proposta: **Aggiornare** (link come da tabella). Valutare se tenere solo uno fra B4 e B7.
- Decisione (21/12/2026): **Aggiornare** — link fondatori e comunicato PDF → Wayback; crowdchicken.com → Wayback; copertina neutra. Tenuti sia B4 sia B7.

### B5. THIS IS NOT A ROUND — 02/02/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/this-is-not-a-round
- Vecchio URL: https://www.rainmakers.it/2018/02/02/this-is-not-a-round/
- Problemi: cifre del round 2018; link al sito della startup → Wayback.
- Immagine: `unnamed-800x423` (illustrazione di un pesce-salvadanaio), origine sconosciuta.
- Proposta: **Aggiornare** (copertina neutra; link → Wayback).
- Decisione (21/12/2026): **Aggiornare** — copertina neutra; link This Is Not A Sushi Bar → Wayback.

### B6. MAPADORE, ROUND D'INVESTIMENTO DI 1 MILIONE PER GARTNER È AL TOP MONDIALE FRA LE SOLUZIONI PER OTTIMIZZARE LE VENDITE — 26/04/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite
- Vecchio URL: https://www.rainmakers.it/2018/04/26/mapadore-round-dinvestimento-di-1-milione-per-gartner-e-al-top-mondiale-fra-le-soluzioni-per-ottimizzare-le-vendite/
- Problemi: round "in dirittura d'arrivo" senza esito; il comunicato PDF **non è recuperabile** (nessuna copia) →
  togliere il link.
- Immagine: `Inguscio-Bosio-Nuvolab-Mapadore`, foto di persone (Nuvolab/Mapadore), fotografo sconosciuto.
- Proposta: **Aggiornare** (togliere il link al PDF; immagine solo con consenso) oppure **Escludere** se l'esito del
  round non si può indicare.
- Decisione (21/12/2026): **Aggiornare** — link al comunicato PDF tolto (testo mantenuto); copertina neutra.

### B7. EXIT COPPA+LANDINI E CROWDCHICKEN — 02/02/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/exit-coppalandini-e-crowdchicken
- Vecchio URL: https://www.rainmakers.it/2021/02/02/exit-coppalandini-e-crowdchicken/
- Problemi: riporta ampi brani di StartupBusiness ed EconomyUp (verificare il diritto di citazione); autore mostrato
  "admin_rainmakers" (nome utente WordPress); crowdchicken.com non risponde → Wayback.
- Immagine: `News-1-1`, ritratto di Francesco Inguscio con logo Nuvolab: materiale Nuvolab/Rainmakers, fotografo
  sconosciuto.
- Proposta: **Aggiornare** (firma "Redazione Rainmakers"; accorciare le citazioni o indicarne chiaramente la fonte).
- Decisione (21/12/2026): **Aggiornare** — firma "Redazione Rainmakers"; crowdchicken.com → Wayback; copertina neutra. Citazioni non tagliate. Nota in testa (approvata da Charlotte): "Il testo riporta brani di un articolo di StartupBusiness, citato come fonte." (EconomyUp non compare nel testo).

### B8. EXIT INSTILLA — 02/02/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/exit-instilla
- Vecchio URL: https://www.rainmakers.it/2021/02/02/exit-instilla/
- Problemi: link a Facebook con parametri di tracciamento; riprende un titolo di Engage; autore "admin_rainmakers".
- Immagine: `News-2`, grafica "#Exit" con razzo disegnato (clipart, fonte sconosciuta) e **logo Instilla** (marchio di
  terzi, uso descrittivo).
- Proposta: **Aggiornare** (pulire i link Facebook; firma; copertina neutra o permesso di Instilla per il logo).
- Decisione (21/12/2026): **Aggiornare** — link Facebook ripuliti dai parametri di tracciamento (4) e fbclid tolto dal link Engage; firma "Redazione Rainmakers"; copertina neutra.

### B9. Round da 580 mila euro per la startup della tribe Rainmakers Kampaay — 02/02/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay
- Vecchio URL: https://www.rainmakers.it/2021/02/02/round-da-580-mila-euro-per-la-startup-della-tribe-rainmakers-kampaay/
- Problemi: round 2020; video incorporato rimosso (resta il link); il link StartupItalia funziona tramite redirect;
  autore "admin_rainmakers".
- Immagine: `News-3`, grafica di marca **Kampaay** (logo e slogan): materiale della startup.
- Proposta: **Aggiornare** (firma). Immagine: tenerla con l'ok di Kampaay.
- Decisione (21/12/2026): **Aggiornare** — firma "Redazione Rainmakers"; copertina neutra.

### B10. Round di 200 mila euro per COP – Chi Odia Paga — 02/02/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/round-di-200-mila-euro-per-cop-chi-odia-paga
- Vecchio URL: https://www.rainmakers.it/2021/02/02/round-di-200-mila-euro-per-cop-chi-odia-paga/
- Problemi: autore "admin_rainmakers"; link funzionanti.
- Immagine: `News-4`, screenshot del sito di Chi Odia Paga (startup nata da Rainmakers) con illustrazioni di origine
  non indicata.
- Proposta: **Aggiornare** (firma). Immagine: confermare con COP.
- Decisione (21/12/2026): **Aggiornare** — firma "Redazione Rainmakers"; copertina neutra.

### B11. Nasce "Ncode", la prima startup in Italia ad usare lo sviluppo No Code per aiutare imprenditori e professionisti — 18/05/2021
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers
- Vecchio URL: https://www.rainmakers.it/2021/05/18/nasce-ncode-startup-italiana-nocode-nata-da-rainmakers/
- Problemi: previsioni Forrester/Gartner al 2024–2025 ormai passate.
- Immagine: `Ncode_founder`, foto in studio dei due fondatori con maglie Ncode: foto stampa della startup, fotografo
  sconosciuto.
- Proposta: **Aggiornare** (nota "previsioni del 2021"; immagine con l'ok di Ncode).
- Decisione (21/12/2026): **Aggiornare** — nota "Articolo pubblicato nel 2021: previsioni e riferimenti si riferiscono a quel periodo."; copertina neutra.

---

## Priorità C: comunicati brevi e notizie datate (12)

Proposta generale per i C: pubblicarli in forma compatta, oppure escluderli e lasciare il redirect generico.

### C1. ZANZEXVI — 07/06/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/zanzexvi
- Vecchio URL: https://www.rainmakers.it/2017/06/07/zanzexvi/
- Problemi: invito a prenotare al ristorante (verificare che sia ancora aperto, altrimenti togliere l'invito); Noonic
  → sito attuale.
- Immagine: `ZanzeXVI_Nuvolab`, foto di persone del progetto: chiedere il consenso.
- Proposta: **Aggiornare** (o **Escludere** se il ristorante ha chiuso).
- Decisione (21/12/2026): **Escludere** — nessuna pagina; il vecchio indirizzo porta a /it/news.

### C2. SALES EFFICIENCY E SCALABILITÀ: MAPADORE ENTRA NELLA TRIBÙ — 23/08/2017
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu
- Vecchio URL: https://www.rainmakers.it/2017/08/23/sales-efficiency-e-scalabilita-mapadore-entra-nella-tribu/
- Problemi: nessun link rotto.
- Immagine: `mapadore-salesforce-partner`, grafica con **logo Salesforce** (marchio di terzi).
- Proposta: **Pubblicare così** con copertina neutra al posto della grafica.
- Decisione (21/12/2026): **Pubblicare così** — con la copertina neutra.

### C3. MCE4X4 2018: LE STARTUP CHE INNOVANO LA MOBILITÀ INCONTRANO LE CORPORATE — 10/01/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate
- Vecchio URL: https://www.rainmakers.it/2018/01/10/mce4x4-2018-le-startup-che-innovano-la-mobilita-incontrano-le-corporate/
- Problemi: call scaduta (11/02/2018); 3 link rotti (pagina della call → Wayback; modulo d'iscrizione → togliere).
- Immagine: `Twitter_2018`, banner dell'evento co-firmato Assolombarda / Camera di Commercio / Nuvolab: diritti da
  verificare con Assolombarda.
- Proposta: **Escludere** (contenuto superato) oppure **Aggiornare** (nota "call chiusa").
- Decisione (21/12/2026): **Escludere** — nessuna pagina; il vecchio indirizzo porta a /it/news.

### C4. IL REPORT SULLA DIGITALIZZAZIONE DELLE STARTUP ITALIANE 2017 – SECONDA EDIZIONE — 09/02/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione
- Vecchio URL: https://www.rainmakers.it/2018/02/09/il-report-sulla-digitalizzazione-delle-startup-italiane-2017-seconda-edizione/
- Problemi: dati 2017; link al report Instilla rotto → Wayback.
- Immagine: `pagina-report-05`, illustrazione presa dal report di Instilla (materiale di terzi).
- Proposta: **Aggiornare** (link → Wayback; copertina neutra).
- Decisione (21/12/2026): **Aggiornare** — link al report Instilla → Wayback; copertina neutra.

### C5. UN ANNO DI ZANZE XVI, L'OSTERIA MODERNA DOVE LA CUCINA STELLATA SPOSA LA TECNOLOGIA — 08/06/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia
- Vecchio URL: https://www.rainmakers.it/2018/06/08/un-anno-di-zanze-xvi-losteria-moderna-dove-la-cucina-stellata-sposa-la-tecnologia/
- Problemi: testo in stile articolo di giornale con citazioni (verificare che non sia ripreso da una testata); link a
  nuvolab.com → Wayback (o rimando interno a C1).
- Immagine: `ZanzeXVI-1-anno-Nuvolab`, foto di persone: chiedere il consenso.
- Proposta: **Aggiornare** dopo la verifica sull'origine del testo; altrimenti **Escludere**.
- Decisione (21/12/2026): **Escludere** — nessuna pagina; il vecchio indirizzo porta a /it/news.

### C6. ABITARE IN SCEGLIE MAPADORE: MENO TELEFONATE E PIÙ CONVERSIONI (DAL 55% ALL'87%) — 03/07/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87
- Vecchio URL: https://www.rainmakers.it/2018/07/03/abitare-in-sceglie-mapadore-meno-telefonate-e-piu-conversioni-dal-55-all87/
- Problemi: metriche 2018 di un cliente.
- Immagine: `Mapadore-Abitare-In`, foto professionale di tre persone in uno showroom: fonte sconosciuta (forse
  materiale stampa di Abitare In): persone riconoscibili, rischio alto.
- Proposta: **Aggiornare** (copertina neutra; nota "dati del 2018").
- Decisione (21/12/2026): **Aggiornare** — nota "Articolo pubblicato nel 2018: dati e riferimenti si riferiscono a quel periodo."; copertina neutra.

### C7. NUVOLAB INVESTE IN DIS: PRIMO PROGETTO FASHIONTECH DELLA TRIBÙ E LANCIO DEL CROWDFUNDING SU MAMACROWD — 12/09/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd
- Vecchio URL: https://www.rainmakers.it/2018/09/12/nuvolab-investe-in-dis-primo-progetto-fashiontech-della-tribu-e-lancio-del-crowdfunding-su-mamacrowd/
- Problemi: cifre Mamacrowd 2018.
- Immagine: `DIS-founder-in-store`, foto del fondatore in negozio (materiale DIS): chiedere il consenso.
- Proposta: valutare di **unire** con C8 o **Escludere** (131 parole).
- Decisione (21/12/2026): **Escludere** — nessuna pagina; il vecchio indirizzo porta a /it/news.

### C8. DESIGN ITALIAN SHOES, CROWDFUNDING DI SUCCESSO RACCOLTO IL 264% DELL'OBIETTIVO E LANCIA LA PARTNERSHIP CON MAMACROWD — 21/11/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd
- Vecchio URL: https://www.rainmakers.it/2018/11/21/design-italian-shoes-crowdfunding-di-successo-raccolto-il-264-dellobiettivo-e-lancia-la-partnership-con-mamacrowd/
- Problemi: **testo incompleto** ("Di seguito il comunicato stampa…" ma il comunicato non c'è); 87 parole.
- Immagine: `CS-DIS-MAMACROWD-NUVOLAB`, grafica con loghi DIS / Mamacrowd / Nuvolab (marchi di terzi).
- Proposta: **Escludere** (testo incompleto).
- Decisione (21/12/2026): **Escludere** — nessuna pagina; il vecchio indirizzo porta a /it/news.

### C9. LE STARTUP FATICANO A TROVARE RISPOSTE — 18/12/2018
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/le-startup-faticano-a-trovare-risposte
- Vecchio URL: https://www.rainmakers.it/2018/12/18/le-startup-faticano-a-trovare-risposte/
- Problemi: rinvia al sito della Mobility Conference (oggi edizione diversa).
- Immagine: `Inguscio_CorrieredellaSera`, **ritaglio del Corriere della Sera**: diritti dell'editore, da sostituire.
- Proposta: **Aggiornare** (copertina neutra; citare l'articolo del Corriere come fonte testuale, senza ritaglio).
- Decisione (21/12/2026): **Aggiornare** — copertina neutra al posto del ritaglio. Il testo cita già il Corriere della Sera ("Una riflessione del CEO di Nuvolab, Francesco Inguscio, sul Corriere della Sera", 15 dicembre 2018) ma senza titolo né link: nessun testo aggiunto (confermato da Charlotte: va bene così).

### C10. ROUND DA 1,2 MILIONI DI EURO PER BANALE [COMUNICATO STAMPA] — 25/09/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/round-da-12-milioni-di-euro-per-banale-comunicato-stampa
- Vecchio URL: https://www.rainmakers.it/2019/09/25/round-da-12-milioni-di-euro-per-banale-comunicato-stampa/
- Problemi: comunicato PDF → copia Wayback disponibile.
- Immagine: `Slack-for-iOS-Upload`, foto del team Banale sul divano (foto stampa della startup): chiedere il consenso.
- Proposta: **Aggiornare** (link → Wayback).
- Decisione (21/12/2026): **Aggiornare** — link al comunicato → Wayback; copertina neutra.

### C11. NASCE CHI ODIA PAGA, LA PRIMA PIATTAFORMA LEGALTECH ITALIANA PER DIFENDERSI DALL'ODIO ONLINE — 28/10/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online
- Vecchio URL: https://www.rainmakers.it/2019/10/28/nasce-chi-odia-paga-la-prima-piattaforma-legaltech-italiana-per-difendersi-dallodio-online/
- Problemi: comunicato PDF → copia Wayback. Nota: lo stesso articolo esiste ancora su nuvolab.com/news.
- Immagine: `per-sito-nuvolab`, logo di Chi Odia Paga (startup nata da Rainmakers): rischio basso, confermare con COP.
- Proposta: **Aggiornare** (link → Wayback).
- Decisione (21/12/2026): **Aggiornare** — link al comunicato → Wayback (copia aperta il 21/12/2026: risponde, è il PDF); copertina neutra.

### C12. Nasce Guida Startup, la guida per chi vuole fare startup in Italia [Comunicato Stampa] — 18/12/2019
- Preview: https://rainmakers-preview.vercel.app/it/news/archivio/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa
- Vecchio URL: https://www.rainmakers.it/2019/12/18/nasce-guida-startup-la-guida-per-chi-vuole-fare-startup-in-italia-comunicato-stampa/
- Problemi: comunicato PDF → Wayback; il progetto "rainforest" citato oggi è Italian Rainforest (valutare una nota di
  contesto, da scrivere e approvare).
- Immagine: `GScoverfabook`, copertina grafica "Guida StartUp" (mappa d'Italia): probabilmente prodotta internamente.
- Proposta: **Aggiornare** (link → Wayback; eventuale nota su Italian Rainforest).
- Decisione (21/12/2026): **Aggiornare** — link al comunicato → Wayback; copertina neutra. Nota su Italian Rainforest non scritta (non richiesta).

---

## Priorità D: non ripubblicati (2)

| Articolo | Vecchio URL | Cosa succede oggi | Motivo |
|---|---|---|---|
| INCUBATORI CERTIFICATI: CON L'OBBLIGO DI METRATURA A 500MQ, IL MISE CERTIFICA LA SUA VISIONE "SUPERFICIALE" DEL MONDO STARTUP (01/02/2017) | https://www.rainmakers.it/2017/02/01/incubatori-certificati-con-lobbligo-di-metratura-a-500mq-il-mise-certifica-la-sua-visione-superficiale-del-mondo-startup/ | 301 → `/it/news` (anche in Preview: verificato) | norme 2017 superate, tono polemico verso un ministero |
| EXIT COPPA+LANDINI E CROWDCHICKEN: LA RASSEGNA STAMPA (27/09/2017) | https://www.rainmakers.it/2017/09/27/exit-coppalandini-e-crowdchicken-la-rassegna-stampa/ | in Preview 301 → `/it/news/archivio/exit-coppalandini-e-crowdchicken` (B7, verificato); in Production 301 → `/it/news` | duplicato della notizia B7 |

- Decisione incubatori: [ ] lasciare il redirect a /it/news  [ ] 410 (contenuto ritirato)  [ ] ripubblicare
- Decisione rassegna stampa (21/12/2026): redirect a B7 confermato (proposte del documento accettate).

---

## Immagini con diritti non verificati

Le immagini usate dai 30 articoli sono **32** (30 in evidenza + 2 nel testo). **Nessuna** ha un permesso scritto;
solo una ha una fonte verificata (Pixabay, A4). Quindi **31 immagini hanno diritti non verificati** e una
(`smart-watch`) ha la fonte verificata ma va confermata da te. Nessuna immagine nuova è stata scaricata o aggiunta.

| Rischio | Immagini (articolo) | Cosa fare |
|---|---|---|
| **Alto: di terzi, da sostituire** | `magic.gif` (A1), `Rainmaking.gif` (A2), `Ogni-startup…` ritaglio Il Sole 24 Ore (B2), `Inguscio_CorrieredellaSera` ritaglio (C9), `pagina-report-05` dal report Instilla (C4), `Twitter_2018` banner Assolombarda (C3), `mapadore-salesforce-partner` logo Salesforce (C2), `Mapadore-Abitare-In` foto di persone, fonte ignota (C6) | sostituire con una delle alternative sotto |
| **Medio: stock o origine ignota** | `Sky.png` (A3), `fashiontech_3476369` (A5, pagina Pixabay non più esistente), `Immagine1` (A7), `unnamed-800x423` (B5), clipart razzo in `News-2` (B8) | sostituire con una copertina neutra, oppure ritrovare la fonte originale e la sua licenza |
| **Medio: materiale delle startup del portfolio** (persone riconoscibili, loghi) | `Noonic-Padova-India` (B1), `Tinasb-rainmaking-bianco` (B3), `Inguscio-Bosio-Nuvolab-Mapadore` 1210 (B6) e 845 (A3), `News-3` Kampaay (B9), `News-4` COP (B10), `Ncode_founder` (B11), `ZanzeXVI_Nuvolab` (C1), `ZanzeXVI-1-anno-Nuvolab` (C5), `DIS-founder-in-store` (C7), `CS-DIS-MAMACROWD-NUVOLAB` (C8), `Slack-for-iOS-Upload` team Banale (C10), `per-sito-nuvolab` logo COP (C11), logo Instilla in `News-2` (B8) | email breve alla startup per l'ok scritto all'uso in archivio; se non arriva, copertina neutra |
| **Basso: materiale Rainmakers/Nuvolab** | `rnmkrs_page-0001` foto del team (A6), `EXIT-CL-CC-def-Blog` (B4), `News-1-1` ritratto Inguscio (B7), `IMG_20191017_102516` foto all'evento ASTER (A5, nel testo), `GScoverfabook` Guida Startup (C12) | confermare internamente chi ha scattato/creato e il consenso delle persone ritratte |
| **Fonte verificata** | `smart-watch-821557_640` (A4): Pixabay, Pixabay Content License | confermare; nessuna attribuzione obbligatoria |

### Alternative utilizzabili (proposte, nessuna aggiunta)

1. **Foto proprie di Rainmakers**: le più sicure (team, eventi, uffici). Serve solo sapere chi le ha scattate e avere
   il consenso delle persone riconoscibili.
2. **Copertina neutra generata nello stile del sito**: un'immagine tipografica uguale per tutto l'archivio (colori
   del sito, titolo o anno dell'articolo, ombrello Rainmakers). Nessun diritto di terzi; la prepara lo sviluppo su tua
   richiesta. È la soluzione più rapida per tutte le immagini ad alto e medio rischio.
3. **Banche d'immagini gratuite**, condizioni lette il 2026-12-17 sulle pagine ufficiali:
   - **Unsplash** (https://unsplash.com/license): uso anche commerciale, senza permesso né attribuzione obbligatoria
     (gradita: "Photo by … on Unsplash"); vietato vendere le foto senza modifiche significative e usarle per creare
     un servizio concorrente. La pagina non parla di persone riconoscibili o marchi: meglio evitare foto con volti o
     loghi in primo piano.
   - **Pexels** (https://www.pexels.com/license/): uso libero, attribuzione non obbligatoria, modifiche permesse;
     vietato mettere in cattiva luce le persone ritratte, far intendere che persone o marchi raccomandino Rainmakers,
     usare le foto come marchio, rivenderle senza modifiche.
   - **Pixabay** (https://pixabay.com/service/license-summary/): uso gratuito, attribuzione non obbligatoria; vietato
     rivendere le immagini così come sono, usare in modo commerciale immagini con marchi riconoscibili, usi
     ingannevoli; la stessa licenza avverte che alcune immagini possono avere diritti di terzi (persone, marchi) da
     verificare. Fanno fede i termini completi (https://pixabay.com/service/terms/).
   - **CC0 / pubblico dominio** (https://creativecommons.org/publicdomain/zero/1.0/deed.it): nessun obbligo; controllare
     comunque che la foto non ritragga persone o marchi.
   Per ogni foto scelta conviene salvare il link della pagina e la data, come prova della licenza.
4. **Kit stampa ufficiali** delle startup o delle aziende citate (es. la sezione "press" o "media kit" dei loro siti):
   utilizzabili solo nei limiti scritti nel kit (di solito: uso editoriale, con crediti, senza modifiche). Se il kit
   non indica condizioni, serve comunque un ok via email.

---

## Search Console (dopo la pubblicazione)

> **Stato 21 dicembre 2026:** passi 1–3 fatti. Proprietà `https://www.rainmakers.it/` verificata con tag HTML (non
> rimuovere `GOOGLE_SITE_VERIFICATION` da `app/[locale]/layout.tsx`), sitemap inviata, indicizzazione richiesta per le
> 4 pagine. Resta il passo 4 (vecchi URL WordPress) fra 2–4 settimane, e i passi sull'archivio dopo la sua approvazione.
> **22 dicembre 2026:** archivio online (ff9f45a). Sitemap reinviata (30 pagine); indicizzazione richiesta per l'elenco
> dell'archivio e per 4 articoli (A6, A1, A2, A5). Resta il passo 4 sui vecchi URL WordPress, circa 5–19 gennaio 2027.

Search Console è lo strumento gratuito di Google per vedere come Google legge il sito: https://search.google.com/search-console

**1. Proprietà per www.rainmakers.it (10 min, una volta sola)**
- Prima chiedi a chi gestisce il sito se la proprietà esiste già: se sì, basta farti aggiungere come utente
  (Impostazioni → Utenti e autorizzazioni). È il caso più rapido.
- Se va creata, Google offre due tipi:
  - **Dominio** (`rainmakers.it`): copre tutto (www e senza www, http e https). Si verifica **solo** aggiungendo un
    record TXT nel DNS del dominio. **Noi non tocchiamo il DNS**: il record lo inserisce il proprietario del dominio /
    chi gestisce il DNS, con il valore che Google mostra.
  - **Prefisso URL** (`https://www.rainmakers.it/`): copre solo quell'indirizzo. Si verifica con un file HTML o un tag
    nel sito (richiede un piccolo intervento dello sviluppo con il normale rilascio), oppure con Google Analytics /
    Tag Manager se già collegati, oppure anche qui con il DNS.
  - Consiglio: **Dominio** se il proprietario del DNS è disponibile; altrimenti **Prefisso URL** `https://www.rainmakers.it/`
    (è l'indirizzo principale: `rainmakers.it` e `http://` portano già lì).

**2. Inviare la sitemap (2 min)**
- Verificata il 2026-12-17: https://www.rainmakers.it/sitemap.xml esiste (risponde 200) ed è indicata anche in
  https://www.rainmakers.it/robots.txt. Oggi contiene 4 pagine: `/it`, `/it/join`, `/en`, `/en/join`.
- In Search Console: menu **Sitemap** → in "Aggiungi una nuova sitemap" scrivi `sitemap.xml` → **Invia**. Dopo qualche
  ora/giorno lo stato deve diventare "Riuscita".
- Le pagine news e l'archivio oggi **non** sono in sitemap e sono `noindex` (anche `/it/news` in Production): è voluto
  finché l'archivio non è approvato. Se approvi la pubblicazione con indicizzazione, va chiesto allo sviluppo di
  togliere il `noindex` e aggiungere le pagine alla sitemap.

**3. Controllo URL delle pagine chiave (10 min)**
- Barra in alto "Controlla qualsiasi URL", una pagina alla volta: https://www.rainmakers.it/it,
  https://www.rainmakers.it/en, https://www.rainmakers.it/it/join, https://www.rainmakers.it/en/join.
- Atteso: "L'URL si trova su Google" o, se è nuovo, **Richiedi indicizzazione** (c'è un limite giornaliero di
  richieste: usarlo solo per queste pagine principali).
- Dopo la pubblicazione dell'archivio: controllare anche 3–5 articoli A, per esempio
  https://www.rainmakers.it/it/news/archivio/rainmakers-perche-con-imprenditoria-e-innovazione-possiamo-cambiare-la-nostra-nazione-in-una-sola-generazione

**4. Vecchi URL WordPress con redirect 301 (10 min, da ripetere dopo 2–4 settimane)**
- Oggi in Production tutti i 32 vecchi indirizzi portano (301) a `/it/news`, che è `noindex`: Google li toglierà
  gradualmente dai risultati. Dopo l'approvazione, 30 porteranno ciascuno al proprio articolo d'archivio.
- Cosa controllare:
  - **Controllo URL** su 2–3 vecchi indirizzi, per esempio https://www.rainmakers.it/2017/06/02/in-tribe-we-trust/ →
    atteso "Pagina con reindirizzamento" e, dopo l'approvazione, la nuova pagina come destinazione.
  - Menu **Pagine** (Indicizzazione) → motivo **"Pagina con reindirizzamento"**: è normale che ci siano i vecchi URL.
    Se compaiono come **"Soft 404"** o **"Non trovata (404)"**, segnalarlo allo sviluppo.
  - Motivo **"Esclusa tramite tag noindex"**: normale per `/it/news` e per l'archivio finché resta noindex.

---

## Aggiornare le anteprime dei link su Facebook e LinkedIn (15–20 min)

> **Stato 21 dicembre 2026:** fatto per /, /it, /en, /it/join, /en/join su Facebook e LinkedIn (anteprime corrette).
> Da ripetere per gli articoli d'archivio dopo la loro pubblicazione.

Quando un link viene condiviso, Facebook e LinkedIn mostrano titolo e immagine salvati nella loro memoria. Dopo un
cambio di titolo/immagine (o dopo la pubblicazione dell'archivio) conviene forzare l'aggiornamento. Oggi le pagine
principali usano l'immagine `rainmakers-share-it-v2.jpg` (IT) e `rainmakers-share-en-v2.jpg` (EN).

**Indirizzi da aggiornare**: https://www.rainmakers.it/ · https://www.rainmakers.it/it · https://www.rainmakers.it/en ·
https://www.rainmakers.it/it/join · https://www.rainmakers.it/en/join · https://www.rainmakers.it/it/news ·
https://www.rainmakers.it/en/news · e, dopo la pubblicazione, gli articoli d'archivio che pensi di condividere.

**Facebook – Sharing Debugger** (circa 1 minuto per indirizzo, accesso con un account Facebook)
1. Apri https://developers.facebook.com/tools/debug/ ed entra con il tuo account.
2. Incolla l'indirizzo e premi **Debug**.
3. Premi **Scrape Again** ("Recupera di nuovo" nell'interfaccia italiana).
4. Controlla l'anteprima in basso: titolo, descrizione e immagine giusti. Se l'immagine non appare, ripeti il passo 3
   dopo un minuto.

**LinkedIn – Post Inspector** (circa 1 minuto per indirizzo, accesso con un account LinkedIn)
1. Apri https://www.linkedin.com/post-inspector/ ed entra.
2. Incolla l'indirizzo e premi **Inspect**: l'ispezione aggiorna già la memoria di LinkedIn.
3. Controlla titolo, immagine e descrizione nell'anteprima.

Le anteprime di post già pubblicati in passato possono restare vecchie: l'aggiornamento vale per le nuove
condivisioni.
