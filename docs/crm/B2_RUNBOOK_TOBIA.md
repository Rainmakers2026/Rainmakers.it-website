# B2 — Runbook per Tobia: riallineamento Supabase del sito Rainmakers.it

Documento autosufficiente (non serve conoscere il repository). Preparato il 2026-12-17. **Esegue solo Tobia**; Claude ha
preparato e verificato tutto in un Postgres isolato, senza eseguire nulla sul database reale.

| | |
|---|---|
| Progetto Supabase | **Rainmakers**, ref **`wxdocfsqonmhkmhokfhf`** |
| Da NON toccare | Italian Rainforest (`qwdajoztlpisrzieziup`) e qualsiasi altro progetto |
| File da eseguire | **`supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql`** (un solo file, una sola transazione) |
| Rollback | `supabase/realign/2026-12-02_crm_master_transfer_down.sql` poi `supabase/realign/2026-12-01_crm_tracking_columns_down.sql` |
| Tempo | ≈ 35–50 min in totale (l'esecuzione SQL dura pochi secondi) |

Repository: `Rainmakers2026/Rainmakers.it-website`, branch `preview/rainmakers`. Se non hai accesso al repository,
chiedi a Charlotte i tre file `.sql` citati sopra (sono testo semplice, nessun segreto).

---

## 1. Obiettivo

Il codice del sito (Preview e, quando verrà attivato, Production) scrive nelle cinque tabelle dei form alcune colonne di
stato che il database **non ha ancora**. Risultato oggi: ogni invio valido di un form fallisce (errore 500), nulla viene
salvato. In Production i form sono per questo spenti (al loro posto un link email a info@rainmakers.it).

Le colonne servono all'"outbox" del CRM: ogni riga tiene lo stato della sincronizzazione verso Airtable (staging) e
Brevo, lo stato dell'email di benvenuto, la chiave anti-doppio-invio e il flag `is_test` che separa le righe della
Preview da quelle di Production (stesso progetto Supabase per entrambi).

Stato al 2026-12-17 (verifica in sola lettura via REST): **le cinque tabelle sono vuote (0 righe)**, nessuna colonna B2
presente, RLS attivo, nessuna policy. Nessuno può scrivere oggi in queste tabelle (form spenti in Production, invii della
Preview rifiutati per le colonne mancanti), quindi non ci sono scritture concorrenti.

### Cosa cambia (solo aggiunte)

| Tabella | Colonne aggiunte | Indici unici | Vincoli CHECK |
|---|---|---|---|
| `corporate_innovation_requests` | 15 di tracking + 3 "master" | `corporate_innovation_requests_idempotency_key` (parziale) | `…_brevo_sync_status_check`, `…_welcome_status_check` |
| `startup_acceleration_requests` | 15 + 3 | `startup_acceleration_requests_idempotency_key` | idem |
| `giveback_requests` | 15 + 3 | `giveback_requests_idempotency_key` | idem |
| `job_applications` | 15 | `job_applications_idempotency_key` | idem |
| `newsletter_subscribers` | 16 | `newsletter_subscribers_email_lower_key` (unico su `lower(email)`), `newsletter_subscribers_airtable_record_id_key` (parziale) | `…_airtable_sync_status_check`, `…_welcome_status_check` |

- 15 colonne di tracking (4 tabelle richieste): `idempotency_key uuid`, `brevo_contact_id bigint`,
  `brevo_sync_status text not null default 'PENDING'`, `brevo_sync_attempts int not null default 0`, `brevo_sync_error`,
  `brevo_synced_at`, `welcome_status text not null default 'PENDING'`, `welcome_template_id`, `welcome_message_id`,
  `welcome_claimed_at`, `welcome_sent_at`, `welcome_attempts int not null default 0`, `welcome_error`, `next_retry_at`,
  `is_test boolean not null default false`.
- 16 colonne su `newsletter_subscribers`: `airtable_record_id`, `airtable_sync_status` (default `'PENDING'`),
  `airtable_sync_attempts`, `airtable_sync_error`, `airtable_synced_at`, `confirmation_sent_at`, `confirmation_attempts`,
  le 7 `welcome_*`, `next_retry_at`, `is_test`.
- 3 colonne "master" (solo le 3 tabelle player): `master_record_id text`, `master_transferred_at`, `staging_deleted_at`.
- Totale: **85 colonne**, **6 indici unici**, **10 CHECK**. Le righe esistenti (oggi nessuna) ricevono i default
  (`PENDING`, `0`, `false`).

### Cosa NON fa

Nessun `drop`, `rename`, `update`, `delete`, `truncate`; nessuna modifica a RLS, policy, grant, ruoli, trigger,
estensioni, storage o funzioni (i blocchi `do $$ … $$` sono anonimi, non creano funzioni persistenti); nessuna tabella
nuova (`reviews`, `site_annotations` restano fuori, decisione separata); **non** esegue
`2026-12-02_preview_scheduler.sql` (pg_cron/pg_net) né `2026-11-26_01_archive_unmanaged_tables.sql`; non viene registrato
in `supabase_migrations.schema_migrations`; non tocca Italian Rainforest.

### Come è fatto il file

`B2_EXECUTE_ALL_IN_ONE.sql` è generato da `scripts/supabase/build-b2-bundle.mjs` a partire dai due file revisionati
`2026-12-01_crm_tracking_columns.sql` e `2026-12-02_crm_master_transfer.sql` (verificato il 2026-12-17: rigenerato, è
identico byte per byte). Struttura, **tutta in una transazione**:

1. `begin; set local lock_timeout = '5s'; set local statement_timeout = '60s';`
2. PRECHECK: le 5 tabelle esistono; nessuna email duplicata (case-insensitive) in `newsletter_subscribers`.
3. contenuto di `2026-12-01_crm_tracking_columns.sql`, poi di `2026-12-02_crm_master_transfer.sql` (tutto
   `if not exists`: rieseguibile).
4. POSTCHECK: 15/15/15/15 colonne, 3/3/3 master, 16 newsletter, indice email presente.
5. `commit;`

Se un controllo fallisce viene sollevata un'eccezione e Postgres annulla **tutto** (il DDL è transazionale).

Test isolato (PGlite = Postgres 16.4 in memoria, schema ricostruito da `supabase/realign/schema-snapshot-2026-12-17.json`,
con righe di esempio): `scripts/supabase/b2-bundle-isolated-test.mjs` → **PASS 2026-12-17**, 23 controlli: pre-check,
esecuzione, post-check, seconda esecuzione, **rollback** (i due `_down.sql` in una transazione, righe conservate, schema
tornato ai valori del pre-check), rollback rieseguito, nuova esecuzione dopo il rollback, blocco sulle email duplicate.
Le query dei §4, §6 e §8 sono copiate da quello script.

---

## 2. Prima di iniziare

- Accesso al dashboard Supabase con ruolo Owner/Admin sul progetto `wxdocfsqonmhkmhokfhf`.
- Per il backup con `pg_dump`: PostgreSQL client tools di versione **uguale o superiore** a quella del server (vedi la
  query P0) e la password del database (se non la conosci **non resettarla** senza avvisare il team).
- Una finestra tranquilla (nessun deploy in corso). L'esecuzione prende lock brevissimi su tabelle vuote.
- Nel SQL Editor il ruolo in basso a destra deve essere **`postgres`** (default).

---

## 3. Backup (≈ 15–25 min)

**A. Stato dei backup Supabase (dashboard)**
1. Dashboard → progetto *Rainmakers* (verifica che l'URL contenga `wxdocfsqonmhkmhokfhf`).
2. **Database → Backups**: scheda *Scheduled backups* → annota data/ora dell'ultimo backup giornaliero; scheda
   *Point in time* → annota se PITR è attivo e la finestra di ripristino. Se non c'è alcun backup (piano Free), il punto B
   è **obbligatorio**.

**B. Dump delle tabelle interessate (consigliato sempre)**

Stringa di connessione: dashboard → pulsante **Connect** → *Session pooler* (porta **5432**, funziona in IPv4; il
*transaction pooler* 6543 non va bene per `pg_dump`). Non mettere la password nella stringa: `pg_dump` la chiede.

```powershell
$DB = "postgresql://postgres.wxdocfsqonmhkmhokfhf@aws-0-<regione>.pooler.supabase.com:5432/postgres"   # copiata da Connect, senza password
$B  = "$HOME\rainmakers-backups\b2-$(Get-Date -Format yyyy-MM-dd)"; New-Item -ItemType Directory -Force $B
# 1) schema completo di public (riferimento per il rollback)
pg_dump $DB --schema-only --schema=public --no-owner --no-privileges -f "$B\schema_public.sql"
# 2) le 5 tabelle, struttura + dati, formato custom
pg_dump $DB -Fc --no-owner -t public.corporate_innovation_requests -t public.startup_acceleration_requests `
  -t public.giveback_requests -t public.job_applications -t public.newsletter_subscribers -f "$B\b2_5_tables.dump"
# 3) verifica leggibilità del dump (nessun ripristino sul database reale)
pg_restore --list "$B\b2_5_tables.dump" | Select-String "TABLE DATA"     # attese 5 righe, una per tabella
Get-FileHash "$B\*" -Algorithm SHA256 | Out-File "$B\SHA256SUMS.txt"
```

(bash/macOS: stessi comandi, `B=~/rainmakers-backups/b2-$(date +%F)`, `\` al posto di `` ` ``, `grep "TABLE DATA"`.)

- `schema_public.sql` deve contenere `CREATE TABLE public.newsletter_subscribers` e le 4 tabelle richieste.
- Alternativa senza client Postgres: **Table Editor** → ogni tabella → **Export → Export table as CSV** (con 0 righe
  contiene solo l'intestazione). Alternativa CLI: `npx supabase link --project-ref wxdocfsqonmhkmhokfhf` poi
  `npx supabase db dump --linked -f schema.sql` (le versioni recenti della CLI possono richiedere Docker).
- Test di ripristino (facoltativo, solo su un database usa-e-getta, **mai** sul progetto reale):
  `pg_restore -d "<url del db di prova>" --no-owner "$B\b2_5_tables.dump"`.
- I backup restano fuori dal repository e fuori da cartelle sincronizzate (OneDrive): mai in commit.

---

## 4. Pre-check (sola lettura, ≈ 5 min)

SQL Editor → **New query** → incolla **una query per volta** → **Run** → copia il risultato (servirà nella conferma §9).

**P0 — progetto e versione**
```sql
select current_database(), current_user, now(), version();
```
Atteso: `postgres`, `postgres`, versione PostgreSQL 15.x o 17.x (usa un `pg_dump` di pari o maggiore versione).

**P1 — tabelle, RLS, numero di colonne**
```sql
select c.relname as table_name, c.relrowsecurity as rls,
  (select count(*) from information_schema.columns i where i.table_schema = 'public' and i.table_name = c.relname) as columns
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and c.relname in ('corporate_innovation_requests','giveback_requests','job_applications','newsletter_subscribers','startup_acceleration_requests')
order by 1;
```
Atteso: **5 righe**, `rls = true`, colonne **22 / 24 / 21 / 22 / 24** (nell'ordine: corporate, giveback, job,
newsletter, startup; valori dello snapshot del 2026-12-17). Meno di 5 righe → **STOP** (progetto sbagliato).

**P2 — righe per tabella**
```sql
select 'corporate_innovation_requests' as table_name, count(*) as rows from public.corporate_innovation_requests
union all select 'giveback_requests', count(*) from public.giveback_requests
union all select 'job_applications', count(*) from public.job_applications
union all select 'newsletter_subscribers', count(*) from public.newsletter_subscribers
union all select 'startup_acceleration_requests', count(*) from public.startup_acceleration_requests
order by 1;
```
Atteso: **0** ovunque. Se > 0: esistono dati reali → il backup B del §3 diventa obbligatorio; avvisa il team prima di
procedere (la migrazione resta compatibile con righe presenti: riceveranno i default).

**P3 — email duplicate (il blocco PRECHECK del file)**
```sql
select lower(email) as email_lower, count(*) as copies
from public.newsletter_subscribers group by 1 having count(*) > 1;
```
Atteso: **0 righe**.

**P4 — colonne B2 già presenti?**
```sql
select table_name,
  count(*) filter (where (table_name <> 'newsletter_subscribers' and column_name in ('idempotency_key','brevo_contact_id',
      'brevo_sync_status','brevo_sync_attempts','brevo_sync_error','brevo_synced_at','welcome_status','welcome_template_id',
      'welcome_message_id','welcome_claimed_at','welcome_sent_at','welcome_attempts','welcome_error','next_retry_at','is_test'))
    or (table_name = 'newsletter_subscribers' and column_name in ('airtable_record_id','airtable_sync_status',
      'airtable_sync_attempts','airtable_sync_error','airtable_synced_at','confirmation_sent_at','confirmation_attempts',
      'welcome_status','welcome_template_id','welcome_message_id','welcome_claimed_at','welcome_sent_at','welcome_attempts',
      'welcome_error','next_retry_at','is_test'))) as b2_tracking_columns,
  count(*) filter (where column_name in ('master_record_id','master_transferred_at','staging_deleted_at')) as b2_master_columns,
  count(*) as total_columns
from information_schema.columns
where table_schema = 'public'
  and table_name in ('corporate_innovation_requests','giveback_requests','job_applications','newsletter_subscribers','startup_acceleration_requests')
group by table_name order by table_name;
```
Atteso prima di B2: `b2_tracking_columns = 0`, `b2_master_columns = 0` su tutte e 5 (totali come P1).
Valori diversi da 0 = B2 già applicato in parte: non è un problema (il file è rieseguibile), ma segnalalo nella conferma.

**P5 — nomi di indici e CHECK che B2 creerà (non devono esistere)**
```sql
select tablename, indexname from pg_indexes
where schemaname = 'public' and indexname in ('corporate_innovation_requests_idempotency_key',
  'startup_acceleration_requests_idempotency_key','giveback_requests_idempotency_key','job_applications_idempotency_key',
  'newsletter_subscribers_email_lower_key','newsletter_subscribers_airtable_record_id_key')
order by 1, 2;
```
```sql
select conrelid::regclass::text as table_name, conname from pg_constraint
where connamespace = 'public'::regnamespace and conname in (
  'corporate_innovation_requests_brevo_sync_status_check','corporate_innovation_requests_welcome_status_check',
  'startup_acceleration_requests_brevo_sync_status_check','startup_acceleration_requests_welcome_status_check',
  'giveback_requests_brevo_sync_status_check','giveback_requests_welcome_status_check',
  'job_applications_brevo_sync_status_check','job_applications_welcome_status_check',
  'newsletter_subscribers_airtable_sync_status_check','newsletter_subscribers_welcome_status_check')
order by 1, 2;
```
Atteso: **0 righe** ciascuna. Perché conta: `create … if not exists` salterebbe in silenzio un oggetto omonimo
preesistente ma diverso. Se compare qualcosa mentre P4 dice 0 colonne → **STOP** e manda il risultato.

**P6 — policy e attività (informativo)**
```sql
select count(*) as policies from pg_policies where schemaname = 'public';
```
```sql
select pid, state, now() - xact_start as transaction_age, left(query, 80) as query
from pg_stat_activity
where datname = current_database() and pid <> pg_backend_pid() and state <> 'idle'
order by xact_start nulls last;
```
Atteso: numero di policy da annotare (era 0 il 2026-12-08; deve restare uguale dopo); nessuna transazione lunga sulle 5
tabelle. Se ce n'è una "idle in transaction" vecchia di minuti, aspetta o chiedi prima di procedere (altrimenti il
`lock_timeout` di 5 s farà fallire B2, senza danni).

---

## 5. Esecuzione (≈ 2 min)

1. SQL Editor → **New query**.
2. Apri `supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql`, copia **tutto** (da `-- B2 — Rainmakers.it realign` fino a
   `commit;` e al commento finale) e incolla. Non modificare nulla, non eseguire una selezione parziale.
3. **Run** (se il dashboard chiede conferma per un'operazione su più statement, conferma).
4. Esito atteso: nessun errore. Il pannello risultati mostra "Success. No rows returned" oppure la tabella di verifica
   intermedia (3 righe, `registry_columns = 3`): entrambi vanno bene. Le `NOTICE` (`PRECHECK ok`, `POSTCHECK ok: B2
   complete`, "already exists, skipping") possono non essere visibili: fa fede il §6.
5. In caso di errore: vedi §7. Poi esegui da solo `rollback;` (innocuo: se non c'è una transazione aperta risponde con un
   warning) e ripeti P4: deve dare ancora 0/0 (niente applicato).

Non eseguire nessun altro file. Non usare `supabase db push`, `migration repair` o `db reset`.

---

## 6. Post-check (sola lettura, ≈ 5 min)

**Q1** = P4 (stessa query). Atteso:

| table_name | b2_tracking_columns | b2_master_columns | total_columns |
|---|---|---|---|
| corporate_innovation_requests | **15** | **3** | 40 |
| giveback_requests | **15** | **3** | 42 |
| job_applications | **15** | 0 | 36 |
| newsletter_subscribers | **16** | 0 | 38 |
| startup_acceleration_requests | **15** | **3** | 42 |

(`total_columns` = valore di P1 + 18 / 18 / 15 / 16 / 18: se P1 era diverso dallo snapshot, conta la differenza.)

**Q2** = prima query di P5 (indici). Atteso **6 righe**: i 4 `<tabella>_idempotency_key`,
`newsletter_subscribers_airtable_record_id_key`, `newsletter_subscribers_email_lower_key`.

**Q3** = seconda query di P5 (CHECK). Atteso **10 righe** (2 per tabella).

**Q4 — default di `is_test`**
```sql
select table_name, data_type, is_nullable, column_default from information_schema.columns
where table_schema = 'public' and column_name = 'is_test'
  and table_name in ('corporate_innovation_requests','giveback_requests','job_applications','newsletter_subscribers','startup_acceleration_requests')
order by 1;
```
Atteso: **5 righe** `boolean | NO | false`.

**Q5** = P2 (righe): identico al pre-check (0). **Q6** = P1: `rls = true` sulle 5 tabelle. **Q7** = prima query di P6:
stesso numero di policy del pre-check.

Infine: dashboard → **Advisors → Security Advisor** → nessun nuovo errore rispetto a prima.

Dopo la tua conferma, Claude esegue dal repository il controllo in sola lettura via REST `npm run -s supabase:verify`
(atteso PASS) e poi i test end-to-end sulla Preview (con approvazione separata per le email reali).

---

## 7. Messaggi di errore e cosa fare

In tutti i casi sotto la transazione è annullata: **non è cambiato nulla**. Esegui `rollback;`, verifica con P4 (0/0) e
mandaci il messaggio esatto.

| Messaggio | Causa | Cosa fare |
|---|---|---|
| `PRECHECK: table public.<nome> is missing` | progetto sbagliato o tabella rinominata/archiviata | verifica ref `wxdocfsqonmhkmhokfhf` e P1; **STOP**, non creare tabelle |
| `PRECHECK: <n> duplicate newsletter e-mails (case-insensitive): clean them first` | due righe con la stessa email in maiuscole/minuscole diverse (l'indice unico su `lower(email)` fallirebbe) | esegui P3 e mandaci il risultato; **non cancellare** righe: decide il team quale tenere (dati personali reali) |
| `POSTCHECK: <tabella> has <n>/15 tracking columns` · `… <n>/3 master columns` · `newsletter_subscribers has <n>/16 columns` · `POSTCHECK: email index missing` | atteso impossibile (il file aggiunge proprio quelle colonne): oggetti preesistenti o modifiche concorrenti | **STOP**, manda P4 e P5 |
| `canceling statement due to lock timeout` | un'altra sessione tiene un lock su una delle 5 tabelle | P6 (attività); riprova dopo qualche minuto; se persiste, avvisa |
| `canceling statement due to statement timeout` | un'istruzione ha superato 60 s (non atteso su tabelle vuote) | come sopra; con molte righe (P2 > 0) avvisa prima di riprovare |
| `could not create unique index "newsletter_subscribers_email_lower_key"` … `is duplicated` | duplicato comparso dopo il PRECHECK (non atteso: nessuno scrive) | come la riga dei duplicati |
| `permission denied …` / `must be owner of table …` | ruolo diverso da `postgres` nel SQL Editor | seleziona il ruolo `postgres` e riprova |
| `current transaction is aborted, commands ignored until end of transaction block` | la sessione è rimasta nella transazione fallita | esegui `rollback;` da solo, poi riprova |
| `syntax error …` | file incollato solo in parte o modificato | ricopia il file intero |

---

## 8. Rollback (solo su richiesta esplicita del team)

Quando: un problema imprevisto dopo l'applicazione. Effetto: elimina **solo** le colonne, gli indici e i CHECK aggiunti
da B2 (dati delle righe conservati; si perdono i soli stati di sync/welcome/master scritti nel frattempo). Dopo il
rollback il sito torna allo stato attuale (invii dei form in errore); nessuna modifica di codice necessaria.

1. Se nel frattempo ci sono righe (P2 > 0): esporta le colonne di stato (backup B del §3 o Export CSV).
2. SQL Editor → **New query** → scrivi `begin;` → incolla **tutto** `2026-12-02_crm_master_transfer_down.sql` → poi
   **tutto** `2026-12-01_crm_tracking_columns_down.sql` → scrivi `commit;` → **Run**. Ordine obbligatorio: prima il 12-02,
   poi il 12-01. Il dashboard può chiedere conferma per operazioni distruttive (`drop column`): conferma.
3. Verifica: P4 → `0 / 0` e `total_columns` uguali a P1 del pre-check (22/24/21/22/24); P5 → 0 righe entrambe;
   Q4 → 0 righe; P2 → righe invariate.
4. I due file usano `if exists` ovunque: rieseguirli è innocuo; B2 si può riapplicare dopo il rollback (testato).

Ultima risorsa: ripristino dal backup del dashboard (Database → Backups) — riporta indietro **l'intero progetto**, quindi
anche tutto ciò che è stato scritto dopo il backup: solo con il team.

---

## 9. Conferma da mandare (copia, compila, invia a Charlotte / al team)

```
B2 Rainmakers — esito
Progetto: wxdocfsqonmhkmhokfhf (verificato prima e dopo: sì/no)
Data e ora esecuzione: ____
Backup: dashboard ultimo backup ____ / PITR sì-no ____ ; pg_dump o CSV: sì-no (cartella ____, SHA256SUMS sì-no)
Pre-check: P1 5 tabelle, colonne __/__/__/__/__, RLS true ; P2 righe __/__/__/__/__ ; P3 duplicati 0 ;
           P4 0/0 su tutte ; P5 0 + 0 righe ; P6 policy = __
Esecuzione B2_EXECUTE_ALL_IN_ONE.sql: OK / errore (messaggio esatto: ____)
Post-check: Q1 15/3, 15/3, 15/0, 16/0, 15/3 (totali __/__/__/__/__) ; Q2 6 indici ; Q3 10 CHECK ;
            Q4 5 × boolean NO false ; Q5 righe invariate ; Q6 RLS true ; Q7 policy = __
Security Advisor: nessun nuovo errore sì/no
Altri file eseguiti: nessuno
Note: ____
```

Allegare (o incollare) l'output di Q1, Q2 e Q3.
