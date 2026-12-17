# Piano QA con indirizzi email reali — Rainmakers.it

Preparato il 2026-12-17 a partire dal codice (`lib/pipeline/`, `lib/notify/`, `lib/brevo/`, `app/api/`). **Nulla di
questo è stato eseguito.** Completa e sostituisce nei dettagli (conteggi, oggetti, pulizia) il §3–§6 di
`docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md`.

In breve: servono **2 caselle email di prova** che Charlotte controlla (A e B). Il test si fa **solo sulla Preview**
(https://rainmakers-preview.vercel.app/it), dopo B2 (Supabase, Tobia). Partono **17 email** in tutto (7 ad A, 2 a B, 8 a
info@rainmakers.it), molto sotto il limite di 300 al giorno del piano gratuito Brevo. Alla fine si cancella tutto.

Il flusso è già stato simulato con servizi finti (`npm run test:pipeline`, test 33): stessi passi, stessi conteggi.

---

## 1. Quali test hanno davvero bisogno di un indirizzo reale

| Funzione del sito | Serve email reale? | Perché |
|---|---|---|
| Form "Innova la tua azienda", "Investi con noi", "Accelera la tua startup", "Unisciti al Giveback", "Lavora con noi" (`/api/join`) | **Sì** | email di benvenuto (template 6, 6, 7, 8, 9) al richiedente + notifica a info@ |
| Gocce di Innovazione — iscrizione con doppio opt-in (`/api/newsletter`, conferma, disiscrizione) | **Sì** | email di conferma con link, poi benvenuto (template 5) |
| Casella "Gocce" nei form di richiesta | **Sì** (stessa casella A) | email di conferma Gocce |
| Notifiche interne a info@rainmakers.it (5 trigger SMTP + "iscrizione confermata") | **Sì** (info@ è già reale) | verificare che arrivino |
| Template DOI 18 | Facoltativo | oggi il piano prevede la conferma HTML del sito (template 18 non attivo in Brevo); se il team lo attiva: +1 email |
| Webhook Brevo "unsubscribed" | **No** | per scatenarlo servirebbe una campagna vera e la disiscrizione dal link Brevo, che mette l'indirizzo nella **blocklist globale** (anche per Italian Rainforest). Coperto da test simulato (test 32) + controllo che risponda 401 senza autorizzazione |
| Form recensioni (`/api/review`) | **No** | spento (risponde 404): la tabella `reviews` non esiste |
| Form "Connettiti" (`/api/lead`) e community WhatsApp (`/api/community`) | **No** | spenti (404), nessuna pagina li usa |
| Form "Contatti" | **No** | non esiste: i contatti sono link email a info@ |

## 2. Chi riceve cosa (un test completo)

Mittenti: email ai richiedenti = **info@rainmakers.it "Il team di Rainmakers"** (API Brevo; nei template 5–9 il mittente è
quello del template). Notifiche interne = **"Rainmakers Website" <info@rainmakers.it>** via SMTP Brevo, con Rispondi-a =
il richiedente. In Preview gli oggetti delle notifiche interne iniziano con `[TEST PREVIEW]`.

| # | Azione (sulla Preview) | Email ad A | Email a B | Email a info@rainmakers.it |
|---|---|---|---|---|
| 1 | A compila **Innova la tua azienda** | "Benvenuto in Rainmakers" (template **6**) | — | `[TEST PREVIEW] [RAINMAKERS] Nuova richiesta – Innova la tua azienda` (SMTP) |
| 2 | A compila **Investi con noi** | "Benvenuto in Rainmakers" (template **6**) | — | `… Nuova richiesta – Innova la tua azienda` (la riga "Form" dice "Investi con noi") |
| 3 | A compila **Accelera la tua startup** + PDF | "Benvenuto in Rainmakers" (template **7**) | — | `… Nuova richiesta – Accelera la tua startup` (senza allegato) |
| 4 | A compila **Unisciti al Giveback** e **spunta la casella Gocce** | "Benvenuto in Rainmakers" (template **8**) + "Conferma la tua iscrizione a Gocce di Innovazione" (HTML) | — | `… Nuova richiesta – Unisciti al Giveback` (la casella Gocce non genera notifiche) |
| 5 | A compila **Lavora con noi** + CV PDF | "Grazie per la tua candidatura a Rainmakers" (template **9**) | — | `… Nuova candidatura – Lavora con noi` (senza allegato) |
| 6 | A rimanda il form 1 (doppio clic) | — | — | — |
| 7 | A clicca il link di conferma Gocce → pulsante | "Benvenuto su Gocce di Innovazione" (template **5**) | — | "✉️ Newsletter: nuova iscrizione confermata — A" (API Brevo) |
| 8 | B si iscrive a Gocce dal footer della **versione EN** | — | "Confirm your subscription to Gocce di Innovazione" (HTML) | `… Nuova richiesta di iscrizione – Gocce di Innovazione` (SMTP) |
| 9 | B conferma dal link | — | "Benvenuto su Gocce di Innovazione" (template **5**, testo in italiano) | "✉️ Newsletter: nuova iscrizione confermata — B" |
| 10 | B si iscrive di nuovo | — | — (messaggio "già iscritto") | — |
| 11 | B si disiscrive dal link "disiscriviti" della pagina di conferma (riga 9) → pulsante | — | — | — |
| 12 | Controlli senza email: validazione, `/api/review` `/api/lead` `/api/community` → 404, webhook senza autorizzazione → 401, `/api/notify/health`, `/api/cron/crm-sync` (Preview) | — | — | — |
| | **Totale** | **7** | **2** | **8** (6 SMTP + 2 API) |

**Totale: 17 email** (+1 se si prova il template 18; +eventuali ripetizioni). Il limite Brevo di **300/giorno vale per
l'intero account, condiviso con Italian Rainforest**: prima del test guardare in Brevo quante email sono già partite oggi.
Le email di benvenuto sono solo in italiano (le versioni inglesi dei template non esistono ancora).

Nessun altro indirizzo può ricevere email dai richiedenti: in Preview conferme e benvenuti partono solo verso gli
indirizzi in `CRM_TEST_RECIPIENTS` (gli altri restano salvati ma la welcome diventa `BLOCKED`). **Attenzione:** la
Preview è pubblica; mentre le simulazioni sono spente, chiunque compili un form sulla Preview genera comunque una
notifica a info@rainmakers.it (mai email a sé stesso). Per questo la finestra di test va tenuta breve.

## 3. Ambiente e interruttori

- Solo **Preview**. Le righe create hanno `is_test = true` e source "RAINMAKERS WEBSITE (PREVIEW TEST)"; il job di
  retry della Preview lavora solo sulle righe `is_test = true` (mai su righe di Production).
- Prima del test (variabili Preview, scritte da Claude con la CLI Vercel, poi redeploy della Preview):
  `CRM_EMAIL_DRY_RUN=0`, `INTERNAL_NOTIFICATION_DRY_RUN=0`, `CRM_TEST_RECIPIENTS=<A>,<B>`, `BREVO_DOI_TEMPLATE_ID`
  rimosso (conferma HTML; lasciarlo a 18 solo se il team ha attivato il template 18). Restano accesi
  `CRM_SYNC_AIRTABLE_ENABLED`, `CRM_SYNC_BREVO_ENABLED`, `CRM_WELCOME_ENABLED`, `BREVO_RM_ATTRIBUTES`.
- Controllo: `GET https://rainmakers-preview.vercel.app/api/diagnostics/pipeline` deve mostrare
  `crmEmailDryRun: false`, `internalNotificationDryRun: false`, `testRecipients.count: 2` con i due domini attesi,
  `smtpConfigured: true`, sync tutte `true`.
- Dopo il test: `CRM_EMAIL_DRY_RUN=1`, `INTERNAL_NOTIFICATION_DRY_RUN=1`, `BREVO_DOI_TEMPLATE_ID=18`,
  `CRM_TEST_RECIPIENTS` al valore precedente, redeploy, nuovo controllo della diagnostica.
- Production non viene toccata.

## 4. Dove finiscono i dati

| Sistema | Cosa viene scritto |
|---|---|
| **Supabase** (progetto `wxdocfsqonmhkmhokfhf`) | `corporate_innovation_requests` 2 righe (form 1 e 2), `startup_acceleration_requests` 1, `giveback_requests` 1, `job_applications` 1, `newsletter_subscribers` 2 (A, B); tutte `is_test = true`. Bucket privato `join-documents`: 2 PDF (`pitch/AAAA/MM/<uuid>.pdf`, `cv/AAAA/MM/<uuid>.pdf`) |
| **Airtable staging** (base `appvqTL4nbC6uzOQ6`, mai il master `tblrIdWOLLeGADUuP`) | INNOVATE YOUR COMPANY `tblEqAtJKrziauUJd` 2 record, ACCELERATE YOUR STARTUP `tbl5nT4GMYFWI9zVK` 1, JOIN THE GIVEBACK `tblUCvnHUpEafb4sO` 1, WORK WITH US `tblpvKSsOcEYRclYn` 1 (campo FORM che inizia con `[TEST PREVIEW]`); NEWSLETTER SUBSCRIBED USERS `tblCMip5XHCfEcv03` 2 (Name che inizia con `[TEST PREVIEW]`; B poi in STATUS 2 = UNSUBSCRIBED) |
| **Brevo** (account condiviso con Italian Rainforest) | contatto A nelle liste **9, 10, 11, 12** e **6**; contatto B nella lista **6**, poi rimosso dalla 6. Attributi scritti: solo FIRSTNAME, LASTNAME e `RM_*`. Log transazionali (non cancellabili, innocui) |
| **Caselle** | A, B, info@rainmakers.it |

Dati da usare: nome `E2E`, cognome `TEST 1…5`, organizzazione `RM E2E TEST 2026-12-xx`, sito `example.com`, messaggio
`E2E TEST — da eliminare`, PDF di prova di 1 pagina. Nessun dato di persone o aziende reali.

## 5. Pulizia (stessa sessione, dopo aver raccolto le prove)

1. **Supabase — prima i percorsi dei PDF**, poi le righe. SQL Editor (Tobia) o Claude via API con chiave di servizio,
   solo con approvazione:
   ```sql
   select pitch_storage_path from public.startup_acceleration_requests where is_test and lower(email) in ('<a>','<b>');
   select cv_storage_path    from public.job_applications              where is_test and lower(email) in ('<a>','<b>');
   ```
   Storage → bucket `join-documents` → apri i due percorsi → Delete (Supabase non permette di cancellare i file con SQL).
   Poi:
   ```sql
   begin;
   delete from public.corporate_innovation_requests where is_test and lower(email) in ('<a>','<b>');
   delete from public.startup_acceleration_requests where is_test and lower(email) in ('<a>','<b>');
   delete from public.giveback_requests             where is_test and lower(email) in ('<a>','<b>');
   delete from public.job_applications              where is_test and lower(email) in ('<a>','<b>');
   delete from public.newsletter_subscribers        where is_test and lower(email) in ('<a>','<b>');
   commit;
   ```
   Risultati attesi dei delete: 2, 1, 1, 1, 2. Verifica: `npm run -s supabase:verify` (righe di nuovo a 0).
2. **Airtable staging**: nelle 5 tabelle sopra, cercare `[TEST PREVIEW]` (o l'email A/B) e cancellare i 7 record
   (controllare che il SUPABASE ID sia uno degli id raccolti). Mai toccare il master né le tabelle IRF.
3. **Brevo**: Contatti → cercare A → se il contatto esisteva già prima del test, rimuoverlo dalle liste 6, 9, 10, 11, 12;
   altrimenti eliminare il contatto. Stessa cosa per B (lista 6). Mai la blocklist, mai le liste 7 e 14.
4. **Vercel Preview**: ripristino delle variabili (§3) e redeploy; diagnostica di nuovo `true / true`.
5. **Caselle**: archiviare le email di test (A, B, info@).
6. **Report**: id creati e cancellati, email ricevute (con oggetto), esito PASS/FAIL di ogni riga del §2.

Se qualcosa va storto a metà: fermarsi, fare la pulizia 1–4 di ciò che è stato creato, poi il report.

## 6. Procedura unica, quando arrivano gli indirizzi

Prerequisiti: B2 applicato da Tobia (`docs/crm/B2_RUNBOOK_TOBIA.md`) e `npm run -s supabase:verify` = PASS.

1. Charlotte manda questo testo, compilato:
   > Autorizzo sulla sola **Preview** Rainmakers il test con email reali di `docs/release/QA_REAL_EMAIL_PLAN.md`:
   > A = `…`, B = `…`; modifica temporanea delle variabili Preview del §3 e loro ripristino; 17 email reali (A, B,
   > info@rainmakers.it); scritture Supabase (`is_test`), Airtable staging, contatti Brevo A e B nelle liste 6 e 9–12;
   > pulizia del §5. Nessun deploy Production, DNS, piano Brevo o modifica a Italian Rainforest.
2. Claude: variabili Preview + redeploy + `npm run -s preview:verify -- --all --commit <sha>` + diagnostica (§3).
3. Charlotte (≈ 20 min, browser): esegue le righe 1–11 del §2 sulla Preview, nell'ordine, e segna cosa arriva in A, B e
   info@ (oggetto, ora, mittente, eventuale cartella spam).
4. Claude: riga 12 (controlli tecnici), verifica righe Supabase / record Airtable / liste Brevo, raccoglie gli id.
5. Claude + Tobia: pulizia del §5, ripristino delle variabili, report finale.

Tempo totale stimato: ≈ 50 min.
