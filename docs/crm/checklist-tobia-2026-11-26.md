# Checklist tecnica — riallineamento Supabase Rainmakers (per Tobia)

Data: 2026-11-26 · Lancio: 2026-11-30 · Progetto: **Rainmakers `wxdocfsqonmhkmhokfhf`**

> **Non toccare Italian Rainforest (`qwdajoztlpisrzieziup`).** Prima di ogni comando verifica `supabase/.temp/project-ref` = `wxdocfsqonmhkmhokfhf`.
> Niente `db reset` sul remoto, niente `drop`. `migration repair` e `db push` solo dopo l'ok esplicito del team, a backup verificato.

## 0. Situazione trovata (sola lettura, 2026-11-26)

| | Stato |
|---|---|
| Storico migrazioni remoto | `0001`–`0004` registrate come applicate |
| Tabelle create da 0001–0003 | **assenti** (`leads`, `lead_events`, `communities`, `content`, `ecosystem_links`, `contact_requests`, `join_applications`, `community_requests`) |
| Tabelle non create da nessuna migrazione | `corporate_innovation_requests`, `giveback_requests`, `job_applications`, `newsletter_subscribers` (schema diverso da 0001), `startup_acceleration_requests` — **tutte vuote**, nessun codice le usa |
| Funzioni legacy | `submit_lead`, `submit_contact`, `submit_join_application`, `submit_community_request`, `rm_upsert_person` presenti ma puntano a tabelle mancanti |
| CRM 0010–0012 | assente → oggi **tutti i form del sito rispondono 500** |
| Bucket | `join-documents` ok (privato, 4 MB, PDF). `candidate-cvs` (MIME errato `cv/pdf`) e `startup-pitch-decks` non usati dal codice. Tutti con 0 oggetti |
| Vercel | variabili Supabase solo in **Production** (integrazione Vercel–Supabase, puntano a `wxdocfsqonmhkmhokfhf`). Mancano Brevo, `NEWSLETTER_LINK_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`. Preview senza variabili |

Perché non basta `db push` di 0005–0012: **0005 fallisce** (`column "status" does not exist`) sulla `newsletter_subscribers` estranea, e 0005/0007 alterano tabelle che non esistono più.

Strategia verificata in locale con PGlite (Postgres 17 in WASM) su una copia dello schema di produzione:
archivio delle 5 tabelle estranee → repair 0001–0004 come `reverted` → push 0001–0012 → test 0006, 0010, 0012 **tutti verdi**; catena rieseguibile due volte; l'archivio rifiuta di partire se una tabella ha righe.

## 1. Docker (Windows 11 Home)

- [ ] PowerShell **come amministratore**: `wsl --install --no-distribution`, poi riavvio.
- [ ] Docker Desktop → "Engine running" (backend WSL2).
- [ ] `docker info` e `docker run --rm hello-world` ok.
- [ ] `npx supabase --version` (CLI 3.4.x) e `npx supabase projects list` mostra il link su `wxdocfsqonmhkmhokfhf`.

## 2. Backup (fuori dal repo e fuori da OneDrive)

```powershell
$B = "C:\Users\charl\rainmakers-backups\2026-11-26"; New-Item -ItemType Directory -Force $B
npx supabase db dump --linked --role-only -f "$B\roles.sql"
npx supabase db dump --linked -f "$B\schema.sql"
npx supabase db dump --linked --data-only --use-copy -f "$B\data.sql"
npx supabase db dump --linked --data-only --schema supabase_migrations -f "$B\migration_history.sql"
Get-FileHash "$B\*.sql" -Algorithm SHA256 | Format-Table Hash, Path | Out-File "$B\SHA256SUMS.txt"
```

- [ ] I 4 file esistono, non vuoti; `schema.sql` contiene le 5 tabelle e i 3 bucket non vanno nel dump (storage oggetti = 0, niente da salvare).
- [ ] **Verifica del backup**: `npx supabase start` (stack locale), poi ripristino in un DB pulito:
  `psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f roles.sql -f schema.sql -f data.sql`
  e confronto conteggi (tabelle `public`, funzioni, righe = 0) con la produzione.
- [ ] Nessun file di backup né `.env` aggiunto a Git (`git status` pulito su quei percorsi).

## 3. Test della strategia sullo stack locale (Docker)

Sul DB locale ripristinato dal backup (= copia della produzione):

- [ ] `psql … -f supabase/realign/2026-11-26_01_archive_unmanaged_tables.sql` → 5 `NOTICE moved …`.
- [ ] Applica in ordine `supabase/migrations/0001` → `0012` (`psql -f` uno per uno). Nessun errore.
- [ ] `psql … -f supabase/tests/0006_annotations_rls.sql`, `0010_crm.sql`, `0012_airtable_gate.sql` → nessuna eccezione (fanno rollback).
- [ ] Riapplica 0001 → 0012 una seconda volta: nessun errore (rieseguibili).
- [ ] Sito in locale contro lo stack: `.env.local` con URL/chiavi locali di `supabase status`, `npm run dev`, prova i 5 form di "Come vuoi iniziare?", newsletter, review.

## 4. Produzione — SOLO dopo l'ok esplicito (dopo 2 e 3)

```powershell
# 4.1 archivio delle 5 tabelle estranee (non cancella nulla; si ferma se trova righe)
#     SQL editor di Supabase → incolla supabase/realign/2026-11-26_01_archive_unmanaged_tables.sql → Run
# 4.2 storico: 0001–0004 risultano applicate ma i loro oggetti mancano → vanno rieseguite
npx supabase migration repair --status reverted 0001 0002 0003 0004
npx supabase migration list            # remoto vuoto, locale 0001–0012
# 4.3 anteprima, poi push
npx supabase db push --dry-run         # deve elencare 0001 → 0012, niente altro
npx supabase db push
```

- [ ] `npx supabase migration list`: locale e remoto allineati `0001`–`0012`.
- [ ] Verifiche post-push (SQL editor):
  ```sql
  select to_regprocedure('public.crm_submit(jsonb)') is not null as crm,
         to_regprocedure('public.crm_airtable_approve(uuid,text,text)') is not null as gate,
         to_regclass('public.reviews') is not null as reviews,
         to_regclass('public.site_annotations') is not null as annotations;
  select relname from pg_class where relnamespace = 'archive_20261126'::regnamespace;   -- 5 tabelle
  select count(*) from public.external_sync_status;                                     -- 0
  ```
- [ ] Advisor Supabase (Security) senza nuovi errori: RLS attiva su tutte le tabelle `public`, nessuna policy per anon sulle tabelle CRM.

**Rollback** se qualcosa va storto prima del lancio: ripristino dal backup del punto 2 (lo schema era vuoto di dati). I file `supabase/rollback/*_down.sql` esistono ma alcuni sono distruttivi: non usarli in produzione senza ok.

## 5. Vercel (Production **e** Preview)

Già presenti in Production: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` (+ variabili dell'integrazione non usate dal codice).

- [ ] `NEXT_PUBLIC_SITE_URL` = `https://www.rainmakers.it`
- [ ] `BREVO_API_KEY`, `BREVO_FROM_EMAIL` (mittente su dominio autenticato in Brevo: SPF/DKIM/DMARC), `BREVO_FROM_NAME`, `BREVO_REPLY_TO`
- [ ] `NEWSLETTER_LINK_SECRET` (≥ 32 caratteri, `openssl rand -base64 48`; non cambiarlo dopo il lancio)
- [ ] `CRON_SECRET` (casuale)
- [ ] Le stesse variabili anche in **Preview** (meglio puntando a un progetto Supabase di test), altrimenti le Preview non salvano nulla.
- [ ] **Non** impostare: `CRM_SYNC_BREVO_ENABLED`, `CRM_SYNC_AIRTABLE_ENABLED`, `LEADS_MOCK`.
- [ ] Rimuovere se presenti: `BREVO_CONTACTS_LIST_ID`, `AIRTABLE_*_TABLE_ID` (vedi README §5).
- [ ] Redeploy dopo aver impostato le variabili.

## 6. Smoke test in produzione (dopo 4 e 5)

- [ ] Un invio per ciascuno: azienda, startup (con PDF ≤ 4 MB), investitore, Giveback, candidatura (con CV PDF) → 200; righe in `contacts`, `form_submissions`, `consent_events`; PDF in `join-documents`; email a info@rainmakers.it con allegato; ricevuta al mittente.
- [ ] Stesso invio ripetuto (doppio click) → `duplicate: true`, nessun secondo contatto né seconda email; PDF duplicato cancellato.
- [ ] File non PDF rinominato `.pdf` → 422 `fileType`; > 4 MB → 413/422.
- [ ] Newsletter: email di conferma arriva; stato `pending_confirmation` → link → `subscribed`, email di benvenuto con link di disiscrizione; disiscrizione → `unsubscribed` + `consent_events.withdrawn`.
- [ ] Review → riga in `reviews` + `form_submissions` (form type `review`) + email al team.
- [ ] `select * from external_sync_status where destination = 'airtable'` → **vuoto** (nessuna approvazione ancora).
- [ ] In Brevo nessun contatto aggiunto a liste.
- [ ] Cancella i dati di prova a mano (contatti di test) dopo la verifica.

## 7. Da chiarire con il team

- Chi ha creato le 5 tabelle con colonne `airtable_*` e i bucket `candidate-cvs` / `startup-pitch-decks`? Se un altro sistema (es. un'automazione Airtable) le usa, va fermato prima del punto 4.1.
- `/api/lead` e `/api/community` esistono ma nessuna pagina li usa (form legacy): restano funzionanti dopo il riallineamento, valutare se rimuoverli dopo il lancio.
