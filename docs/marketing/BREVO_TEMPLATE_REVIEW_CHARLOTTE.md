# Email di benvenuto Brevo: revisione per Charlotte

> **Esito 21 dicembre 2026:** Charlotte ha approvato T1–T5, più il link del pulsante verso https://www.rainmakers.it/it
> (prima `#top`, non portava da nessuna parte) e il pulsante allargato a 430 px. Applicato in Brevo lo stesso giorno
> (PUT 204, riletto: nessun "Carducci", nessun `#top`, frase newsletter solo nel template 5). Oggetti allineati in
> `lib/pipeline/config.ts`. Backup dei template prima della modifica: fuori dal repository (scratchpad della sessione).
> Invio di prova: non ancora fatto, servono gli indirizzi QA autorizzati.

Data: 21 dicembre 2026. Template letti in **sola lettura** dall'API Brevo (5, 6, 7, 8, 9). In Brevo non è stato
modificato nulla: ogni correzione qui sotto si applica solo dopo la tua approvazione.

## In breve

Le email di benvenuto **contengono già il testo inglese**: ogni email ha prima l'italiano e poi, dopo una riga di
separazione, la versione inglese. La voce "corpi in inglese da scrivere" del registro attività (B9) era imprecisa e
non richiede nuovi testi. Restano invece **5 correzioni** da decidere, elencate qui sotto.

| Template | Modulo | Oggetto attuale |
|---|---|---|
| 5 | Gocce di Innovazione (newsletter) | Benvenuto su Gocce di Innovazione |
| 6 | Innovate your company | Benvenuto in Rainmakers |
| 7 | Accelerate your startup | Benvenuto in Rainmakers |
| 8 | Join the Giveback | Benvenuto in Rainmakers |
| 9 | Work with us | Grazie per la tua candidatura a Rainmakers |

## Correzioni proposte (da approvare)

### T1. Indirizzo della sede nel piè di pagina — tutti i template · priorità alta

- **Oggi:** "Via Giosuè Carducci, 8, 20123, Milano".
- **Perché:** è il vecchio indirizzo. Il sito, l'informativa privacy e il piè di pagina di www.rainmakers.it riportano
  "Via Emilio Motta, 17, 20144 Milano" (confermato dal team, `content/shared.ts`).
- **Proposta:** "Via Emilio Motta, 17, 20144 Milano".
- **Dove si cambia:** Brevo → Impostazioni → Mittenti, domini e IP dedicati / Informazioni azienda (l'indirizzo del
  piè di pagina è di solito quello del profilo aziendale), oppure nel blocco piè di pagina di ciascun template.

### T2. Frase "newsletter" nelle email dei moduli — template 6, 7, 8, 9 · priorità alta

- **Oggi:** "You've received this email because you've subscribed to our newsletter." e il link "Unsubscribe".
- **Perché:** chi riceve queste email ha compilato un modulo di richiesta, non si è iscritto alla newsletter; la frase
  è inesatta e contraddice quella corretta poco sopra ("Ricevi questa email perché hai inviato una richiesta…").
- **Proposta:** togliere dal piè di pagina dei template 6–9 la frase sulla newsletter (la spiegazione corretta è già nel
  corpo). Il link di disiscrizione: decisione da prendere con il referente legale, perché sono email legate a una
  richiesta e non promozionali.

### T3. Pulsante solo in italiano — tutti i template · priorità media

- **Oggi:** "SCOPRI RAINMAKERS".
- **Proposta:** "SCOPRI RAINMAKERS · DISCOVER RAINMAKERS", oppure lasciarlo così se preferisci un pulsante unico.

### T4. Oggetto solo in italiano — tutti i template · priorità media

- **Oggi:** oggetti solo in italiano (tabella sopra), anche per chi compila il sito in inglese.
- **Proposta:** oggetti bilingui, ad esempio:
  - 5: "Benvenuto su Gocce di Innovazione | Welcome to Gocce di Innovazione"
  - 6, 7, 8: "Benvenuto in Rainmakers | Welcome to Rainmakers"
  - 9: "Grazie per la tua candidatura | Thank you for your application"
- **Nota tecnica:** gli stessi oggetti sono scritti anche nel codice del sito (`lib/pipeline/config.ts`); se approvi, li
  aggiorniamo nei due posti insieme.

### T5. Frase ripetuta — template 5 · priorità bassa

- **Oggi:** dopo il testo inglese torna la frase italiana "Ricevi questa email perché ti sei iscritto a Gocce di
  Innovazione…", già presente sopra.
- **Proposta:** togliere la ripetizione.

### Osservazioni minori (nessuna azione richiesta)

- Template 6, 7, 8: il titolo grande dice "Benvenuto **su** Rainmakers", l'oggetto "Benvenuto **in** Rainmakers".
  Se vuoi uniformare, proponiamo "in".
- Il testo dell'anteprima (riga grigia nella casella di posta) è "Welcome to Rainmakers" in inglese.

## Cosa ci serve da te

Per ciascuna voce T1–T5: **sì / no / testo diverso**. Con le tue risposte applichiamo le modifiche in Brevo, rifacciamo
i controlli e ti mandiamo un'email di prova solo agli indirizzi QA autorizzati.

## Le altre attività in attesa

- **Archivio blog** (30 articoli in Preview): approvazione editoriale e immagini → `docs/marketing/ARCHIVIO_WORDPRESS_CHARLOTTE.md`.
- **Search Console e anteprime social**: richiedono il tuo accesso agli account Google, Facebook e LinkedIn; la guida
  passo per passo è nelle ultime due sezioni dello stesso documento. La sitemap (https://www.rainmakers.it/sitemap.xml)
  si può inviare già ora, senza aspettare l'archivio.
