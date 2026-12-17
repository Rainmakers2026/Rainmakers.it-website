# Verifica esposizione segreti — 2026-12-17

Controllo eseguito dopo l'incidente del candidato Production `dpl_2dCu11UDDQ29bpfsPNDu5Xe69B9D` (vedi
`AUTO_DEPLOY_PROTOCOL.md` → "Incidente 2026-12-17 e controllo bloccante"). Il documento **non contiene valori**: solo
posizione, tipo e rimedio. I confronti con i valori reali sono stati fatti in memoria da uno script locale (fuori dal
repository) che stampa solo nomi di variabili e posizioni.

## Esito in breve

**Nessun segreto reale trovato nella storia Git, nei bundle del build o nei log di runtime Vercel. Nessuna rotazione
obbligatoria.** Una sola copia locale (non pubblica) di un segreto di Preview in un file temporaneo dell'agente:
rimedio consigliato più sotto.

## Metodo

- Valori di riferimento (11): le variabili segrete di `.env.local` (nomi con KEY / SECRET / TOKEN / PASSWORD / PAT,
  escluse `NEXT_PUBLIC_*` e valori < 12 caratteri) — `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `BREVO_API_KEY`,
  `BREVO_GDI_API_KEY`, `BREVO_SMTP_PASSWORD`, `AIRTABLE_MASTER_PAT`, `AIRTABLE_SYNC_PAT`, `PREVIEW_CRON_SECRET`,
  `PREVIEW_BREVO_WEBHOOK_SECRET`, `VERCEL_OIDC_TOKEN` — più il token della CLI Vercel (`auth.json` del profilo utente).
- Pattern generici: JWT `eyJ…` (con ruolo decodificato), `sb_secret_`, Brevo `xkeysib-` / `xsmtpsib-`, Airtable `pat…`,
  token Vercel `vcp_/vca_/vck_`, token GitHub `gh?_`, blocchi `PRIVATE KEY`.
- Limite: i valori di Production su Vercel (tipo *Secret*/sensitive) non sono leggibili e non sono stati scaricati; i
  segreti di Production che non coincidono con quelli locali sono stati cercati solo tramite i pattern generici.

## Risultati per area

| Area | Ambito | Risultato |
|---|---|---|
| Storia Git | `git log -p --all` (tutti i rami, ~179 000 righe di diff) | nessun valore reale. 1 corrispondenza di pattern `sb_secret_` in `scripts/test-annotations.ts` (commit `db4b68941a5b`, ancora nel file): è un **valore fittizio di test** (`sb_secret_must…`), non una chiave — nessun rimedio |
| File `.env` committati | `git log --all --diff-filter=A -- '*.env*'` | solo `.env.example` (5 commit), nessun altro file `.env*` mai aggiunto; `.gitignore` esclude `.env*` e `.vercel` |
| Build locale `.next/` | `static/` (bundle client) e `server/`, build locale rifatto su HEAD `963e55b` (e build precedente delle 12:07) | nessun valore reale, nessun JWT, nessun nome di variabile server-only nei chunk client. `next.config.ts` → `env` espone al client solo interruttori non segreti (`RM_RAINFOREST_*`, `RM_FORMS`, `RM_REVIEWS_FORM`, `RM_WP_ARCHIVE`, `RM_LEGAL_DRAFT`) |
| Log del repository | `*.log` nel repository (esclusi `node_modules`, `.git`, worktree) | nessun file `.log` presente |
| `docs/` | tutti i file | nessun valore, nessun pattern |
| Cartella temporanea della sessione Claude | file di testo (log, output, json, script; esclusi profili Chrome e immagini) | **1 occorrenza**: `PREVIEW_BREVO_WEBHOOK_SECRET` dentro `scratchpad/brevo/webhook-2717970-backup.json` (backup della configurazione del webhook Brevo di Preview). File locale nella cartella Temp dell'utente, non in Git, non pubblicato |
| Log runtime Vercel | `vercel logs --json` (sola lettura): ultime 1 000 righe Preview (~1 giorno) e 1 000 righe Production (2 giorni) | nessun valore, nessun pattern |
| `.vercelignore` | upload CLI | esclude `.env*` (eccetto `.env.example`), `/docs/`, `/supabase/`, `/.mcp.json`, `/CLAUDE.md` — ok |
| Variabili Vercel Production | `vercel env ls production` (solo nomi) | tutte le chiavi server (`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`, `BREVO_API_KEY`, `BREVO_SMTP_PASSWORD`, `AIRTABLE_MASTER_PAT`, `CRON_SECRET`, `NEWSLETTER_LINK_SECRET`, `POSTGRES_*`) sono senza prefisso `NEXT_PUBLIC_` e di tipo Secret. Le uniche `NEXT_PUBLIC_*` sono URL e chiavi pubbliche per progetto (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_RAINFOREST_URL`) — pubbliche per natura. `NEXT_PUBLIC_RAINFOREST_EMBED` non è più presente |

## Rimedi

1. **Nessuna rotazione richiesta**: nessun segreto è finito in Git, nei bundle pubblici o nei log Vercel.
2. `scratchpad/brevo/webhook-2717970-backup.json` (cartella Temp della sessione Claude): cancellare il file quando il
   backup non serve più. Rotazione di `PREVIEW_BREVO_WEBHOOK_SECRET` solo se quella cartella è stata condivisa o
   sincronizzata altrove (non risulta).
3. Osservazioni (non segreti): `.mcp.json` non è in `.gitignore` ma contiene solo il tipo e l'URL del server MCP —
   valutare di aggiungerlo a `.gitignore` per evitare commit accidentali se in futuro conterrà credenziali.
   `SUPABASE_ANON_KEY` / `SUPABASE_PUBLISHABLE_KEY` sono marcate *Config*: è corretto, sono chiavi pubbliche.
4. Prevenzione: ripetere la scansione dopo ogni nuova integrazione; mai incollare valori in documenti, log o messaggi di
   commit (regola di `CLAUDE.md`).
