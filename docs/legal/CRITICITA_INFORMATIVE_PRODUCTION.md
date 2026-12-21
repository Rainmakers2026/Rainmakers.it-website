# Criticità dell'informativa privacy e della cookie policy oggi pubblicate in Production

Data: 17 dicembre 2026. Oggetto: https://www.rainmakers.it/it/privacy, /it/cookie, /en/privacy, /en/cookie, che
servono il testo del commit `c625cf8` (`content/it/legal.ts`, `content/en/legal.ts`, segnaposto da
`content/governance.ts`, resi da `components/PhText.tsx` con il riquadro tratteggiato "placeholder").

**Aggiornamento 21 dicembre 2026.** Con l'approvazione esplicita del titolare sono state pubblicate in Production
(commit `85085b7`) le sole correzioni fattuali C01, C02, C05, C07, C11, C12 e C13, con le frasi della bozza; il
banner BOZZA resta. Ancora aperte: C03, C04, C06, C08, C09, C10 (rimozione banner), C14, C15. Nessuna validazione
legale ricevuta.

**Avvertenza.** Chi scrive non è un legale. Ogni voce è una **possibile criticità da valutare** con il referente legale,
non un parere. Nessuna validazione legale è stata ricevuta. Per il contesto e le decisioni richieste vedi
`docs/legal/DOSSIER_REFERENTE_LEGALE.md` (codici D01–D17).

**Contesto che ridimensiona alcune voci.** In Production i moduli e l'iscrizione alla newsletter sono **spenti**
(i pulsanti aprono un'email verso info@rainmakers.it, le API rispondono 503): il sito oggi non salva dati inseriti
dagli utenti. Restano attivi: statistiche Vercel senza cookie, memoria di sessione `rm_utm`, video YouTube al clic,
firewall e log di Vercel, email spontanee a info@ (Google Workspace). La mappa Italian Rainforest è spenta. Le pagine
legali sono escluse dai motori di ricerca (noindex) e sono collegate dal piè di pagina di ogni pagina.

Gravità: **alta** = manca un elemento che l'art. 13 GDPR richiede espressamente e riguarda trattamenti già in corso;
**media** = testo inesatto o incompleto su trattamenti in corso; **bassa** = imprecisione minore o trattamento oggi
spento.

Tipo di correzione: **fattuale** = correzione con dati verificabili (societari o tecnici), che non richiede una scelta
giuridica; può essere pubblicata senza validazione legale **se l'utente lo decide**, lasciando il banner BOZZA.
**legale** = richiede una decisione o validazione del referente legale.

---

## Riepilogo

| # | Criticità | Gravità | Correzione |
|---|---|---|---|
| C01 | Titolare del trattamento non indicato (segnaposto) | alta | fattuale (conferma sede legale consigliata) |
| C02 | Contatto privacy assente; la sezione diritti rinvia a un contatto vuoto | alta | fattuale |
| C03 | Periodo di conservazione non indicato | media | legale |
| C04 | Trasferimenti extra-UE e regione di hosting non indicati | media | in parte fattuale (regione, sedi), in parte legale (garanzie) |
| C05 | Frase sull'indirizzo IP inesatta ("non conservato") | media | fattuale |
| C06 | Email a info@rainmakers.it (unico canale attivo) e Google Workspace non citati | media | fattuale (base giuridica: legale) |
| C07 | Video YouTube al clic non citato | media | fattuale |
| C08 | Dati raccolti riferiti a un modulo che non esiste più | bassa oggi, alta alla riattivazione dei moduli | fattuale |
| C09 | Fornitori incompleti (Airtable, Brevo) | bassa oggi, alta alla riattivazione dei moduli | fattuale |
| C10 | Banner "BOZZA … prima della pubblicazione" e segnaposto visibili su una pagina pubblicata | media | legale (rimozione); fattuale (eliminare i segnaposto) |
| C11 | Cookie policy: `rm_utm` e `rm_review` non citati | bassa | fattuale |
| C12 | Statistiche definite "anonime" | bassa | fattuale (togliere l'aggettivo) |
| C13 | Data di aggiornamento mancante | bassa | fattuale |
| C14 | Elementi art. 13 non presenti (opposizione, obbligatorietà del conferimento, decisioni automatizzate) | bassa | in parte fattuale, in parte legale |
| C15 | Base giuridica "consenso" per il ricontatto | bassa (da valutare) | legale |

La bozza della Preview (commit `b76c00f`) contiene già le correzioni fattuali C01, C02, C04 (parte fattuale), C05,
C06 (in parte), C07, C08, C09, C11, C12, C13 e il diritto di opposizione di C14. Non è stata pubblicata in Production
perché le modifiche a privacy e consensi sono tra i cancelli che richiedono un'approvazione (CLAUDE.md).

---

## Dettaglio

### C01 — Titolare del trattamento non indicato · gravità alta · correzione fattuale

- **Testo oggi:** "1. Titolare del trattamento — Titolare: [CONTENT TO BE PROVIDED]" (EN: "Controller: [CONTENT TO BE
  PROVIDED]").
- **Perché può essere un rischio:** l'identità e i dati di contatto del titolare sono il primo elemento richiesto
  dall'art. 13.1.a GDPR. Il lettore deve ricavarli dal piè di pagina, che riporta già "RAINMAKERS S.R.L. | P. IVA e
  C.F. 07342210965 | REA MI-1952143" e la sede "Via Emilio Motta, 17, 20144 Milano".
- **Correzione minima:** "Titolare: RAINMAKERS S.R.L., Via Emilio Motta, 17, 20144 Milano (MI) — P.IVA 07342210965,
  REA MI-1952143" (testo già in Preview).
- **Validazione:** fattuale — sono gli stessi dati già pubblicati nel piè di pagina e confermati dal team. Restano da
  verificare con visura: che la sede indicata sia la sede legale e la dicitura "a Socio Unico" (D01).

### C02 — Contatto privacy assente · gravità alta · correzione fattuale

- **Testo oggi:** "Contatto privacy: [CONTENT TO BE PROVIDED]"; sezione 6: "…scrivendo al contatto indicato al punto
  1."
- **Perché può essere un rischio:** l'interessato non trova sulla pagina un canale per esercitare i diritti (artt.
  12–13 GDPR); il rinvio porta a un campo vuoto.
- **Correzione minima:** "Contatto privacy: info@rainmakers.it" (casella operativa già pubblicata nel sito).
- **Validazione:** fattuale. Un eventuale alias dedicato o DPO è una scelta successiva (D02).

### C03 — Conservazione non indicata · gravità media · correzione legale

- **Testo oggi:** "4. Conservazione — Periodo di conservazione: [CONTENT TO BE PROVIDED]".
- **Perché può essere un rischio:** l'art. 13.2.a richiede il periodo o i criteri. Gravità media perché oggi in
  Production il sito non salva dati dei moduli; restano log tecnici e email.
- **Correzione minima:** provvisoria, la dicitura della Preview ("In fase di definizione: per informazioni scrivi a
  info@rainmakers.it"); definitiva, i periodi approvati (D06).
- **Validazione:** legale per i periodi. La dicitura provvisoria non introduce nuovi contenuti giuridici, ma la
  decisione di pubblicarla spetta all'utente.

### C04 — Trasferimenti extra-UE e regione di hosting non indicati · gravità media · in parte fattuale

- **Testo oggi:** "Regione di hosting e garanzie per eventuali trasferimenti extra-UE: [CONTENT TO BE PROVIDED]".
- **Perché può essere un rischio:** Vercel (citato come fornitore) ha sede negli USA; l'art. 13.1.f richiede di
  indicare il trasferimento e le garanzie.
- **Correzione minima:** parte fattuale — "le funzioni server del sito sono eseguite da Vercel nella regione di
  Francoforte (UE); Vercel ha sede negli Stati Uniti" (verificato in `vercel.json` e nell'informativa Vercel). Parte
  legale — le garanzie (DPF / SCC) dopo la verifica dei DPA (D08).
- **Validazione:** mista. La regione di Supabase (eu-west-1 secondo i file locali della CLI) va confermata nel pannello
  prima di citarla.

### C05 — Frase sull'indirizzo IP inesatta · gravità media · correzione fattuale

- **Testo oggi:** "Dati tecnici: lingua della pagina, parametri della campagna di provenienza (UTM) e indirizzo IP,
  usato solo per prevenire abusi e non conservato." (EN: "…used only to prevent abuse and not stored.")
- **Perché può essere un rischio:** l'IP non è salvato nel database del sito, ma è trattato dal firewall e dai log
  tecnici di Vercel per un periodo limitato, e (in forma di codice giornaliero) per le statistiche. "Non conservato"
  è un'affermazione non esatta.
- **Correzione minima:** "L'indirizzo IP non viene salvato nel database del sito: serve a prevenire gli abusi ed è
  trattato per un periodo limitato nei log tecnici del servizio di hosting (Vercel)." (testo già in Preview).
- **Validazione:** fattuale. La durata esatta dei log di Vercel resta da verificare.

### C06 — Email a info@rainmakers.it e Google Workspace non citati · gravità media · fattuale

- **Testo oggi:** la sezione 2 descrive solo il modulo "Connettiti con Rainmakers" e la newsletter; la sezione 5 cita
  come fornitori solo "Supabase (database) e Vercel (hosting)".
- **Perché può essere un rischio:** con i moduli spenti, l'unico modo di contattare Rainmakers dal sito è un'email a
  info@rainmakers.it, gestita su Google Workspace (record MX verificati). Il trattamento effettivamente in corso non è
  descritto, mentre è descritto un database che oggi non riceve dati dal sito.
- **Correzione minima:** aggiungere "Google Workspace — casella email info@rainmakers.it, che riceve le richieste"
  (già in Preview) e una frase sui dati inviati via email (es. "Se ci scrivi via email, trattiamo i dati contenuti nel
  messaggio per risponderti").
- **Validazione:** fattuale per il fornitore e la descrizione; la base giuridica delle email è parte di D03.

### C07 — Video YouTube non citato · gravità media · fattuale

- **Testo oggi:** nessuna menzione di YouTube nell'informativa né nella cookie policy.
- **Perché può essere un rischio:** il video del fondatore è attivo in Production. Prima del clic non c'è alcun
  contatto con Google (verificato), ma dopo il clic il browser carica il player da youtube-nocookie.com e Google riceve
  dati del visitatore. Il contenuto di terza parte non è segnalato.
- **Correzione minima:** la riga della Preview: "I video di YouTube vengono caricati dal dominio youtube-nocookie.com
  solo quando fai clic per avviarli; da quel momento si applica l'informativa privacy di Google."
- **Validazione:** fattuale. Se serva anche un avviso prima del clic è una decisione legale (D11).

### C08 — Dati raccolti riferiti a un modulo che non esiste più · gravità bassa oggi · fattuale

- **Testo oggi:** "Dati che inserisci nel modulo “Connettiti con Rainmakers”: nome, cognome, email, azienda, ruolo,
  profilo e, se li indichi, sito web o LinkedIn e cosa stai cercando."
- **Perché può essere un rischio:** quel modulo non è più usato; i quattro moduli attuali raccolgono anche telefono,
  informazioni sull'attività, messaggio e PDF facoltativo (pitch deck o CV). Oggi i moduli sono spenti in Production,
  quindi il rischio è basso; diventa alto se i moduli venissero riattivati senza aggiornare il testo.
- **Correzione minima:** la descrizione dei campi della Preview.
- **Validazione:** fattuale. **Va pubblicata prima di riattivare i moduli.**

### C09 — Fornitori incompleti (Airtable, Brevo) · gravità bassa oggi · fattuale

- **Testo oggi:** "…fornitori che agiscono come responsabili del trattamento: Supabase (database) e Vercel (hosting)."
- **Perché può essere un rischio:** quando moduli e newsletter sono attivi, i dati passano anche ad Airtable e Brevo.
  Oggi in Production queste integrazioni non ricevono dati dal sito.
- **Correzione minima:** l'elenco della Preview (Vercel, Supabase, Airtable, Brevo, Google Workspace).
- **Validazione:** fattuale per i nomi; lo stato dei DPA va verificato (D09). **Prerequisito per riattivare i moduli.**

### C10 — Banner "BOZZA" e segnaposto visibili · gravità media · legale / fattuale

- **Testo oggi:** "BOZZA — Testo da validare con il consulente legale/DPO prima della pubblicazione. I campi segnati
  come placeholder vanno completati." e segnaposto "[CONTENT TO BE PROVIDED]" in riquadri tratteggiati (cinque
  nell'informativa privacy, uno nella cookie policy, per ciascuna lingua).
- **Perché può essere un rischio:** il testo dichiara di non essere ancora pubblicabile mentre è pubblicato; può essere
  letto come assenza di un'informativa valida (trasparenza, art. 12) e ha un impatto reputazionale.
- **Correzione minima:** eliminare i segnaposto con i dati fattuali (C01, C02, C04, C13) e con la dicitura provvisoria
  per conservazione e garanzie; mantenere il banner fino alla validazione.
- **Validazione:** la rimozione del banner è legale (D15); la sostituzione dei segnaposto con dati verificati è
  fattuale.

### C11 — Cookie policy senza `rm_utm` e `rm_review` · gravità bassa · fattuale

- **Testo oggi:** "Questo sito non usa cookie di profilazione né cookie pubblicitari. Le statistiche di visita sono
  raccolte con Vercel Web Analytics in forma aggregata e anonima, senza cookie…"
- **Perché può essere un rischio:** la norma sui cookie riguarda qualsiasi informazione salvata nel dispositivo. Il
  sito salva `rm_utm` nella memoria di sessione (solo se il link ha parametri di campagna) e imposta il cookie tecnico
  `rm_review` (solo per il team, 30 giorni). Sono strumenti tecnici, ma non sono descritti.
- **Correzione minima:** le due frasi della Preview.
- **Validazione:** fattuale; la qualificazione come "tecnici" va confermata (D10).

### C12 — Statistiche definite "anonime" · gravità bassa · fattuale

- **Testo oggi:** "Statistiche di visita aggregate e anonime tramite Vercel Web Analytics, che non usa cookie."
- **Perché può essere un rischio:** "anonimo" è una qualificazione giuridica; il conteggio si basa su un codice
  giornaliero calcolato da IP e browser. Affermare l'anonimato senza valutazione può risultare inesatto.
- **Correzione minima:** "Statistiche di visita aggregate tramite Vercel Web Analytics, che non usa cookie e non
  identifica il singolo visitatore." (Preview).
- **Validazione:** fattuale (si toglie un'affermazione, non se ne aggiunge una).

### C13 — Data di aggiornamento mancante · gravità bassa · fattuale

- **Testo oggi:** "Ultimo aggiornamento: [CONTENT TO BE PROVIDED]" (informativa e cookie policy, IT/EN).
- **Perché può essere un rischio:** non si sa a quale versione si riferisce il testo.
- **Correzione minima:** data della pubblicazione della revisione (es. "17 dicembre 2026" come in Preview).
- **Validazione:** fattuale; alla validazione legale diventa la data della validazione.

### C14 — Elementi art. 13 non presenti · gravità bassa · misto

- **Testo oggi:** la sezione 6 non cita il diritto di opposizione; non ci sono indicazioni sull'obbligatorietà del
  conferimento, sull'assenza di decisioni automatizzate, sul fatto che la revoca non pregiudica il trattamento
  precedente.
- **Perché può essere un rischio:** sono elementi dell'art. 13.2; l'impatto pratico è limitato.
- **Correzione minima:** opposizione e disiscrizione (già in Preview); le altre frasi proposte in D17.
- **Validazione:** l'aggiunta dei diritti è fattuale (descrive diritti di legge); le altre frasi vanno validate (D17).

### C15 — Base giuridica "consenso" per il ricontatto · gravità bassa (da valutare) · legale

- **Testo oggi:** "Ricontattarti e indicarti persone, network e risorse dell'ecosistema: consenso (art. 6.1.a GDPR)."
- **Perché può essere un rischio:** la base più adatta potrebbe essere l'art. 6.1.b (risposta a una richiesta
  dell'interessato); il sistema registra già la casella come presa visione. Incoerenza da valutare, non un errore
  certo. Oggi i moduli sono spenti.
- **Correzione minima:** nessuna senza parere legale (D03).
- **Validazione:** legale.

---

## Note

- **Mappa Italian Rainforest:** non è attiva in Production, quindi la sua assenza dal testo non è oggi una criticità.
  Va citata prima di attivarla (D12).
- **Analytics avanzati / Meta Pixel:** non installati; nessuna criticità attuale.
- **Correzioni puramente fattuali** (pubblicabili senza validazione legale se l'utente lo decide, mantenendo il banner
  BOZZA): C01, C02, C05, C06 (fornitore e descrizione), C07, C08, C09 (nomi), C11, C12, C13, la parte fattuale di C04
  (regione Vercel e sedi) e l'aggiunta del diritto di opposizione in C14. La bozza della Preview `b76c00f` le contiene
  già, insieme alla dicitura provvisoria per C03 e per le garanzie di C04; pubblicarla in Production resta una
  decisione dell'utente (cancello "privacy e consensi" del protocollo di rilascio).
- **Correzioni che richiedono il legale:** C03 (periodi), C04 (garanzie), C10 (rimozione del banner), C14 (frasi
  aggiuntive), C15 (base giuridica).
