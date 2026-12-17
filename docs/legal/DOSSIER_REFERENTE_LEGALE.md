# Rainmakers.it — dossier per il referente legale (privacy, cookie, consensi)

Versione del 17 dicembre 2026. Destinatario: il referente legale / DPO di RAINMAKERS S.R.L.

Questo documento è scritto per chi **non** ha una formazione tecnica. Riassume che cosa fa il sito con i dati
personali, che cosa è online oggi e che cosa è ancora in bozza, e quali decisioni servono da voi. Il dettaglio tecnico
(file, configurazioni, fonti) resta nel dossier tecnico `docs/legal/DOSSIER_LEGALE_2026-12-17.md`; i codici A–E e
Q1–Q8 citati tra parentesi rimandano a quel documento.

**Avvertenze.**

- Nessuna validazione legale è stata ancora ricevuta. Tutti i testi, i periodi di conservazione e le basi giuridiche
  indicati come "proposta" sono proposte del team, non pareri legali.
- I fatti tecnici sono marcati **[verificato]** (controllato nel codice, nella configurazione o su una fonte pubblica)
  oppure **[da verificare]** (non verificabile dal codice: va controllato negli account dei fornitori o nei documenti
  societari).
- Le criticità del testo oggi pubblicato in Production sono elencate a parte in
  `docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md`.

---

## Parte 1 — Sintesi (una pagina)

### Che cosa fa il sito con i dati personali, in parole semplici

Rainmakers.it è il sito di RAINMAKERS S.R.L. (Milano). Le persone possono:

1. **chiedere un contatto** tramite quattro moduli: "Innova la tua azienda" (aziende), "Accelera la tua startup"
   (startup), "Giveback" (chi vuole contribuire all'ecosistema) e "Lavora con noi" (candidature, con CV facoltativo).
   Un quinto modulo, "Investi con noi", si apre solo da un pulsante interno e finisce con le richieste aziendali;
2. **iscriversi alla newsletter mensile "Gocce di Innovazione"**, con conferma via email (double opt-in);
3. **guardare un video YouTube** (sezione sul fondatore), che si carica solo se l'utente fa clic;
4. **aprire la mappa Italian Rainforest** (oggi solo nella versione di prova, non nel sito ufficiale).

Quando i moduli sono attivi, i dati inseriti (nome, cognome, email, telefono facoltativo, organizzazione, ruolo,
sito/LinkedIn, informazioni sull'attività, messaggio, PDF facoltativo) sono salvati in un database (Supabase), copiati
in un'area di lavoro interna (Airtable), e l'indirizzo email è inserito in Brevo, il servizio che invia le email
(conferma, benvenuto, newsletter). Il team riceve una notifica nella casella info@rainmakers.it (Google Workspace).
Le richieste di aziende, startup e giveback, **dopo un'approvazione manuale**, possono essere trasferite nel database
principale "RAINMAKERS OS", che è anche la fonte della mappa pubblica Italian Rainforest (vedi decisione D04).

Il sito non usa cookie pubblicitari o di profilazione. Le statistiche di visita sono raccolte con Vercel Web Analytics,
che non usa cookie. Non sono installati Google Analytics, Google Tag Manager, Meta Pixel o strumenti simili.

### Che cosa è online oggi e che cosa è in bozza

| | Sito ufficiale (Production, https://www.rainmakers.it) | Versione di prova (Preview, https://rainmakers-preview.vercel.app) |
|---|---|---|
| Moduli e newsletter | **disattivati**: i pulsanti aprono un'email verso info@rainmakers.it; il sito non salva dati inseriti dagli utenti | attivi (in prova; le email partono solo verso indirizzi di test del team) |
| Video YouTube al clic | attivo | attivo |
| Mappa Italian Rainforest | disattivata | attiva |
| Statistiche Vercel (senza cookie) | attive | attive |
| Informativa privacy e cookie policy | **vecchia bozza**, con banner "BOZZA" e campi vuoti visibili come "[CONTENT TO BE PROVIDED]" (titolare, contatto, conservazione, trasferimenti, data) | **bozza aggiornata**, con banner "BOZZA": titolare e contatto compilati, fornitori completi, YouTube e mappa citati; conservazione e trasferimenti extra-UE con la dicitura provvisoria "In fase di definizione: per informazioni scrivi a info@rainmakers.it" |
| Indicizzazione delle pagine legali | esclusa dai motori di ricerca (noindex) | esclusa (tutta la Preview è noindex) |

### Che cosa ci serve da voi e che cosa blocca

| Priorità | Decisioni | Che cosa sblocca |
|---|---|---|
| **P1 — urgente** | D01 titolare, D02 contatto privacy, D06 conservazione, D08 trasferimenti extra-UE, D15 banner BOZZA | sostituire nel sito ufficiale l'informativa con campi vuoti; togliere il banner BOZZA |
| **P1 — prima di riattivare i moduli** | D03 basi giuridiche, D04 trasferimento al database principale, D05 newsletter, D07 testi delle caselle, D09 fornitori e DPA, D14 diritti, D16 minori | riattivare i moduli e la newsletter nel sito ufficiale (oggi spenti) |
| **P2** | D10 cookie policy, D11 YouTube, D12 mappa Italian Rainforest | pubblicare la cookie policy definitiva; attivare la mappa nel sito ufficiale |
| **P3 — solo se e quando si vorrà** | D13 analytics avanzati / Meta Pixel | installare qualsiasi strumento di tracciamento (oggi nessuno) |

Date: il team non ha fissato una scadenza esterna. Finché le decisioni P1 mancano, il sito ufficiale continua a
mostrare la vecchia bozza con campi vuoti e i moduli restano spenti (le richieste arrivano solo via email).
Dopo le vostre risposte, l'aggiornamento dei testi richiede circa un'ora di lavoro tecnico.

**Come rispondere:** compilare la tabella della Parte 3 (codice → sì / no / testo). Per ogni decisione la Parte 2
riporta la situazione, la nostra proposta e le conseguenze.

---

## Parte 2 — Le decisioni richieste

### D01 — Identità del titolare del trattamento (A)

**Situazione attuale.**
- Production: l'informativa riporta "Titolare: [CONTENT TO BE PROVIDED]". Il piè di pagina di ogni pagina mostra però
  già "RAINMAKERS S.R.L. | P. IVA e C.F. 07342210965 | REA MI-1952143" e la sede "Via Emilio Motta, 17, 20144 Milano".
- Preview: "Titolare: RAINMAKERS S.R.L., Via Emilio Motta, 17, 20144 Milano (MI) — P.IVA 07342210965, REA
  MI-1952143".
- Dati societari confermati dal team il 30/11/2026 (sede aggiornata dal team il 14/12/2026). Il sito nuvolab.com
  riporta invece "Rainmakers s.r.l. a Socio Unico, via Carducci 8, 20123 Milano" (stessa P.IVA). La sede legale da
  visura camerale non è stata verificata **[da verificare]**.

**Nostra proposta.** Testo: "Titolare del trattamento: RAINMAKERS S.R.L. [a Socio Unico, se confermato], con sede
legale in Via Emilio Motta 17, 20144 Milano (MI), P.IVA e C.F. 07342210965, REA MI-1952143."

**Implicazioni operative.** Sì → il dato va subito anche nel sito ufficiale (è una correzione di fatto: gli stessi dati
sono già nel piè di pagina). No / sede diversa → correggere sia l'informativa sia il piè di pagina e i dati strutturati
del sito. Da confermare anche: che il titolare dei dati raccolti dal sito sia RAINMAKERS S.R.L. e non un'altra società
del gruppo (es. Nuvolab).

### D02 — Contatto privacy e DPO (B)

**Situazione attuale.**
- Production: "Contatto privacy: [CONTENT TO BE PROVIDED]"; la sezione dei diritti rinvia "al contatto indicato al
  punto 1", che è vuoto.
- Preview: "Contatto privacy: info@rainmakers.it" (la casella generale, gestita su Google Workspace).
- Non risulta nominato un DPO **[da verificare]**. Nessuna PEC pubblicata (l'indirizzo fornito in passato non era
  quello della società).

**Nostra proposta.** Usare info@rainmakers.it come canale privacy (già presidiato) oppure creare un alias dedicato
(es. privacy@rainmakers.it) che inoltri a info@. Indicare un DPO solo se la società ne ha nominato uno (valutazione
vostra: l'attività non sembra rientrare nei casi obbligatori dell'art. 37 GDPR, ma la decisione spetta a voi).

**Implicazioni operative.** Un alias dedicato richiede una modifica in Google Workspace (10 minuti) e l'aggiornamento
dei testi. La sezione dei diritti tornerebbe ad avere un canale funzionante.

### D03 — Basi giuridiche per ogni modulo (Q2)

**Situazione attuale.**
- Production e Preview (stesso testo): "Ricontattarti e indicarti persone, network e risorse dell'ecosistema:
  consenso (art. 6.1.a GDPR)"; "newsletter: consenso"; "prevenire spam e abusi: legittimo interesse (art. 6.1.f)".
- In Production i moduli sono spenti: i dati arrivano solo come email spontanee a info@rainmakers.it. L'informativa di
  Production non parla delle email.
- Nei moduli della Preview la casella obbligatoria dice "Ho letto l'informativa privacy e acconsento al trattamento dei
  miei dati per gestire questa richiesta"; il messaggio di errore dice invece "Serve la presa visione dell'informativa
  privacy". Il sistema la registra come "presa visione" con la versione del testo (`2026-10-v2`).
- Dopo l'invio, chi compila un modulo riceve automaticamente una **email di benvenuto** (Brevo, una per modulo) ed è
  inserito in una lista Brevo dedicata al modulo **[verificato]** (oggi attivo solo in Preview).

| Modulo | Dati principali | Base proposta dal team (da validare) | Alternativa |
|---|---|---|---|
| Innova la tua azienda / Investi con noi | contatti, organizzazione, ruolo, esigenze | art. 6.1.b (misure precontrattuali su richiesta dell'interessato) | 6.1.a consenso (come oggi) |
| Accelera la tua startup | contatti, dati della startup, pitch deck PDF facoltativo | art. 6.1.b | 6.1.a |
| Giveback | contatti, modalità di contributo | art. 6.1.b o 6.1.f | 6.1.a |
| Lavora con noi (candidature) | contatti, area, esperienza, CV PDF facoltativo | art. 6.1.b (fase precontrattuale di selezione); art. 111-bis Codice privacy per i CV spontanei | 6.1.a |
| Email spontanee a info@ (unico canale oggi in Production) | quanto scritto dall'utente | art. 6.1.b / 6.1.f | — |
| Newsletter Gocce | email, nome, lingua | art. 6.1.a consenso (vedi D05) | — |
| Recensioni (modulo disattivato ovunque) | nome, ruolo, azienda, testo | art. 6.1.a, consenso specifico alla **pubblicazione** sul sito | — |
| Anti-abuso (IP, campo nascosto, tempi di compilazione) | indirizzo IP non salvato nel database | art. 6.1.f | — |
| Email di benvenuto dopo un modulo | email, nome | art. 6.1.b (risposta alla richiesta) se il contenuto è solo di servizio | consenso, se il contenuto è promozionale |

**Nostra proposta.** Art. 6.1.b per i quattro moduli di richiesta, con la casella trasformata in sola presa visione
(come già la tratta il sistema); consenso separato e facoltativo solo per la newsletter; consenso specifico per la
pubblicazione delle recensioni.

**Implicazioni operative.** Sì → cambiano la sezione 3 dell'informativa e il testo della casella (D07); la versione del
consenso registrata passa a una nuova versione. No (resta il consenso) → la casella resta obbligatoria e va gestita la
revoca del consenso come causa di cancellazione della richiesta; il testo dell'errore va allineato ("serve il
consenso"). In entrambi i casi serve una vostra indicazione sul contenuto ammesso nelle email di benvenuto.

### D04 — Trasferimento delle richieste nel database principale e nella mappa Italian Rainforest

**Situazione attuale.** Le richieste di aziende, startup e giveback, **dopo un controllo manuale del team** e una
scelta esplicita ("crea" o "aggiorna"), possono essere copiate nel database principale "RAINMAKERS OS" (Airtable).
Campi trasferibili: nome dell'organizzazione, sito, referente, descrizione, tipo, indirizzo, regione, città, email,
telefono, settore, logo **[verificato]**. Lo stesso database alimenta la mappa pubblica Italian Rainforest
(organizzazioni italiane dell'ecosistema). Le candidature e la newsletter non vengono mai trasferite. Oggi la funzione
è spenta ovunque e l'informativa non ne parla.

**Nostra proposta.** Dichiarare nell'informativa la finalità "inserimento dell'organizzazione nel database
dell'ecosistema dell'innovazione gestito da Rainmakers e, per le organizzazioni, nella mappa pubblica Italian
Rainforest", con base da voi indicata, e pubblicare sulla mappa solo dati dell'organizzazione (non i dati personali del
referente) salvo consenso specifico.

**Implicazioni operative.** Sì → nuova riga nell'informativa ed eventualmente una casella facoltativa nei moduli.
No → il trasferimento resta spento; il team inserisce le organizzazioni nel database principale solo con le procedure
attuali, esterne al sito. Da chiarire anche chi è titolare della mappa Italian Rainforest (Rainmakers o altro
soggetto).

### D05 — Newsletter "Gocce di Innovazione": consenso marketing e double opt-in (Q6)

**Situazione attuale.**
- Production: iscrizione spenta (il riquadro apre un'email verso info@).
- Preview: casella obbligatoria nel riquadro newsletter: "Voglio ricevere Gocce di Innovazione, la newsletter mensile
  di Rainmakers, e ho letto l'informativa privacy." Nei moduli di richiesta: casella separata, facoltativa, mai
  preselezionata. L'iscrizione è attiva solo dopo il clic sul link di conferma (valido 48 ore). Ogni email contiene il
  link di disiscrizione. Sono registrati data, versione del testo (`2026-10-newsletter-v1`) e stato **[verificato]**.
- L'account Brevo è **condiviso con Italian Rainforest** (liste diverse; il sito scrive solo i campi propri di
  Rainmakers) **[verificato nella configurazione]**. Le campagne partono solo a mano, con approvazione esplicita.

**Nostra proposta.** Consenso art. 6.1.a + art. 130 Codice privacy, double opt-in come oggi; nella casella separare
le due dichiarazioni (es. "Voglio ricevere Gocce di Innovazione…" + link all'informativa, senza "ho letto"
nella stessa frase). Titolare dei contatti della newsletter: RAINMAKERS S.R.L.; per l'account Brevo condiviso, chiarire
se Italian Rainforest è un soggetto distinto (eventuale accordo di contitolarità o separazione degli account).

**Implicazioni operative.** Sì → piccola modifica del testo della casella e nuova versione del consenso. Se chiedete la
separazione degli account Brevo, è un lavoro operativo (nuovo account, chiavi, liste) che va pianificato prima di
riattivare la newsletter nel sito ufficiale.

### D06 — Tempi di conservazione (C / Q3)

**Situazione attuale.** Production: "Periodo di conservazione: [CONTENT TO BE PROVIDED]". Preview: "In fase di
definizione: per informazioni scrivi a info@rainmakers.it". Oggi nessuna cancellazione automatica, tranne la copia di
lavoro in Airtable, cancellata almeno 24 ore dopo il trasferimento verificato (funzione pronta, oggi in prova senza
cancellare).

**Nostra proposta (da validare).**

| Categoria | Proposta |
|---|---|
| Richieste aziende / startup / giveback senza seguito | 24 mesi dall'ultimo contatto |
| Richieste con collaborazione avviata | per la durata del rapporto + termini di legge |
| Candidature e CV | 12 mesi (o il termine che indicherete) |
| Pitch deck | 24 mesi |
| Newsletter | fino alla disiscrizione; iscrizioni mai confermate cancellate dopo 30 giorni |
| Email ricevute su info@ | 24 mesi, salvo rapporto in corso |
| Recensioni pubblicate | fino alla revoca del consenso |
| Log tecnici di hosting (Vercel) | secondo il piano del fornitore (giorni) **[da verificare: durata esatta]** |

**Implicazioni operative.** Con i periodi approvati, il team deve introdurre una cancellazione periodica in Supabase,
Airtable e Brevo (lavoro tecnico da pianificare; fino ad allora cancellazione manuale periodica). Il testo
provvisorio della Preview viene sostituito.

### D07 — Testi delle caselle di consenso nei moduli

**Situazione attuale (Preview).**
- Moduli di richiesta: "Ho letto l'informativa privacy e acconsento al trattamento dei miei dati per gestire questa
  richiesta." (obbligatoria) + "Voglio ricevere anche Gocce di Innovazione, la newsletter mensile di Rainmakers
  (facoltativo). Ti chiederemo di confermare via email." (facoltativa, non preselezionata).
- Newsletter: "Voglio ricevere Gocce di Innovazione, la newsletter mensile di Rainmakers, e ho letto l'informativa
  privacy." (obbligatoria).
- Recensioni (disattivate): "Ho letto l'informativa privacy e acconsento al trattamento dei miei dati per questa
  review."
- Testi equivalenti in inglese.

**Nostra proposta.** Se D03 = art. 6.1.b: "Ho letto l'informativa privacy." (presa visione, obbligatoria). Newsletter:
come D05. Recensioni: "Acconsento alla pubblicazione sul sito della mia recensione con nome, ruolo e azienda."

**Implicazioni operative.** Modifica dei testi (IT/EN) e della versione registrata; nessun impatto sui dati già
raccolti in prova. Blocca la riattivazione dei moduli nel sito ufficiale.

### D08 — Trasferimenti extra-UE (D)

**Situazione attuale.** Production: "Regione di hosting e garanzie per eventuali trasferimenti extra-UE: [CONTENT TO BE
PROVIDED]". Preview: indica la regione di Francoforte per Vercel e le sedi dei fornitori; le garanzie sono "In fase
di definizione".

| Fornitore | Sede / regione | Garanzia possibile |
|---|---|---|
| Vercel Inc. | USA; funzioni del sito a Francoforte (fra1) **[verificato]**; rete di distribuzione globale | dichiara adesione all'EU-U.S. Data Privacy Framework **[verificato sull'informativa Vercel, 17/12/2026]**; SCC nel DPA **[da verificare]** |
| Supabase Inc. | USA; il progetto risulta in regione **eu-west-1 (Irlanda)** secondo il file locale degli strumenti Supabase **[da confermare nel pannello Supabase]** | DPA con SCC **[da verificare]** |
| Airtable (Formagrid Inc.) | USA **[verificato]** | DPF / SCC **[da verificare]** |
| Brevo SAS | Francia **[verificato]**; sub-fornitori extra-UE **[da verificare]** | DPA Brevo |
| Google Workspace | la posta di rainmakers.it è su Google (record MX) **[verificato]**; entità contraente **[da verificare]** | DPA Google (Cloud Data Processing Addendum), DPF / SCC |
| YouTube (Google), solo dopo il clic | USA | non è un responsabile del sito: informativa di Google (vedi D11) |

**Nostra proposta.** Testo: "Alcuni fornitori hanno sede negli Stati Uniti. I trasferimenti avvengono sulla base
della decisione di adeguatezza UE-USA (EU-U.S. Data Privacy Framework) per i fornitori certificati e, negli altri
casi, delle clausole contrattuali standard approvate dalla Commissione europea." Da inserire solo dopo la verifica dei
punti marcati.

**Implicazioni operative.** Il team deve verificare negli account (DPA accettati, regione Supabase, certificazioni
DPF) e inviarvi le evidenze. Blocca il testo definitivo della sezione "Destinatari".

### D09 — Responsabili del trattamento e stato dei DPA

**Situazione attuale.** Production cita solo "Supabase (database) e Vercel (hosting)". Preview cita Vercel, Supabase,
Airtable, Brevo e Google Workspace. Nessuna copia dei DPA è nel progetto: lo stato di accettazione è **[da
verificare]** per tutti.

| Fornitore | Ruolo | DPA |
|---|---|---|
| Vercel | hosting, firewall anti-abuso, statistiche | da verificare (di norma incluso nei termini) |
| Supabase | database dei moduli e della newsletter, file PDF | da verificare |
| Airtable | gestione interna delle richieste | da verificare |
| Brevo | email di conferma, benvenuto, newsletter, notifiche interne | da verificare |
| Google Workspace | casella info@rainmakers.it | da verificare |

**Nostra proposta.** Elenco per categorie e nomi come nella Preview; archiviare copia di ogni DPA accettato nei
documenti societari (non nel sito).

**Implicazioni operative.** Senza DPA verificati i moduli non dovrebbero essere riattivati nel sito ufficiale. Il
registro dei trattamenti (art. 30), se tenuto, va aggiornato con questi fornitori.

### D10 — Cookie policy: solo strumenti tecnici? (Q1)

**Situazione attuale [verificato].**

| Strumento | Che cos'è | Quando | Durata |
|---|---|---|---|
| Vercel Web Analytics | statistiche aggregate, **nessun cookie e nessuna memoria nel browser**; conteggio basato su un codice giornaliero calcolato da IP e browser | ogni visita | — |
| `rm_utm` | memoria di sessione del browser (non un cookie) con i parametri della campagna di provenienza | solo se il link contiene parametri di campagna | fino alla chiusura della scheda |
| `rm_review` | cookie tecnico per la modalità di revisione interna | solo per chi apre il sito con un parametro riservato al team | 30 giorni |
| YouTube (youtube-nocookie.com) | player di terza parte | solo dopo il clic | regole di Google |
| Mappa Italian Rainforest | contenuto esterno | solo all'apertura (oggi solo Preview) | nessun cookie (verifica tecnica 17/12/2026) |

Il sito non ha un banner cookie, perché non usa strumenti che lo richiedono secondo l'analisi tecnica. Production cita
solo le statistiche Vercel; Preview cita tutte le voci della tabella.

**Nostra proposta.** Cookie policy "solo strumenti tecnici", senza banner; le statistiche Vercel descritte come
"statistiche aggregate senza cookie", con base nel legittimo interesse; `rm_utm` e `rm_review` descritti come strumenti
tecnici esenti da consenso.

**Implicazioni operative.** Sì → la cookie policy della Preview diventa definitiva (dopo D15). No (serve un banner) →
va sviluppato un banner di consenso prima di pubblicare, e le statistiche partono solo dopo il consenso (circa 1–2
giorni di lavoro).

### D11 — Video YouTube caricato al clic (Q4)

**Situazione attuale.** In Production e Preview il video del fondatore mostra un'anteprima servita dal sito; **prima
del clic il browser non contatta Google** **[verificato]**. Al clic si carica il player da youtube-nocookie.com.
L'informativa di Production non cita YouTube; la Preview sì.

**Nostra proposta.** Riga nell'informativa e nella cookie policy (come nella Preview) più una breve nota sotto il
pulsante "Guarda": "Avviando il video, YouTube (Google) riceve dati dal tuo browser."

**Implicazioni operative.** Solo testo; nessun impatto tecnico. Se riterrete necessario un consenso esplicito prima del
clic, si aggiunge una conferma nel riquadro del video (lavoro breve).

### D12 — Mappa Italian Rainforest nel sito ufficiale (Q5)

**Situazione attuale.** Production: mappa disattivata. Preview: mappa attiva, caricata da www.italianrainforest.org
solo quando l'utente apre il riquadro; verifica tecnica del 17/12/2026: nessun cookie, nessuna memoria nel browser,
nessuna richiesta a terzi **[verificato]**.

**Nostra proposta.** Citarla tra i contenuti esterni con la frase della Preview ("la mappa viene caricata da
www.italianrainforest.org solo quando la apri; secondo la verifica tecnica del 17/12/2026 non usa cookie né strumenti
di tracciamento"), senza banner.

**Implicazioni operative.** Sì → la mappa può essere attivata nel sito ufficiale (serve comunque l'approvazione finale
del team). Se il sito Italian Rainforest cambiasse (es. aggiunta di analytics), la verifica va ripetuta prima di ogni
modifica.

### D13 — Analytics avanzati e Meta Pixel in futuro (Q7)

**Situazione attuale.** Non installati né in Production né in Preview. Esiste un piano (Google Analytics 4 tramite
Google Tag Manager e Meta Pixel) che prevede: banner proprio con "Accetta", "Rifiuta" e "Preferenze" allo stesso
livello; tutti i consensi negati per impostazione predefinita; Meta Pixel solo con consenso marketing.

**Nostra proposta.** Approvare il modello del piano: consenso preventivo per GA4 (categoria statistiche, non
anonimizzate) e per Meta Pixel (categoria marketing/profilazione), registrazione delle scelte, possibilità di cambiarle
da un link nel piè di pagina, aggiornamento di cookie policy e informativa (trasferimenti verso Google e Meta).

**Implicazioni operative.** Nessun impatto oggi. Quando si vorrà attivarli: approvazione del testo del banner e
della cookie policy aggiornata prima di installare qualsiasi codice.

### D14 — Canale e procedura per i diritti degli interessati (Q8)

**Situazione attuale.** Production: elenca accesso, rettifica, cancellazione, limitazione, portabilità, revoca e
reclamo al Garante, ma il contatto è vuoto. Preview: aggiunge opposizione e disiscrizione dalla newsletter, canale
info@rainmakers.it.

**Nostra proposta.** Canale: info@rainmakers.it (o l'alias di D02). Procedura interna: registrazione della richiesta,
verifica dell'identità, ricerca dei dati in Supabase, Airtable, Brevo e nella casella email, risposta entro 30 giorni,
blocco in Brevo per evitare reinserimenti dopo una cancellazione.

**Implicazioni operative.** Serve una persona incaricata e un registro semplice delle richieste (anche un foglio). Il
team tecnico può preparare le istruzioni di ricerca ed esportazione.

### D15 — Rimozione del banner BOZZA, data e versione del testo (E)

**Situazione attuale.** Entrambe le versioni mostrano: "BOZZA — Testo da validare con il consulente legale/DPO prima
della pubblicazione. I campi segnati come placeholder vanno completati." Production: data "[CONTENT TO BE PROVIDED]".
Preview: "Ultimo aggiornamento: 17 dicembre 2026". Le pagine legali sono escluse dai motori di ricerca.

**Nostra proposta.** Rimuovere il banner solo dopo la vostra validazione scritta del testo completo; data = data della
validazione; versione `2026-12-v1`; pagine rese indicizzabili.

**Implicazioni operative.** Sì → il team pubblica il testo validato in Preview e poi nel sito ufficiale. Nel frattempo
il team può decidere (senza il vostro parere) di pubblicare nel sito ufficiale le sole correzioni di fatto, lasciando il
banner BOZZA: elenco in `docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md`.

### D16 — Minori

**Situazione attuale.** I moduli non chiedono l'età e non contengono avvisi per i minori **[verificato]**. Il sito si
rivolge a imprese, startup e professionisti; la newsletter è aperta a chiunque inserisca un'email.

**Nostra proposta.** Aggiungere all'informativa: "Il sito e la newsletter sono destinati a persone maggiorenni.
Non raccogliamo consapevolmente dati di minori di 18 anni; se ci accorgiamo di averli ricevuti, li cancelliamo."
Nessuna verifica dell'età nei moduli.

**Implicazioni operative.** Solo testo. Se preferite una dichiarazione esplicita ("Dichiaro di avere almeno 18 anni")
si aggiunge una casella ai moduli (lavoro breve, nuova versione del consenso).

### D17 — Elementi dell'informativa non ancora presenti (art. 13)

**Situazione attuale.** Né Production né Preview indicano: se il conferimento dei dati è obbligatorio e che cosa
succede se non vengono forniti; l'assenza di decisioni automatizzate o profilazione; che la revoca del consenso non
pregiudica la liceità del trattamento precedente; le finalità delle email di benvenuto.

**Nostra proposta.** Aggiungere: "I campi contrassegnati con * sono necessari per gestire la richiesta; senza di essi
non possiamo risponderti." · "Non effettuiamo decisioni basate unicamente su trattamenti automatizzati, compresa la
profilazione." · "La revoca del consenso non pregiudica la liceità del trattamento basato sul consenso prima della
revoca."

**Implicazioni operative.** Solo testo; da inserire insieme alle altre modifiche.

---

## Parte 3 — Risposte da restituire

Indicare "Sì" per accettare la proposta, "No" con l'alternativa, oppure il testo da usare.

| Codice | Domanda | Risposta (sì / no / testo) | Data |
|---|---|---|---|
| D01 | Il titolare è RAINMAKERS S.R.L., sede legale Via Emilio Motta 17, 20144 Milano, P.IVA 07342210965, REA MI-1952143? Aggiungere "a Socio Unico"? | | |
| D02 | Contatto privacy = info@rainmakers.it (o alias dedicato)? Esiste un DPO? | | |
| D03 | Base giuridica dei 4 moduli di richiesta: 6.1.b (proposta) o 6.1.a? Email di benvenuto ammesse e con quale contenuto? | | |
| D04 | Trasferimento delle richieste nel database RAINMAKERS OS / mappa Italian Rainforest: ammesso? con quale base e quale testo? Chi è il titolare della mappa? | | |
| D05 | Newsletter: consenso + double opt-in come proposto? Testo della casella? Titolarità dei contatti e account Brevo condiviso con Italian Rainforest? | | |
| D06 | Tempi di conservazione: tabella proposta approvata o modificata? | | |
| D07 | Testi delle caselle (moduli, newsletter, recensioni) approvati? | | |
| D08 | Garanzie per i trasferimenti extra-UE: testo proposto approvato (dopo verifica DPF/SCC)? | | |
| D09 | Elenco dei responsabili approvato? DPA da acquisire o verificare? | | |
| D10 | Cookie policy "solo strumenti tecnici", senza banner, statistiche Vercel su legittimo interesse? | | |
| D11 | YouTube al clic: basta la menzione nei testi + nota sotto il pulsante? | | |
| D12 | Mappa Italian Rainforest nel sito ufficiale con la sola menzione proposta? | | |
| D13 | Modello di consenso per futuri GA4 / Meta Pixel approvato? | | |
| D14 | Canale e procedura per i diritti approvati? Chi è l'incaricato? | | |
| D15 | Il banner BOZZA può essere rimosso dopo la validazione? Data e versione? | | |
| D16 | Frase sui minori approvata? Serve la casella "ho almeno 18 anni"? | | |
| D17 | Frasi aggiuntive art. 13 approvate? | | |

Corrispondenza con il dossier tecnico: D01 = A, D02 = B, D06 = C / Q3, D08 = D, D15 = E, D10 = Q1, D03 = Q2,
D11 = Q4, D12 = Q5, D05 = Q6, D13 = Q7, D14 = Q8. D04, D07, D09, D16 e D17 sono nuove.

---

## Parte 4 — Allegati e link

Pagine della versione di prova (Preview, pubblica ma non indicizzata):

- Informativa privacy: https://rainmakers-preview.vercel.app/it/privacy · https://rainmakers-preview.vercel.app/en/privacy
- Cookie policy: https://rainmakers-preview.vercel.app/it/cookie · https://rainmakers-preview.vercel.app/en/cookie
- Home con i moduli ("Come vuoi iniziare?"), il riquadro newsletter, il video YouTube e la mappa:
  https://rainmakers-preview.vercel.app/it · https://rainmakers-preview.vercel.app/en
- Pagina dei moduli: https://rainmakers-preview.vercel.app/it/join
- Conferma e disiscrizione newsletter (si raggiungono dai link nelle email):
  https://rainmakers-preview.vercel.app/it/newsletter/confirm ·
  https://rainmakers-preview.vercel.app/it/newsletter/unsubscribe

Testo oggi pubblicato nel sito ufficiale (Production):

- https://www.rainmakers.it/it/privacy · https://www.rainmakers.it/en/privacy
- https://www.rainmakers.it/it/cookie · https://www.rainmakers.it/en/cookie

Documenti interni:

- `docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md` — criticità del testo oggi pubblicato.
- `docs/legal/DOSSIER_LEGALE_2026-12-17.md` — dossier tecnico con fonti.
- `docs/italian-rainforest-map.md` — verifica tecnica della mappa.
- `docs/marketing/ANALYTICS_TRACKING_PLAN.md` — piano per eventuali analytics futuri (non attivi).
