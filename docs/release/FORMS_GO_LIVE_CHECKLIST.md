# Apertura dei form sul sito ufficiale — lista di controllo

Preparata il 22/12/2026. **Non ancora eseguita.** Va seguita il giorno in cui arriva l'ok del legale. Riguarda i 4 form
"Come vuoi iniziare?" e l'iscrizione a Gocce di Innovazione. Il form recensioni e i form vecchi (`/api/lead`,
`/api/community`) restano spenti.

Durata prevista: circa 1 ora e mezza, compresa la prova reale e la pulizia.

## A. Condizioni da avere prima di iniziare (tutte)

| # | Condizione | Stato al 22/12 |
|---|---|---|
| A1 | Aggiornamento del database (B2) applicato: `npm run -s supabase:verify` → PASS | ✅ 22/12 |
| A2 | Prova completa sulla Preview superata | ✅ 22/12, 14/14 (`docs/crm/RAINMAKERS_CRM_IMPLEMENTATION_STATUS.md`) |
| A3 | Accordo dati Google Workspace accettato | ✅ verificato 22/12 |
| A4 | Accordo dati Airtable **firmato** (DocuSign, Francesco) | ⏳ modulo inviato 22/12 |
| A5 | Risposte di Francesco: sede legale e "a Socio Unico", DPO, proprietà di Italian Rainforest e dell'account Brevo | ⏳ |
| A6 | **Approvazione scritta del legale** sul testo di informativa privacy e cookie policy | ⏳ |
| A7 | Testo approvato inserito sul sito, con i 2 punti ancora da definire completati (conservazione dei dati, garanzie per i trasferimenti extra UE) e **scritta "BOZZA" tolta solo con l'approvazione** | ⏳ |
| A8 | Ok esplicito di Charlotte all'apertura dei form in Production | ⏳ |

Se manca anche una sola condizione, non si procede.

## B. Decisioni da prendere prima (Charlotte)

| # | Decisione | Proposta |
|---|---|---|
| B1 | Nel sito ufficiale le richieste vanno subito anche ad Airtable (base di **staging**) e Brevo (liste 9–12 e 6)? | Sì: è il flusso provato sulla Preview |
| B2 | Mail di benvenuto automatiche (modelli 5–9) attive dal primo giorno? | Sì: provate il 22/12 |
| B3 | Trasferimento automatico alla tabella principale Airtable | **No**: resta spento, decisione separata |
| B4 | Form recensioni | Resta spento: la tabella `reviews` non esiste |
| B4b | Spostamento dei disiscritti di Gocce in NEWSLETTER RM UNSUBSCRIBED USERS (`CRM_NEWSLETTER_UNSUB_MOVE_ENABLED=1`) | Sì, insieme ad Airtable: provato sulla Preview il 22/12 |
| B4c | Uscite in RM - USERS OUT (REJECT / DELETE, `CRM_USERS_OUT_ENABLED=1`) | Sì, dopo che il legale ha indicato per quanto conservare i registri |
| B5 | Destinatario delle notifiche interne | info@rainmakers.it (già così) |

## C. Preparazione sulla Preview

1. Inserire nel sito il testo approvato dal legale (`content/it/legal-published.ts`, `content/en/legal-published.ts`).
   L'inglese è una traduzione del testo approvato, da far vedere a Charlotte.
2. Typecheck, lint, test, build. Commit unico. Push di `preview/rainmakers`, poi allineare l'indirizzo legacy e
   lanciare `preview:verify --all --commit <sha>`.
3. Charlotte rilegge informativa e cookie policy sulla Preview (IT ed EN) e conferma.
4. **Link all'informativa per i candidati** (decisione di Charlotte, 22/12/2026): sotto "Lavora con noi" (scheda e
   form candidature) aggiungere "Prima di inviare il CV leggi l'informativa privacy" con il link alla sezione candidati
   dell'informativa approvata (IT ed EN). Solo dopo l'approvazione: oggi l'informativa pubblicata non ha quella sezione.
5. **Risposta automatica alle candidature (D19)**, con il testo approvato dal legale (proposte, Parte 4):
   - Gmail di info@rainmakers.it: filtro sull'oggetto "Rainmakers — Lavora con noi" / "Rainmakers — Work with us" →
     invio della risposta predefinita (Charlotte, guidata passo passo);
   - modulo: aggiungere lo stesso contenuto al modello Brevo 9 (WELCOME EMAIL - WORK WITH US). È una modifica a un
     modello Brevo: **approvata da Charlotte il 22/12/2026**, da eseguire con il testo D19 approvato dal legale
     (nel blocco italiano del modello; l'inglese dopo la traduzione approvata), poi un invio di prova in Preview a
     `CRM_TEST_RECIPIENTS` prima della riapertura.

## D. Rilascio in Production

1. Annotare il deployment Production attuale: serve per il ripristino.
2. Variabili Production su Vercel (mai stampare i valori):
   - `NEXT_PUBLIC_FORMS=on`
   - secondo le decisioni B1–B2: `CRM_SYNC_AIRTABLE_ENABLED=1`, `CRM_SYNC_BREVO_ENABLED=1`, `CRM_WELCOME_ENABLED=1`,
     `BREVO_RM_ATTRIBUTES=1`; secondo B4b–B4c: `CRM_NEWSLETTER_UNSUB_MOVE_ENABLED=1`, `CRM_USERS_OUT_ENABLED=1`
   - con Airtable acceso: `AIRTABLE_SYNC_PAT` (il token ruotato il 22/12, "Rainmakers sito – sync staging"), copiato dal
     file `.env.local` senza mostrarlo; oggi esiste solo in Preview
   - **non** impostare: `CRM_EMAIL_DRY_RUN`, `INTERNAL_NOTIFICATION_DRY_RUN`, `CRM_TEST_RECIPIENTS`,
     `CRM_MASTER_TRANSFER_ENABLED`, `NEXT_PUBLIC_REVIEWS_FORM`, `LEGACY_FORMS_ENABLED`, `BREVO_DOI_TEMPLATE_ID`
     (in Production si usa la conferma HTML: il modello 18 non è attivo).
3. Aggiornare `scripts/release/production-preflight.mjs`: togliere da `ABSENT` le variabili accese al punto 2 e
   aggiungerle a `REQUIRED`. Commit, ripetere il punto C2.
4. Procedura normale di rilascio (`docs/release/AUTO_DEPLOY_PROTOCOL.md`): worktree pulito, `deploy-production.mjs`,
   prova del candidato, `release:promote`.
5. Controllo di www.rainmakers.it: `X-Rm-Build` = sha; i form si vedono e non mostrano più il messaggio "scrivi a
   info@"; informativa e cookie policy approvate visibili.

## E. Prova reale sul sito ufficiale (subito dopo il rilascio)

Con un indirizzo di prova di Charlotte. Dati riconoscibili: nome `E2E`, cognome `TEST PROD`, messaggio
`E2E TEST — da eliminare`.

| # | Prova | Atteso |
|---|---|---|
| E1 | Form "Innova la tua azienda" | Messaggio di conferma; riga in Supabase (`is_test = false`); notifica a info@; record nello staging Airtable; contatto nella lista Brevo 9; mail di benvenuto |
| E2 | Iscrizione a Gocce in italiano | Mail di conferma; dopo il clic: "Iscrizione confermata", lista Brevo 6, mail di benvenuto (modello 5) |
| E3 | Firewall: 12 invii in un minuto dallo stesso indirizzo | Dall'11° in poi risposta 429. Le persone vere non arrivano mai a 10 invii al minuto |
| E4 | Recensioni, `/api/lead`, `/api/community` | 404 |

**Richieste di iscrizione arrivate via email** (dal 22/12/2026 il sito, con i form chiusi, promette "ti manderemo
un'email con il link per confermare l'iscrizione"): subito dopo E2, inserire ogni indirizzo che ha scritto a
info@rainmakers.it con oggetto "Iscrizione a Gocce di Innovazione" nel form Gocce del sito ufficiale, nella lingua
della richiesta. Ognuno riceve la mail di conferma (double opt-in): è iscritto solo se clicca. Mai aggiungerli
direttamente alla lista Brevo 6. Segnare nel foglio delle richieste data e indirizzo.

Pulizia subito dopo: cancellare le righe di prova per id esatto (Supabase), i record nello staging Airtable, il contatto
di prova dalle liste Brevo. Controllare che le tabelle tornino a 0 righe, salvo richieste vere arrivate nel frattempo.

## F. Controlli nei primi 2 giorni

- Ogni mattina dopo le 07:00: esito del job `crm-sync` (risponde 200; nessuna riga bloccata in errore).
- Log di Vercel: nessun errore 5xx su `/api/join` e `/api/newsletter`.
- Brevo: nessun rimbalzo (bounce) o segnalazione di spam sulle mail di benvenuto e di conferma.
- info@rainmakers.it: una notifica per ogni richiesta arrivata.

## G. Ripristino in caso di problemi

1. Subito: `npm run release:promote -- --rollback <deployment annotato al punto D1>`. I form tornano chiusi, con il
   messaggio "scrivi a info@rainmakers.it", in meno di un minuto.
2. Poi togliere `NEXT_PUBLIC_FORMS` dalle variabili Production, così il prossimo rilascio non li riapre per errore.
3. Le richieste già salvate restano nel database: non si perde nulla.
4. Annotare cosa è successo nel registro dei rilasci.

## H. Cosa NON fa questa lista

Non tocca DNS, SSL, Italian Rainforest, il modello Brevo 18, la tabella principale Airtable né le regole di
sicurezza del database. Non cambia il firewall, che resta in modalità 429.
