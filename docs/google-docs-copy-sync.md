# Google Docs live copy sync — Rainmakers.it

Sincronizzazione permanente del **copy statico** del sito con il documento master su Google Drive. Stato al
2026-12-08: **implementata e testata in locale, NON attiva** (nessuno scheduler, nessun secret remoto, nessun commit
automatico). Gestione: skill `/rm-copy-sync` (`.claude/skills/rm-copy-sync/SKILL.md`).

## 1. Documento master (fonte ufficiale del copy statico)

**Master ufficiale dal 2026-12-08 (scelta A):** "Rainmakers.it - Master Copy Live" — tabelle `ID | Italiano |
English` generate dal sito (`template`), incollate dal team nello **stesso file** del documento precedente (stesso ID).
Validazione in sola lettura (versione Drive 257): 12 sezioni, 31 tabelle, 605 righe, 1 210 testi (605 IT + 605 EN),
tutti gli ID riconosciuti, 0 differenze dal sito e dal file generato, 0 suggerimenti, 0 commenti; guida e indice esclusi.
Il contenuto precedente resta nella **cronologia versioni di Drive** (versione 247) e nell'archivio locale (§2).

| | |
|---|---|
| URL | https://docs.google.com/document/d/1lVs1gMbhq808PD1hpMwzI2GFAgmD3rCK/edit |
| Document ID | `1lVs1gMbhq808PD1hpMwzI2GFAgmD3rCK` (`MASTER_DOC_ID`, `scripts/copy-sync/config.ts`); override per prove: `--doc <id>` o `COPY_SYNC_DOC_ID` |
| Titolo / formato | "Rainmakers.it - Master Copy Live.docx" — **file Word (.docx) salvato su Drive**, non un Google Doc nativo (supportato; la conversione a nativo è facoltativa e cambierebbe l'ID) |
| Condivisione | tre account Google del team (accesso solo su invito, mai "chiunque abbia il link") |
| Account tecnico di lettura | account tecnico di lettura (locale, scope `documents.readonly` + `drive.readonly`); in cloud un service account dedicato (§5) |

Chi modifica il documento (uno qualsiasi dei tre account) non conta: la sync legge il file, non le identità. Le
modifiche contemporanee sono gestite da Google (co-editing); la sync legge una versione coerente del file
(`modifiedTime` / `md5Checksum` di Drive) e ciò che cambia durante una lettura arriva alla lettura successiva.

Google Doc nativo (nuovo master): lettura con la Docs API, `includeTabsContent=true` e
`suggestionsViewMode=PREVIEW_WITHOUT_SUGGESTIONS` (testo senza suggerimenti non accettati); una seconda lettura
`SUGGESTIONS_INLINE` serve solo a segnalare le celle con suggerimenti in sospeso (`scripts/copy-sync/gdoc.ts`).
Indice, guida editoriale e titoli non sono mai sincronizzati: contano solo le righe delle tabelle con ID.

Formato .docx (documento precedente): la Docs API (e `PREVIEW_WITHOUT_SUGGESTIONS`) non si applica. Equivalente implementato nel parser
(`scripts/copy-sync/docx.ts`): **testo accettato** = senza gli inserimenti suggeriti (`w:ins`, `w:moveTo`) e con le
cancellazioni suggerite ancora presenti (`w:del`, `w:moveFrom`); commenti, risposte, intestazioni, piè di pagina e note
non sono mai testo. Commenti e suggerimenti sono letti a parte solo per l'audit. Se il documento diventa un Google Doc
nativo, la sync usa automaticamente la Docs API (sopra).

## 2. Audit iniziale (2026-12-08, sola lettura) — report fuori dal repository

- Accesso: OK con l'account tecnico di lettura (versione 247, ultima modifica 2026-12-08 10:45 UTC).
- Struttura: 1 scheda (i .docx non hanno schede), 1 201 paragrafi; IT poi EN ("Versione inglese (English)"); per
  pagina: Home, News, Privacy, Cookie. Generato dalla pagina renderizzata: etichette `[Link]`, `[Pulsante]`,
  `[Titolo SEO]`, campi uniti con " — ", cifre e testo nello stesso paragrafo ("10+: iniziative di Giveback").
- **144 revisioni in sospeso in 75 paragrafi** (mai accettate né rifiutate, dal 2026-11-22) e **8 commenti aperti**
  del team. Il testo "accettato" di quei paragrafi è spezzato (es. "L’ quando  gli altri.").
- Corrispondenza: 661 parti uguali al sito (77 ambigue: stesso testo in più chiavi), 443 chiavi su 1 210 coperte;
  **305 differenze** (testo accettato ≠ sito): il sito è più aggiornato del documento (modifiche del team applicate
  dopo l'ultimo export); 15 si risolvono accettando i suggerimenti in sospeso. Nessuna differenza è stata applicata.

Archivio (fuori dal repository pubblico, mai applicato): copia del documento precedente, report delle 305
differenze, 144 suggerimenti e 8 commenti — cartella locale `Rainmakers-data/copy-sync/archivio-documento-precedente-2026-12-08/`.

**Conclusione:** con la struttura attuale la mappatura affidabile copre ~37 % del copy e il primo allineamento
richiederebbe 305 decisioni manuali. → Proposta §3.

## 3. Mappatura

Identificativi persistenti = **chiavi del modello dati**, non posizioni:
`<lingua>.<sezione>.<percorso>` (`it.hero.lead`, `en.faq.items.3.answer`) per i dizionari `content/it|en/*.ts`, e
`<lingua>.@<file>.<slug>.<campo>` (`it.@tribe.startup-geeks.summary`) per i testi dei popup in `content/data/`
(tribe = Open Venture Building, advisory, giveback). Sezioni coperte: SEO/meta, menu e pulsanti, Hero, Perché, Cosa fa
Rainmakers (Giveback / OVB / Advisory), Founder, Track record e popup, Come lavoriamo, Mantra, Italian Rainforest,
Dicono di noi, Come vuoi iniziare? (testi dei popup), FAQ, Chiusura, Footer, newsletter (testi), IT/EN.

Due formati supportati (scelto automaticamente):

1. **Formato master proposto (raccomandato)** — tabelle `ID | Italiano | English`, una riga per testo. L'ID è nella
   cella, quindi le righe si possono spostare; IT ed EN sono affiancati (coerenza delle traduzioni a colpo d'occhio);
   copertura 100 % (605 righe, 1 210 testi), 0 ambiguità. Il file si genera dal sito attuale:
   `npm run -s copy:sync -- template --out "<cartella fuori dal repo>/Rainmakers.it - Master Copy Live.docx"`.
   Struttura per editor non tecnici: titolo, **guida editoriale** (quali colonne modificare, ID da non toccare,
   traduzioni, commenti e suggerimenti, approvazione — esclusa dalla sync), **indice navigabile**, 12 macro-sezioni
   (Generale · Hero · Perché · Cosa fa Rainmakers · Founder · Track record e popup · Come lavoriamo e mantra · Italian
   Rainforest · Dicono di noi · Come vuoi iniziare? · FAQ · Chiusura e footer) con sottotitoli. Validato con Word: 31
   tabelle, 59 pagine, rilettura identica (0 differenze).
2. **Documento attuale (libero)** — ogni parte (etichetta `[…]` tolta, split su " — ", righe dei testi multi-riga)
   legata alla chiave con testo identico nella stessa lingua; a ogni sync il nuovo documento è allineato allo snapshot
   (LCS sui paragrafi, contesto = lingua + "Pagina: …"; i titoli sono copy e non fanno da contesto). Un paragrafo
   modificato eredita la chiave del vecchio; divisioni / fusioni, numero di parti diverso, testi condivisi da più
   chiavi, paragrafi senza chiave → segnalati, mai applicati.

## 4. Regole editoriali e protezioni

- Solo testo accettato. Mai commenti, risposte, suggerimenti non accettati, testo cancellato, note interne.
- **Allowlist** (`config.ts`): solo letterali stringa di `content/it|en/{meta,ui,hero,benefits,founder,track,how,what,
  mantras,rainforest,proof,connect,faq,final,footer}.ts` e dei campi `summary/description/impact/note` di
  `content/data/{tribe,advisory,giveback}.ts`. Escluse: `legal` (privacy, cookie), campi e consensi dei form, valori
  tecnici (href, url, id, email, telefono…), parole chiave SEO, cifre pure (KPI, "10+", "783"). Fuori portata per
  costruzione: componenti, layout, design system, form, Supabase, Airtable, Brevo, SMTP, CRM, KPI dinamici (letti da
  Airtable a runtime, non nel copy), workflow Gocce, Italian Rainforest.
- Scrittura: un testo cambia solo se il valore attuale del sito compare **una sola volta** come letterale nel file;
  altrimenti conflitto (sito modificato nel frattempo, o testo duplicato). Verifica dopo ogni sostituzione.
- Sicurezza: testo vuoto → ignorato; testo ridotto sotto il 25 % → verifica umana; > 40 modifiche in un colpo →
  stop (lettura rotta o documento ristrutturato); documento con < 20 paragrafi → nessuna modifica; documento non
  raggiungibile → nessuna modifica, il sito resta all'ultimo copy valido.
- Traduzioni: un cambio IT senza il corrispondente EN (o viceversa) è **segnalato nella PR**, mai inventato. La
  traduzione automatica cloud richiederebbe un servizio AI (es. API Claude: chiave dedicata, costo stimato < 1 €/mese
  ai volumi del sito) — non attivata, serve un'autorizzazione esplicita.

## 5. Sincronizzazione cloud (GitHub Actions) — `.github/workflows/copy-sync.yml`

Ogni 15 minuti (anche a computer spento): `check-remote` (solo metadati Drive: se `modifiedTime`/`md5` non cambiano,
fine) → `apply --remote` → se ci sono modifiche: `npm ci`, typecheck, lint, test → commit sul ramo `copy-sync/auto`
→ **una PR dedicata** verso `preview/rainmakers` (riusata finché aperta: nuovi commit, mai force push) → Preview Vercel
commentata nella PR (solo se configurata, mai `--prod`). Documento invariato → nessun commit, PR o deploy. Esecuzioni
sovrapposte: `concurrency: copy-sync` (cloud) e lock (locale).

Errori: Google non raggiungibile / 5xx / 429 → uscita 0, riprova al giro dopo (niente spam); credenziale scaduta,
revocata o accesso tolto → workflow fallito (GitHub avvisa via email).

Costi: il repository è pubblico → minuti GitHub Actions gratuiti e illimitati; 96 esecuzioni/giorno, ~20–40 s l'una
senza modifiche. Drive API gratuita (2 chiamate per controllo). Vercel: una Preview per PR (piano attuale). Nessun
servizio a pagamento. Limiti: i cron di GitHub possono ritardare di qualche minuto; in un repository pubblico i
workflow programmati si sospendono dopo 60 giorni senza attività sul repository (si riattivano con un clic).

### Autenticazione

1. **Preferita: Workload Identity Federation (nessuna chiave salvata).** GitHub Actions presenta il proprio token
   OIDC a Google (`google-github-actions/auth@v2`), che restituisce un access token di 1 ora del service account con i
   soli scope `drive.readonly` + `documents.readonly` (`COPY_SYNC_GOOGLE_ACCESS_TOKEN`, mai stampato). Il provider
   accetta solo il repository Rainmakers (condizione `assertion.repository`). Variabili GitHub:
   `GCP_WORKLOAD_IDENTITY_PROVIDER` (`projects/<numero>/locations/global/workloadIdentityPools/<pool>/providers/<provider>`)
   e `COPY_SYNC_SERVICE_ACCOUNT` (email del service account) — non sono segreti.
2. Ripiego: chiave JSON del service account nel secret `COPY_SYNC_GOOGLE_SA_KEY` (usata solo se il provider non è
   configurato).

- L'OAuth locale dell'account tecnico di lettura **non va in cloud**: refresh token legato a un account personale, scadenza a 7
  giorni se l'app OAuth è in stato "Testing", accesso a tutto il Drive dell'account.
- **Service account dedicato** in un progetto Google Cloud Rainmakers (gratuito), **senza ruoli IAM**, con il solo
  documento master condiviso come *Visualizzatore*: vede un file, in sola lettura (`drive.readonly`). La chiave JSON
  sta solo nel secret GitHub `COPY_SYNC_GOOGLE_SA_KEY`; token di 1 ora mai stampati; revoca = eliminare la chiave o
  togliere la condivisione. Nessun legame con Italian Rainforest.

### Secret e variabili GitHub (repository Rainmakers2026/Rainmakers.it-website)

| Nome | Tipo | Valore |
|---|---|---|
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | variable | nome completo del provider WIF (preferito) |
| `COPY_SYNC_SERVICE_ACCOUNT` | variable | email del service account |
| `COPY_SYNC_GOOGLE_SA_KEY` | secret | solo ripiego: JSON della chiave del service account |
| `COPY_SYNC_ENABLED` | variable | `true` per attivare (interruttore) |
| `COPY_SYNC_BASE_BRANCH` | variable | facoltativa, default `preview/rainmakers` |
| `COPY_SYNC_VERCEL_TOKEN` + `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` | secret / variables | facoltativi: Preview per ogni PR |

I workflow programmati partono solo dal **branch di default** del repository (oggi `feat/website-optimization`, non
esiste un `main`): il file del workflow deve essere su quel branch.

### Repository pubblico: cosa è visibile

- Nel repository: solo `snapshot.json` (testi già pubblicati sul sito, nessun commento né suggerimento) e
  `history.jsonl`; i log di GitHub Actions mostrano solo ID e conteggi (`GITHUB_ACTIONS=true`). Audit, commenti,
  suggerimenti e copie del documento restano fuori dal repository.
- **Attenzione:** le PR di sync e i loro diff sono pubblici: un testo modificato nel documento è visibile su GitHub
  prima della pubblicazione sul sito. Se è un problema: repository privato (minuti Actions limitati) o accettarlo.

### Preview

Ogni PR ha la propria Preview Vercel: automatica se il repository è collegato a Vercel (build ammesso per
`copy-sync/*`, `scripts/vercel/ignore-build.sh`), altrimenti con `COPY_SYNC_VERCEL_TOKEN`. L'URL permanente del team
mostra solo il copy già approvato (ramo `preview/rainmakers`) e si aggiorna dopo il merge: vedi `docs/preview-url.md`.

## 6. Approvazione (anche da smartphone)

La PR mostra, per ogni testo: sezione, lingua, chiave, testo precedente, nuovo testo; più link al documento, data
dell'ultima modifica del documento, link alla Preview, esito dei test, e "Da verificare" (traduzioni mancanti,
conflitti, testi non associati). Approvare = **Merge** della PR dall'app GitHub. Nessun merge automatico; la
pubblicazione in Production segue la procedura di rilascio esistente.

## 7. Versionamento e rollback

- `content/copy-sync/snapshot.json`: stato approvato del documento (testi per ID o paragrafi + associazioni), hash
  SHA-256, `modifiedTime`/`md5` di Drive. Le modifiche non applicate restano nello snapshot col valore precedente, così
  vengono segnalate di nuovo invece di divergere in silenzio.
- `content/copy-sync/history.jsonl`: registro di ogni sync (id, data, chiavi, prima/dopo) e dei rollback.
- Rollback: preferibile **Revert** della PR su GitHub; in locale `copy:sync -- rollback --sync <id> --write` ripristina
  i testi precedenti (verificato byte per byte). Il documento resta il master: dopo un rollback va corretto anche lui.

## 8. Test — `npm run test:copy-sync` (incluso in `npm test`)

Fixture sintetiche locali (documenti .docx e risposte Docs API generati in memoria, dizionari finti in una cartella temporanea, fetch
simulato): documento invariato · titolo · paragrafo · CTA · suggerimento non accettato · commento aperto · contenuto
senza mappatura · documento non raggiungibile · token scaduto/revocato · traduzione mancante · contenuto vuoto o
troncato · modifiche simultanee (conflitto) · file/chiavi non autorizzati · rollback · parser dei letterali · Google Doc
nativo (tabelle con ID, a capo morbidi, guida e indice esclusi, suggerimenti in sospeso) · token WIF · documento master
generato (copertura 100 %, testi legali esclusi).
Più una prova end-to-end della CLI su una copia temporanea di `content/` (init → modifica → apply → PR body → rollback).

## 9. Attivazione definitiva (ogni passo richiede l'approvazione dell'utente)

1. ✅ 2026-12-08 — nuovo copy strutturato nel documento master, condiviso con i tre account; validato (1 210 testi, 0
   differenze) e registrato (`MASTER_DOC_ID`, stesso ID).
2. Google Cloud: progetto, service account senza ruoli, pool + provider WIF limitati al repository; condividere il
   documento con l'email del service account come Visualizzatore.
3. GitHub: variabili `GCP_WORKLOAD_IDENTITY_PROVIDER` e `COPY_SYNC_SERVICE_ACCOUNT`; workflow sul branch di default.
4. Baseline: `copy:sync -- init --remote --write` → commit di `content/copy-sync/snapshot.json`.
5. Prova manuale: `workflow_dispatch` con una modifica di prova → PR → Preview → chiusura senza merge.
6. `COPY_SYNC_ENABLED=true`. Disattivazione immediata: `false`.
