# Rainmakers.it — CRM integrations and automations

Stato al 2026-12-01 · Architettura: schema "RAINMAKERS CRM INTEGRATIONS AND AUTOMATIONS OVERVIEW" (team, 2026-12-01).
Questo documento sostituisce, per i form e la newsletter, il flusso CRM 0010 (`contacts` / `form_submissions`), che il sito non usa più.

## 1. Flussi

```
Sito (5 form + newsletter) ──► Supabase (una tabella per form) ──► Airtable staging (una tabella per form)   ← approvazione manuale → master RAINMAKERS OS
                                                                └─► Brevo (una lista per form) ──► welcome email (template del team, un solo destinatario)
Airtable master RAINMAKERS OS ──► numeriche del sito (lib/kpi, PRD §27)
```

- Supabase è la fonte primaria: il sito risponde "inviato" solo dopo il salvataggio.
- Airtable e Brevo sono **due passi indipendenti**: un errore di uno non blocca l'altro.
- Ogni riga porta lo stato di ogni destinazione (`airtable_sync_*`, `brevo_sync_*`, `welcome_*`): è l'outbox persistente.
  I passi partono subito dopo la risposta (background della funzione Vercel) e il job `/api/cron/crm-sync` riprende ciò che è fallito
  (backoff 5→160 min, max 6 tentativi). Nessun processo locale è necessario.
- La welcome email parte solo dopo l'ingresso nella lista Brevo, è "prenotata" in modo atomico (una sola per richiesta) e, se la
  risposta di Brevo si perde, viene cercata per tag (`rm-welcome-<tabella>-<id>`) invece di essere rinviata.

## 2. Mapping (ID non segreti)

| Form del sito | Supabase | Airtable (base `appvqTL4nbC6uzOQ6`) | Lista Brevo | Template welcome |
|---|---|---|---|---|
| Innova la tua azienda | `corporate_innovation_requests` | INNOVATE YOUR COMPANY `tblEqAtJKrziauUJd` | #9 LIST WELCOME EMAIL - INNOVATE YOUR COMPANY | #6 |
| Investi con noi (5° form del sito) | `corporate_innovation_requests` (FORM = "Investi con noi") | INNOVATE YOUR COMPANY | #9 | #6 |
| Accelera la tua startup | `startup_acceleration_requests` | ACCELERATE YOUR STARTUP `tbl5nT4GMYFWI9zVK` | #10 | #7 |
| Unisciti al Giveback | `giveback_requests` | JOIN THE GIVEBACK `tblUCvnHUpEafb4sO` | #11 | #8 |
| Lavora con noi | `job_applications` | WORK WITH US `tblpvKSsOcEYRclYn` | #12 | #9 |
| Gocce di Innovazione | `newsletter_subscribers` | NEWSLETTER SUBSCRIBED USERS `tblCMip5XHCfEcv03` | #6 Lista nuovi iscritti a Gocce di Innovazione | #5 |

- Mai scritti dal sito: master RAINMAKERS OS `tblrIdWOLLeGADUuP`; liste Brevo #7 (Rainforest Radar) e #14; template #2, #10 e #11 (Italian Rainforest). Il codice li rifiuta esplicitamente e invia **solo** i template Rainmakers 5–9 e 18 (`BREVO_ALLOWED_TEMPLATES`, `lib/pipeline/config.ts`).
- Airtable: upsert sul campo **SUPABASE ID**; i campi di revisione (APPROVAZIONE MANUALE, REVIEW STATUS, REVIEWER, NOTE INTERNE, MASTER …) non vengono mai scritti.
- CV e pitch: restano nel bucket privato `join-documents`; in Airtable solo il riferimento `supabase://join-documents/<path>`, nessun URL pubblico.
- Brevo: contatto creato/aggiornato con FIRSTNAME, LASTNAME ed email e **aggiunto** alla lista (altre liste, blocklist e preferenze invariate).
- Attributi Brevo: sono dell'intero account, condiviso con Italian Rainforest. `SUPABASE_ID`, `SOURCE_FORM`, `PLAYER_TYPE`, `INDUSTRY`, … esistono già (probabilmente IR): il sito **non li scrive mai**, per non sovrascrivere i dati IR di un contatto presente in entrambi i progetti. Attributi propri di Rainmakers, da creare in Brevo (Contatti → Impostazioni → Attributi, tipo testo salvo dove indicato) e poi attivare con `BREVO_RM_ATTRIBUTES=1`: `RM_SUPABASE_ID` (`<tabella>:<uuid>`), `RM_FORM`, `RM_SOURCE`, `RM_LANGUAGE`, `RM_ORGANIZATION`, `RM_NEWSLETTER_CONSENT` (booleano; solo da un'iscrizione Gocce confermata: una richiesta da form non è un consenso).
- Welcome: inviate dal sito con l'API transazionale (un solo meccanismo). Le liste 6 e 9–12 **non devono avere automazioni native Brevo** sull'ingresso in lista, altrimenti la welcome partirebbe due volte (le automazioni non sono leggibili via API: verificare in Brevo → Automazioni). Mittente di tutti i template Rainmakers (5–9, 18): **info@rainmakers.it / "Il team di Rainmakers"** (dominio autenticato, Brevo code + DKIM + DMARC, 2026-12-08); `BREVO_WELCOME_SENDER_EMAIL` / `_NAME` non servono.
- Campi Airtable creati il 2026-12-01 (mancavano): WORK WITH US → EMAIL; NEWSLETTER SUBSCRIBED USERS → SUPABASE ID, EMAIL, FIRST NAME, LAST NAME.

## 3. Newsletter Gocce di Innovazione

PENDING (consenso + versione registrati, email di conferma con link firmato, valido 48 h) → **SUBSCRIBED** (doppio opt-in) → Airtable + lista Brevo #6 + welcome #5 (una per ciclo di iscrizione) → UNSUBSCRIBED (link firmato nel sito o webhook Brevo: rimozione dalla sola lista #6).
Chi compila un form entra in newsletter solo spuntando la casella separata, e comunque solo dopo la conferma.

**Email di conferma (doppio opt-in), dal 2026-12-08:** con `BREVO_DOI_TEMPLATE_ID=18` il sito invia il template transazionale
**#18 "DOUBLE OPT-IN - GOCCE DI INNOVAZIONE"** (bilingue, non il DOI nativo Brevo legato alle liste) con i parametri
`DOIurl` (pagina nella lingua dell'iscrizione), `DOIurl_IT`, `DOIurl_EN` (pulsanti IT/EN, stesso token firmato),
`FIRSTNAME`, `LASTNAME`. Variabile assente → HTML generato dal codice (`lib/brevo/templates.ts`); valore diverso da 18 →
rifiutato (log) e HTML. I link aprono `/<it|en>/newsletter/confirm`: la conferma avviene solo col clic (POST), mai
all'apertura (GET). Errore ambiguo del template (timeout, 5xx, 429) → nessun fallback automatico e nessuna nuova email
per 10 minuti (niente doppioni); rifiuto netto (4xx) → HTML una volta. Valgono `CRM_TEST_RECIPIENTS` (fuori da Production)
e `CRM_EMAIL_DRY_RUN`; la conferma non dipende da `CRM_SYNC_BREVO_ENABLED` / `CRM_WELCOME_ENABLED`, che governano
lista #6 e welcome #5 dopo la conferma.

| Template Brevo Rainmakers | ID |
|---|---|
| WELCOME EMAIL - GOCCE DI INNOVAZIONE | 5 |
| WELCOME EMAIL - INNOVATE YOUR COMPANY | 6 |
| WELCOME EMAIL - ACCELERATE YOUR STARTUP | 7 |
| WELCOME EMAIL - JOIN THE GIVEBACK | 8 |
| WELCOME EMAIL - WORK WITH US | 9 |
| DOUBLE OPT-IN - GOCCE DI INNOVAZIONE | 18 |

Mittenti: email Brevo (template e HTML di ripiego) `info@rainmakers.it` / "Il team di Rainmakers" (`BREVO_FROM_EMAIL`,
`BREVO_FROM_NAME`); notifiche interne SMTP da `BREVO_SMTP_FROM=info@rainmakers.it` ("Rainmakers Website") a
`INTERNAL_NOTIFICATION_EMAIL=info@rainmakers.it`; `BREVO_REPLY_TO` vuoto (le risposte vanno al mittente).
team@rainmakers.it resta un indirizzo del team (inoltro Gmail), non è più un mittente.

**Gocce di Innovazione e Rainforest Radar (stesso account Brevo).** Il sito rimuove solo dalla lista 6 e ignora gli eventi delle altre liste. Ma il link di disiscrizione standard delle campagne Brevo mette il contatto nella **blocklist globale** dell'account: chi si disiscrive da Rainforest Radar smette di ricevere anche Gocce (e viceversa). Brevo non isola la blocklist per lista. Soluzione proposta (da configurare in Brevo, non fatta in autonomia): usare nelle campagne di entrambe le newsletter una pagina di "gestione iscrizioni" (modulo di disiscrizione per lista) invece del link di disiscrizione globale. Nessuna preferenza degli iscritti è stata modificata.

## 4. Codice

| File | Ruolo |
|---|---|
| `lib/pipeline/config.ts` | ID, interruttori, allowlist dei destinatari di test |
| `lib/pipeline/requests.ts` | colonne Supabase per ciascun form, inserimento idempotente (`idempotency_key`) |
| `lib/pipeline/airtable.ts` | mapping dei campi e upsert nelle sole tabelle staging |
| `lib/pipeline/brevo.ts` | contatto + lista, invio template, ricerca per tag |
| `lib/pipeline/newsletter.ts` | iscrizione, conferma, disiscrizione |
| `lib/pipeline/process.ts` | outbox: passi dovuti per riga, job di riconciliazione |
| `app/api/join`, `app/api/newsletter/*`, `app/api/webhooks/brevo`, `app/api/cron/crm-sync` | route |
| `supabase/realign/2026-12-01_crm_tracking_columns.sql` (+ `_down.sql`) | colonne di stato aggiunte alle 5 tabelle |
| `scripts/test-pipeline.ts` | 34 test end-to-end con servizi simulati |
| `lib/notify/*`, `app/api/notify/health` | notifiche interne SMTP (§10) |
| `lib/news.ts`, `content/news/articles.json`, `app/[locale]/news/[slug]`, `scripts/editorial/gdi-issue.ts` | NEWS e workflow editoriale (§12) |

## 5. Variabili d'ambiente (nessun valore qui)

| Variabile | Preview | Production | Note |
|---|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | ✓ (2026-12-01) | ✓ | stesso progetto `wxdocfsqonmhkmhokfhf` per entrambi |
| `AIRTABLE_SYNC_PAT` | ✓ | — | scrittura sulla base staging; **esposto in uno screenshot: da rigenerare** |
| `AIRTABLE_MASTER_PAT` (+ `AIRTABLE_KPI_*`) | ✓ | ✓ | solo lettura KPI (PRD §27) |
| `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `BREVO_FROM_NAME`, `BREVO_GDI_LIST_ID` | ✓ | ✓ | mittente `info@rainmakers.it` / "Il team di Rainmakers" (dal 2026-12-08) |
| `CRM_SYNC_AIRTABLE_ENABLED`, `CRM_SYNC_BREVO_ENABLED`, `CRM_WELCOME_ENABLED` | 1 | — (spenti) | interruttori indipendenti: `0` ferma subito il passo |
| `CRM_TEST_RECIPIENTS` | ✓ | — | fuori da Production le email partono solo verso questi indirizzi (le altre: `BLOCKED`) |
| `CRM_EMAIL_DRY_RUN` | 1 | — | invii simulati: nessuna email esce da Brevo (welcome = `SIMULATED`), il resto della catena gira davvero. Da togliere quando il dominio mittente è autenticato |
| `BREVO_WEBHOOK_SECRET` | ✓ (2026-12-01) | — | segreto nell'URL del webhook Brevo delle disiscrizioni |
| `NEWSLETTER_LINK_SECRET`, `CRON_SECRET` | ✓ (valori propri della Preview) | ✓ | |
| `BREVO_SMTP_HOST`, `_PORT`, `_USER`, `_PASSWORD`, `_FROM`, `INTERNAL_NOTIFICATION_EMAIL` | ✓ | — | notifiche interne (§10) |
| `INTERNAL_NOTIFICATION_DRY_RUN` | 1 | — | notifiche interne simulate fino all'autorizzazione dei test |
| `BREVO_RM_ATTRIBUTES` | — | — | `1` dopo aver creato gli attributi `RM_*` in Brevo |
| `BREVO_WELCOME_SENDER_EMAIL`, `BREVO_WELCOME_SENDER_NAME` | — | — | non servono: i template usano già info@rainmakers.it |
| `BREVO_DOI_TEMPLATE_ID` | 18 (da impostare) | — | template del doppio opt-in; assente → HTML del codice |
| `CRM_MASTER_TRANSFER_ENABLED`, `CRM_MASTER_TARGET_TABLE_ID`, `CRM_MASTER_REAL_TARGET_APPROVED`, `CRM_STAGING_CLEANUP` | — | — | §15: trasferimento spento di default; tabella isolata per i test; pulizia `off` / `dry-run` (default) / `delete` |
| `BREVO_NEWSLETTER_SENDER_EMAIL`, `BREVO_NEWSLETTER_SENDER_NAME`, `NEWS_PUBLIC_SITE_URL` | locale | — | workflow editoriale (§12), letti da `.env.local` |

## 6. Isolamento Preview / Production

Preview e Production usano lo **stesso** Supabase, la stessa base Airtable e lo stesso account Brevo. Per questo:
- le righe create fuori da Production hanno `is_test = true` e source "RAINMAKERS WEBSITE (PREVIEW TEST)"; in Airtable il campo FORM inizia con "[TEST PREVIEW]";
- le email (conferma newsletter, welcome) partono solo verso `CRM_TEST_RECIPIENTS`; la notifica interna va a info@rainmakers.it;
- nessun backfill: il job elabora solo righe con un passo ancora dovuto.

## 7. Automazioni

| Automazione | Servizio | Trigger | Frequenza |
|---|---|---|---|
| Sync Airtable + Brevo + welcome | Vercel (funzione della richiesta, `after`) | invio di un form / conferma / disiscrizione | immediata |
| Riconciliazione / retry | Vercel Cron → `/api/cron/crm-sync` | pianificato | 1 volta al giorno (piano Hobby), **solo Production**; in Preview si chiama a mano con il `CRON_SECRET` della Preview |
| Retry in Preview (proposta, da approvare) | Supabase `pg_cron` + `pg_net` → `GET /api/cron/crm-sync` (Bearer nel Vault Supabase) | pianificato | es. ogni 15 min; richiede di abilitare due estensioni sul database condiviso: non fatto senza autorizzazione. Alternativa senza nuove risorse: nessuna (le Actions pianificate di GitHub girano solo sul branch `main`) |
| NEWS + newsletter mensile | Claude Code / terminale (`npm run news:issue`) | manuale, supervisionato | §12 |
| Disiscrizioni Brevo → Supabase | webhook Brevo → `/api/webhooks/brevo` (header `Authorization: Bearer`) | evento "unsubscribed" | da creare in Brevo quando esisterà l'URL definitivo |
| Approvazione manuale → master, pulizia staging 24 h | sito: `/api/cron/crm-master` (`lib/pipeline/master.ts`, §15) | APPROVAZIONE MANUALE + MASTER ACTION | ogni ora (pg_cron in Preview), 1/giorno Vercel in Production; trasferimento spento e pulizia in dry-run finché non approvati |
| Scheduler Preview | Supabase `pg_cron` + `pg_net` (`supabase/realign/2026-12-02_preview_scheduler.sql`) | pianificato | crm-sync ogni 15 min, crm-master ogni ora; richiede estensioni + segreto nel Vault + alias Preview stabile |

## 8. Passaggi manuali residui

1. Applicare `supabase/realign/2026-12-01_crm_tracking_columns.sql` (SQL editor di Supabase, progetto `wxdocfsqonmhkmhokfhf`): senza queste colonne i form rispondono errore.
2. Autenticare il dominio `rainmakers.it` in Brevo (3 record DNS), altrimenti le email rischiano spam/quarantena (DMARC `p=quarantine`).
3. Rigenerare `AIRTABLE_SYNC_PAT` (esposto) e aggiornarlo in `.env.local` e Vercel.
4. Verificare in Airtable le automazioni APPROVAZIONE MANUALE e DELETE AFTER.
5. Production: variabili `CRM_*` e `AIRTABLE_SYNC_PAT`, webhook Brevo, merge su `main` — solo con approvazione.

## 9. Passaggio al dominio ufficiale (solo configurazione, nessuna riscrittura)

I link nelle email (conferma, disiscrizione) usano `NEXT_PUBLIC_SITE_URL`, o l'URL della richiesta se assente; ID di tabelle, liste e template sono nel codice e non dipendono dal dominio.
1. Brevo: autenticare `rainmakers.it` (record DKIM/DMARC/codice Brevo nel DNS) e verificare il mittente.
2. Vercel Production: `NEXT_PUBLIC_SITE_URL=https://www.rainmakers.it`, `AIRTABLE_SYNC_PAT` (rigenerato), `CRM_SYNC_AIRTABLE_ENABLED=1`, `CRM_SYNC_BREVO_ENABLED=1`, `CRM_WELCOME_ENABLED=1`, `BREVO_WEBHOOK_SECRET`; **non** impostare `CRM_TEST_RECIPIENTS` né `CRM_EMAIL_DRY_RUN`.
3. Brevo → webhook "unsubscribed" verso `https://www.rainmakers.it/api/webhooks/brevo` con autenticazione Bearer (mai il segreto nell'URL).
4. Merge `preview/rainmakers` → `main` (il cron giornaliero `/api/cron/crm-sync` è già in `vercel.json`).

## 10. Notifiche interne via SMTP Brevo (5 trigger, 2026-12-01)

Flusso parallelo e indipendente dal CRM: **form → route API (runtime Node.js) → SMTP Brevo → info@rainmakers.it**. Nessun passaggio da Supabase, Airtable, liste o automazioni Brevo.

| # | Trigger | Oggetto | Quando |
|---|---|---|---|
| 1 | Innova la tua azienda (anche "Investi con noi", stessa tabella CRM; la riga Form li distingue) | `[RAINMAKERS] Nuova richiesta – Innova la tua azienda` | richiesta valida su `/api/join` |
| 2 | Accelera la tua startup | `[RAINMAKERS] Nuova richiesta – Accelera la tua startup` | idem |
| 3 | Unisciti al Giveback | `[RAINMAKERS] Nuova richiesta – Unisciti al Giveback` | idem |
| 4 | Lavora con noi | `[RAINMAKERS] Nuova candidatura – Lavora con noi` | idem |
| 5 | Gocce di Innovazione | `[RAINMAKERS] Nuova richiesta di iscrizione – Gocce di Innovazione` | nuova richiesta su `/api/newsletter` (double opt-in ancora da confermare: non viene chiamata "iscrizione") |

- Codice: `lib/notify/smtp.ts` (unico servizio SMTP: Nodemailer, porta 587, STARTTLS obbligatorio, timeout 5/5/10 s), `lib/notify/internal.ts` (trigger, template HTML + testo, sempre in italiano), diagnostica `GET /api/notify/health` (Bearer `CRON_SECRET`: connessione, STARTTLS e autenticazione, senza inviare nulla). Test: `npm run test:notify`.
- Mittente "Rainmakers Website" `BREVO_SMTP_FROM`, destinatario `INTERNAL_NOTIFICATION_EMAIL`: solo dall'ambiente, mai dal browser. Reply-To = email validata del richiedente.
- Contenuto: data e ora (Europe/Rome), form, nome, email, organizzazione, i campi effettivamente raccolti dal form, messaggio, lingua del sito, ambiente, esito del salvataggio CRM. Mai allegati, CV, pitch deck o link a essi. Valori sempre "escaped".
- Fuori da Production l'oggetto inizia con `[TEST PREVIEW]`. `INTERNAL_NOTIFICATION_DRY_RUN=1`: messaggio costruito e registrato nei log, non consegnato all'SMTP.
- L'invio è atteso dalla route (non in background) e un errore SMTP non cambia mai la risposta al visitatore; l'esito va nei log tecnici con tag `rm-internal-<trigger>` (header `X-Mailin-Tag`, visibile nei log transazionali Brevo), senza credenziali né indirizzi.
- Sostituisce la precedente notifica interna dei 4 form (API HTTP Brevo con PDF allegato), per non inviare due email per richiesta. La notifica "iscrizione confermata" della newsletter (`lib/brevo/notify.ts`, al momento della conferma) resta com'è.

**Limitazioni (nessuna persistenza, per scelta: il trigger non dipende dal database)**
- Deduplica: `idempotencyKey` del form + controllo duplicati del CRM quando il salvataggio riesce + memoria del processo per 15 minuti (newsletter: per indirizzo). Due istanze serverless diverse possono, in casi rari, inviare due volte la stessa notifica.
- Nessun recupero automatico: una notifica non accettata dall'SMTP resta solo nei log (la richiesta è comunque nel CRM, se salvata). Un nuovo invio della stessa richiesta può notificare di nuovo.
- Accettazione SMTP ≠ consegna in casella: la consegna si verifica nei log transazionali Brevo (tag `rm-internal-*`).

## 11. Numeriche (Airtable master → "Cosa fa Rainmakers")

Sola lettura della tabella master `tblrIdWOLLeGADUuP`, vista `viwWiCyBD2YCQ2VPk` "IRF PUBLIC" dal 2026-12-21, la stessa che pubblica Italian Rainforest (prima `viw9zAfFf5a1L1UzB`, che contava anche 28 eventi/premi esclusi da IRF; `npm run kpi:audit` resta su quella vista completa per segnalare i valori nuovi del master) (mai le tabelle staging, mai scritture), con token distinto `AIRTABLE_MASTER_PAT(_RAINMAKERS)`. Paginazione completa, aggregati calcolati sul server, al browser solo i conteggi; cache condivisa ogni `KPI_REFRESH_HOURS` (6 h, ~16 richieste per aggiornamento) e ISR; in caso di errore restano gli ultimi valori validi (mai zeri). Aggiornamento manuale `POST /api/kpi/refresh` (Bearer `CRON_SECRET`). Dettagli: PRD §27. Verificato in Preview il 2026-12-01: 783 organizzazioni, 527 in Italia, fonte "airtable".

## 12. Workflow editoriale Gocce di Innovazione → NEWS + Brevo

Manuale e supervisionato (mai un invio mensile automatico), avviato da VS Code / Claude Code. Il Google Doc dell'uscita è letto in sola lettura con il lettore globale (`~/.rainmakers-google`, account tecnico di lettura; `list --name "SITO RAINMAKERS"` trova la cartella e i suoi documenti).

1. `npm run news:issue -- prepare --id gdi-2026-12 --doc <URL del Doc>`: crea o aggiorna la bozza in `content/news/articles.json` (titolo, sommario, corpo; tab "IT" e, se c'è, "EN"). Si ferma se il Doc ha suggerimenti non risolti.
2. Revisione della bozza, poi `… campaign --id gdi-2026-12`: crea o aggiorna la **bozza** della campagna Brevo sulla lista 6 (solo la 6: qualsiasi altro `BREVO_GDI_LIST_ID` è rifiutato), con link all'articolo e disiscrizione. Niente invio.
3. Solo con approvazione: `… test-send --id gdi-2026-12 --to <indirizzi autorizzati> --i-approve-test-send`: email di prova della campagna (è un invio reale).
4. `… publish --id gdi-2026-12`, poi commit + deploy: l'articolo compare in /news e in `/[locale]/news/<slug>` (le card esistenti non cambiano).
5. Solo con approvazione esplicita: `… send --id gdi-2026-12 --i-approve-sending-to-the-list`. Prima dell'invio la campagna viene riletta su Brevo: se punta a liste diverse dalla 6 o a segmenti, l'invio è rifiutato. Lo stato è salvato: una campagna già inviata non viene mai rinviata.

**Chiavi Brevo separate (2026-12-08):**

| Chiave Brevo | Variabile | Dove | Permessi | Usata da |
|---|---|---|---|---|
| Rainmakers Website Integration | `BREVO_API_KEY` | Vercel (Preview/Production) e `.env.local` | Transactional email All, Contacts All, Account Read, Webhooks Read/write | il sito: conferme DOI (template 18), welcome 5–9, liste 6/9–12, notifiche HTTP |
| RAINMAKERS - GOCCE DI INNOVAZIONE | `BREVO_GDI_API_KEY` | **solo `.env.local`** (mai su Vercel) | Email campaigns All, Contacts Read, Account Read | solo `npm run news:issue` (campagne) |
| RAINMAKERS WEBSITE SMTP | `BREVO_SMTP_USER` / `BREVO_SMTP_PASSWORD` | Vercel e `.env.local` | SMTP relay | notifiche interne (§10): `smtp-relay.brevo.com:587`, STARTTLS obbligatorio, da `BREVO_SMTP_FROM=info@rainmakers.it` |

Lo script rifiuta di partire senza `BREVO_GDI_API_KEY` o se coincide con `BREVO_API_KEY`; il sito non legge mai la chiave
editoriale. Il codice del sito non usa l'API webhook di Brevo (riceve solo il webhook su `/api/webhooks/brevo`): il
permesso Webhooks della chiave del sito si può ridurre a None (facoltativo, minimo privilegio).

L'id editoriale (`gdi-AAAA-MM`) è unico: ripetere un passo aggiorna, non duplica. Mittente della campagna (solo un indirizzo @rainmakers.it): `BREVO_NEWSLETTER_SENDER_EMAIL` (default `BREVO_FROM_EMAIL` = info@rainmakers.it) e `BREVO_NEWSLETTER_SENDER_NAME` (default "Il team di Rainmakers"); link al sito: `NEWS_PUBLIC_SITE_URL` o `NEXT_PUBLIC_SITE_URL`. Test: `npm run test:editorial`.

## 13. Procedure

**Test.** `npm run typecheck && npm run lint && npm test && npm run build` (validation, API, pipeline 19, notifiche 12, editoriale 3, KPI, annotazioni, contenuti). Preview, dopo le colonne Supabase: un invio sintetico per form con un indirizzo di `CRM_TEST_RECIPIENTS`, poi `GET /api/cron/crm-sync` e `GET /api/notify/health` con il `CRON_SECRET` della Preview. Pulizia: solo per id esatti (righe `is_test`, record Airtable "[TEST PREVIEW]" per record id, rimozione degli indirizzi di test dalle liste).

**Deploy Preview.** Da un worktree pulito (mai `.env.local` caricato): `git worktree add --detach <tmp> preview/rainmakers` → copia di `.vercel/project.json` → `vercel deploy --yes` → `git worktree remove`. Mai `--prod`, mai merge su `main` senza approvazione.

## 14. Rollback

- Spegnere i passi: `CRM_SYNC_AIRTABLE_ENABLED=0`, `CRM_SYNC_BREVO_ENABLED=0`, `CRM_WELCOME_ENABLED=0` (Vercel) e ridistribuire.
- Colonne: `supabase/realign/2026-12-01_crm_tracking_columns_down.sql` (distruttivo per i soli stati di sync; esportare prima).
- Record di test: righe `is_test = true` (Supabase), record con FORM "[TEST PREVIEW]" (Airtable), contatti degli indirizzi di test nelle liste 9–12 e 6 (Brevo).
- Flusso C: `CRM_MASTER_TRANSFER_ENABLED=0`, `CRM_STAGING_CLEANUP=off`; colonne: `2026-12-02_crm_master_transfer_down.sql`.

## 15. Flusso C — approvazione → master RAINMAKERS OS → pulizia staging (2026-12-02)

Le automazioni native Airtable non sono leggibili via API e nessun trasferimento era verificabile: il flusso è ora nel sito
(`lib/pipeline/master.ts`, `GET /api/cron/crm-master`, Bearer `CRON_SECRET`), unico codice autorizzato a scrivere nel
master. **Se nella base esistono automazioni Airtable che scrivono nel master, deve restare un solo meccanismo**
(disattivarle, oppure lasciare spento `CRM_MASTER_TRANSFER_ENABLED`).

Base unica `appvqTL4nbC6uzOQ6` "RAINMAKERS_OS_PUSH DA SUPABASE" (il nome "Rainmakers_OS_STAGING_nuovi_contatti da
Supabase" era una denominazione precedente della stessa base): contiene master, staging e tabelle Italian Rainforest
(IRF …). I PAT Airtable valgono per l'intera base: la separazione è data dalle allowlist del codice.

| Passo | Regola |
|---|---|
| Ambito | solo INNOVATE YOUR COMPANY, ACCELERATE YOUR STARTUP, JOIN THE GIVEBACK. WORK WITH US e newsletter mai lette né trasferite |
| Trigger | `APPROVAZIONE MANUALE` spuntata e `MASTER RECORD ID` vuoto |
| Autorizzazione | `MASTER ACTION` = CREATE o UPDATE; altrimenti `MASTER SYNC STATUS` = NOT READY (nessuna scrittura nel master) |
| Dati | i 16 campi master compilati dal revisore nel record staging; COMPANY NAME / WEBSITE ricadono su ORGANIZZAZIONE / SITO WEB DICHIARATO; MAIN TYPE validato sulle opzioni del master; mai campi tecnici, note interne, consensi, CV, pitch |
| Duplicati | stesso dominio del sito o stesso nome normalizzato (senza srl/spa/…). CREATE con corrispondenze → ERROR "possibile duplicato" (usare UPDATE); UPDATE richiede una sola corrispondenza e scrive solo i campi non vuoti |
| Esito | verifica GET del record master, poi MASTER RECORD ID, MASTER SYNC STATUS = SYNCED, TRANSFERRED AT (ISO), REVIEW STATUS = APPROVED; registro sulla riga Supabase (`master_record_id`, `master_transferred_at`) |
| Pulizia | solo record approvati, SYNCED, senza errore, TRANSFERRED AT ≥ 24 h, record master esistente, riga Supabase esistente con lo stesso `master_record_id`. Prima `staging_deleted_at` su Supabase, poi DELETE in Airtable; la sync non ricrea più quel record. Default **dry-run** (`CRM_STAGING_CLEANUP=delete` solo dopo approvazione) |
| Preview | master reale rifiutato salvo `CRM_MASTER_REAL_TARGET_APPROVED=1`; `CRM_MASTER_TARGET_TABLE_ID` = tabella isolata per i test; record "[TEST PREVIEW]" mai nel master reale |

La formula DELETE AFTER di JOIN THE GIVEBACK è coerente con la regola; la pulizia non dipende dalla formula (calcolo nel
codice). SQL: `supabase/realign/2026-12-02_crm_master_transfer.sql`. Test: `npm run test:master` (9).
Dry-run reale 2026-12-02 (sola lettura): filtri validi sulle 3 tabelle, 0 record da pulire; 1 record approvato in JOIN THE
GIVEBACK (`recwfJ2vx61RqACP7`, creato a mano il 26/11, senza MASTER ACTION né COMPANY NAME → diventerebbe NOT READY).

### Schema staging: correzioni manuali (l'API Airtable non può cambiare il tipo di un campo)

| Tabella | Campo | Tipo attuale | Tipo richiesto | Motivo |
|---|---|---|---|---|
| 3 player + WORK WITH US | DATA RICHIESTA / DATE | single select (Todo/In progress/…) | data e ora | residuo del modello; oggi il sito non lo scrive |
| INNOVATE YOUR COMPANY | REVIEW STATUS | checkbox | single select PENDING / IN REVIEW / APPROVED / REJECTED | stati di revisione |
| INNOVATE YOUR COMPANY | SOURCE | single select "INNOVA LA TUA STARTUP" | aggiungere "INNOVA LA TUA AZIENDA" | etichetta errata |
| INNOVATE YOUR COMPANY | WEBSITE, DATA PRIVACY, DELETE AFTER | assenti | testo / testo / formula | campo master e regola 24 h |
| ACCELERATE YOUR STARTUP | DATA PRIVACY | checkbox | testo o data | contiene una data |
| ACCELERATE YOUR STARTUP | LOGO | data e ora | testo (URL) | campo master testuale |
| ACCELERATE YOUR STARTUP | DELETE AFTER | assente | formula (come JOIN THE GIVEBACK) | regola 24 h |
| 3 player | MASTER ACTION, MASTER SYNC STATUS | testo | single select (NONE/CREATE/UPDATE; NOT READY/PENDING/SYNCED/ERROR) | facoltativo: il codice accetta il testo |
| WORK WITH US | REVISION DATE | checkbox | data | tipo errato |
| NEWSLETTER RM UNSUBSCRIBED USERS | — | collegata il 22/12/2026 (§17): campi aggiunti via API | — | — |

## 17. Uscite: disiscritti Gocce e RM - USERS OUT (2026-12-22, decisione di Charlotte)

| Tabella staging | Id | Chi scrive | Quando |
|---|---|---|---|
| NEWSLETTER RM UNSUBSCRIBED USERS | `tblUKilcUieNgTvtd` | `moveUnsubscribed` (`lib/pipeline/airtable.ts`), dal passo Airtable del processo / cron `crm-sync` | un iscritto confermato si disiscrive (link o webhook Brevo) |
| RM - USERS OUT | `tblauVDOKjisCAmKb` | `runUsersOut` (`lib/pipeline/master.ts`), cron `crm-master` | il revisore scrive MASTER ACTION = REJECT o DELETE (+ REVIEWER) in una delle 4 tabelle richieste |

**Disiscritti ("sposta").** 1. upsert in UNSUBSCRIBED su `UNSUB KEY` = id Supabase + data di disiscrizione (un nuovo
tentativo non duplica; una nuova iscrizione e una nuova disiscrizione aggiungono un altro record di storico); 2. rilettura
del record; 3. solo dopo, cancellazione del record (o dei record) con lo stesso SUPABASE ID da NEWSLETTER RM SUBSCRIBED
USERS. In Supabase: `airtable_sync_status = SYNCED`, `airtable_record_id = null` (una nuova iscrizione crea un nuovo
record in SUBSCRIBED). Errore → `ERROR` + backoff, la cron completa lo spostamento. Campi: gli stessi della tabella gemella
di Italian Rainforest (letta, mai modificata) + `UNSUB KEY`. `UNSUBSCRIBE CHANNEL` = "LINK DISISCRIZIONE O BREVO": il
canale non è salvato in Supabase. Interruttore `CRM_NEWSLETTER_UNSUB_MOVE_ENABLED` (spento di default; acceso in Preview).
Spento → comportamento precedente (record in SUBSCRIBED aggiornato con STATUS 2 = UNSUBSCRIBED).

**RM - USERS OUT.** Il revisore scrive `MASTER ACTION` = `REJECT` (rifiutata) o `DELETE` (cancellazione dati su
richiesta) e il proprio nome in `REVIEWER` (senza REVIEWER → `NOT READY`). WORK WITH US ha ricevuto i campi MASTER
ACTION / MASTER SYNC STATUS / MASTER SYNC ERROR (non va mai nel master: solo REJECT / DELETE). Il trasferimento al master
ignora REJECT / DELETE (`skip:exit_action`).
- REJECT → record OUT con MOTIVO `RIFIUTATA`, SOURCE TABLE, SUPABASE TABLE/ID, STAGING RECORD ID, DATA RICHIESTA
  (`created_at`), DATA USCITA, ORGANIZZAZIONE, EMAIL, REVIEWER, NOTE REVISORE (NOTE INTERNE / INTERNAL NOTES) → riletto →
  riga Supabase tenuta (registro) e marcata `staging_deleted_at` (tabelle player) → record staging cancellato.
- DELETE → record OUT con MOTIVO `CANCELLAZIONE` **senza dati personali** (id, date, revisore) → riletto → contatto tolto
  dalla sola lista Brevo del form (9–12; il contatto non viene mai cancellato: account condiviso con Italian Rainforest)
  → documento privato cancellato (`join-documents`) → riga Supabase cancellata (solo del proprio ambiente) → record
  staging cancellato. Un'iscrizione a Gocce con lo stesso indirizzo **non** viene toccata (consenso separato).
- Idempotente: il record OUT è cercato per `OUT KEY` (`tabella:id`) prima di crearlo; ogni passo è ripetibile; un errore
  scrive `MASTER SYNC STATUS = ERROR` + motivo nel record staging, che resta finché tutto è fatto.
- Ambienti: in Preview solo i record `[TEST PREVIEW]` (righe `is_test`), in Production mai.
- Interruttore `CRM_USERS_OUT_ENABLED` (spento di default; acceso in Preview). Conservazione dei registri: punto aperto per
  il legale (`docs/legal/PROPOSTE_PRECOMPILATE_REFERENTE_LEGALE.md`, Parte 2).
- Campi aggiunti via API il 22/12/2026: MOTIVO, OUT KEY, SOURCE TABLE, SUPABASE TABLE, SUPABASE ID, STAGING RECORD ID,
  DATA RICHIESTA, DATA USCITA, ORGANIZZAZIONE, EMAIL, REVIEWER, NOTE REVISORE. I campi del modello (Name, Notes,
  Assignee, Status, Attachments…) e i 3 record di esempio di ciascuna tabella sono stati lasciati.

## 16. Google Docs → copy del sito (live copy sync, 2026-12-08)

Integrazione separata dal CRM (non tocca Supabase, Airtable, Brevo, SMTP, KPI né il workflow Gocce): documento master
`1lVs1gMbhq808PD1hpMwzI2GFAgmD3rCK` → GitHub Actions ogni 15 min (`.github/workflows/copy-sync.yml`, interruttore
`COPY_SYNC_ENABLED`, oggi spento) → PR dedicata con i soli testi in allowlist → approvazione manuale. Documentazione:
`docs/google-docs-copy-sync.md`; gestione: skill `/rm-copy-sync`.
