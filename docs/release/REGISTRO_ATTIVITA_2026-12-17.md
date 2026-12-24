# Registro attività post go-live — aggiornato al 2026-12-17 (sera)

Fonte unica per lo stato del lavoro. Dettaglio tecnico e storico dei rilasci: `POST_GO_LIVE_CHECKLIST.md` e
`AUTO_DEPLOY_PROTOCOL.md` (registro deploy). **Nuovi rilasci in Production: solo con approvazione esplicita del
titolare (istruzione del 2026-12-17)** — il protocollo auto-deploy resta valido per la Preview.

## 1. Stato degli ambienti

| Ambiente | Versione | Contenuto | Verifica |
|---|---|---|---|
| **Production** https://www.rainmakers.it | `8303930` (dpl_EGJeXcDZfhT42FUTvXMZpC5jpb73, 24/12; rollback 531bf88 = rainmakers-jtqx2k9lf) — archivio: link Chi Odia Paga sostituito con la copia Web Archive del 01/12/2021; link non funzionanti rimossi (Sano e Sazio, Chi Odia Paga, UniCredit Start Lab; carte mantenute); correzioni audit SEO (redirect /en/category e /en/tag, NewsArticle, lastmod, favicon); advisory: Agos, Confindustria Veneto, Confindustria Verona, Electrolux, Innovatec con sito ufficiale (BAN TN nascosta); tribe: descrizioni Gellify, Startup Wise Guys, Airlite, WAMI e carte Airlite/WAMI, Fornace e BidToTrip (senza link); Imprenditori Anonimi con descrizione e sito; | nessun segnaposto visibile in home; pagina News pulita e indicizzabile; articolo News (anche in sitemap) "nasce Italian Rainforest" (IT + EN) con cifre IRF PUBLIC automatiche (oggi 1.128 / 21 / 20 / 177); archivio WordPress online (link Impresa per Impresa e Synapsees → copie Wayback); cifre ecosistema da IRF PUBLIC; form in fallback email (newsletter: link di conferma, nessuna iscrizione diretta); anteprima link IT/EN "Meaningful innovation" con immagine della home; recensioni, mappa IRF, sync CRM, uscite CRM, invii email spenti; firewall 429 attivo; informative = testo pubblicato con correzioni fattuali (21/12), BOZZA mantenuta | `X-Rm-Build: 162d284` su www |
| **Preview** https://rainmakers-preview.vercel.app/it | `335b756` (dpl_4JWXAMBGc9JcNYMJyQnJpCXZw79w, 21/12), alias storico allineato | in più: cifre ecosistema dalla vista IRF PUBLIC (1123 / 975), bozza informative (interruttore `NEXT_PUBLIC_LEGAL_DRAFT`), archivio WordPress (30 articoli, noindex), mappa IRF ufficiale, form attivi con dati `is_test` | `npm run -s preview:verify -- --all --commit <sha>` |

**Rollback Production:** `npm run release:promote -- --rollback https://rainmakers-bcl69dzw8-rainmakers3.vercel.app`
(versione a301c70, READY) — oppure, in emergenza e fuori da Claude Code, `npx vercel promote <url> --scope rainmakers3`.

## 2. Attività completate e verificate (2026-12-17)

| # | Attività | Verifica |
|---|---|---|
| C1 | Redirect 301 a un solo passaggio, copertine social IT/EN, `.vercelignore` ancorato | smoke test www |
| C2 | Firewall Vercel in modalità blocco 429 (10 POST/min per IP sui form) | 11ª richiesta → 429 su www |
| C3 | Webhook Brevo 2717970: segreto ruotato, autenticazione solo Bearer | vecchio segreto e segreto nell'URL → 401; nuovo → 200 |
| C4 | Template Brevo 5–9: oggetti in italiano, reply-to info@, link Preview → www; template 18 inattivo | lettura API dopo la modifica, backup locali |
| C5 | B2: SQL unico in transazione con controlli bloccanti + runbook per Tobia + test isolato con rollback | PGlite Postgres 16.4: 23/23 PASS |
| C6 | Separazione tecnica delle informative: bozza dietro `NEXT_PUBLIC_LEGAL_DRAFT` (on in Preview, off in Production, testo pubblicato congelato in `content/*/legal-published.ts`) | test API 28/28; build Production-mode → testo pubblicato |
| C7 | Controllo bloccante del deploy Production (wrapper `release:prod` / `release:promote` + hook Claude Code che blocca `vercel --prod` / `promote` diretti) | 79/79 test `test:release`; hook provato su catene `;` / `&&` / PowerShell |
| C8 | Preflight: fallisce anche se in Production sono impostati `NEXT_PUBLIC_FORMS`, `NEXT_PUBLIC_WP_ARCHIVE`, `NEXT_PUBLIC_LEGAL_DRAFT` | sintassi + test |
| C9 | Scansione segreti: cronologia Git, build `.next`, log Vercel (ultime 1000 righe Preview/Production), docs | nessun segreto reale esposto; nessuna rotazione necessaria (`SECRET_SCAN_2026-12-17.md`) |
| C10 | Test simulati dei flussi email (matrice QA completa con Brevo/SMTP finti, webhook disiscrizione) | pipeline 34/34; suite completa verde |
| C11 | Dossier legale per il referente (D01–D17) + criticità delle informative in Production (C01–C15) | documenti |
| C12 | Documento operativo archivio WordPress per Charlotte + 23 link rotti ricontrollati (4 nuovi URL, 15 Wayback, 4 da rimuovere) | 30 URL Preview → 200 |
| C13 | Standard UTM: adozione del file canonico di Meta-Marketing-Automation, nessun secondo standard | nessun link già distribuito si rompe |
| C15 | Mappa IRF: permesso fullscreen, avviso "non risponde" fuori dall'iframe dopo 12 s, ascolto del messaggio `irf-embed-ready` (solo Preview) | test KPI 14/14; Preview 3cde8d7 verificata |
| C14 | Coordinamento mappa Italian Rainforest con la sessione IRF (URL invariati, nuovi parametri, fallback esterno all'iframe) | vedi `docs/italian-rainforest-map-COORDINAMENTO.md` |

## 3. Attività in corso

| Attività | Stato | Responsabile |
|---|---|---|
| Embed IRF ridisegnato | completato nel codice IRF, va prima in Preview IRF, poi in Production IRF dopo approvazione visiva | sessione Italian Rainforest |
| Standard UTM canonico | proposta in Meta-Marketing-Automation, non ancora applicata; nostra proposta: prefisso `rm_` | agente MMA + Matteo |

## 4. Attività bloccate

| # | Attività | Bloccata da | Responsabile della decisione | Dipende da | Tempo nostro dopo lo sblocco |
|---|---|---|---|---|---|
| B1 | Migrazione B2 sul database condiviso | accesso amministrativo al DB | **Tobia** | — | 15 min (verifica post-check) |
| B2 | Pubblicazione informative definitive (togliere BOZZA) | validazione legale D01, D02, D06, D08, D15 | **Referente legale**, poi titolare | — | 45 min |
| B3 | ✅ FATTO 21/12 (85085b7, approvato dal titolare) — Correzioni puramente fattuali delle informative in Production (C01, C02, C05, C07, C11–C13) | decisione del titolare (si possono pubblicare con BOZZA senza attendere il legale?) | **Titolare** | — | 30 min + rilascio approvato |
| B4 | Test E2E reali dei form (17 email, solo Preview) | indirizzi QA autorizzati | **Titolare** | B1 | 1 h 30 |
| B5 | Riattivazione form in Production | B2 eseguita, test E2E superato, validazione legale D03–D05, D07, D09, D14, D16 | **Titolare** (dopo Tobia e legale) | B1, B4, legale | 45 min |
| B6 | Mappa IRF in Production | validazione legale D12 + approvazione finale | **Referente legale**, poi **titolare** | embed IRF definitivo in Production IRF | 30 min |
| B7 | ✅ FATTO 22/12 (ff9f45a, approvato da Charlotte) — Archivio WordPress in Production | approvazione editoriale e diritti immagini | **Charlotte** | — | 1 h 30 (immagini, link, attivazione, sitemap) |
| B8 | ✅ Search Console FATTO 21/12: proprietà `https://www.rainmakers.it/` (prefisso URL, tag HTML in `app/[locale]/layout.tsx`, Production 9550c78) verificata, sitemap inviata, indicizzazione richiesta per /it, /en, /it/join, /en/join. Anteprime Facebook (Sharing Debugger) e LinkedIn (Post Inspector) aggiornate e corrette per /, /it, /en, /it/join, /en/join. 22/12: sitemap reinviata con l'articolo Italian Rainforest; indicizzazione richiesta per /it/news/nasce-italian-rainforest e /en/news/nasce-italian-rainforest. Poi (ba932a5) sitemap reinviata e indicizzazione richiesta per /it/news e /en/news. Da fare: controllo dei vecchi URL WordPress fra 2–4 settimane (circa 4–18 gennaio 2027) | — | **Charlotte** | — | 15 min di supporto |
| B9 | ✅ FATTO 21/12 (approvato da Charlotte, applicato in Brevo) — Template Brevo di benvenuto: i corpi sono già bilingui (IT + EN, verificato 21/12); restano 5 correzioni T1–T5 (indirizzo vecchio Via Carducci, frase "newsletter" nei template 6–9, pulsante e oggetti solo IT, frase ripetuta) → `docs/marketing/BREVO_TEMPLATE_REVIEW_CHARLOTTE.md` | approvazione T1–T5 | **Charlotte** | — | 45 min |
| B10 | UTM: prefisso e integrazione del pacchetto Rainmakers in MMA | decisione prefisso, validazione integrazione | **Matteo** / titolare | standard canonico | 1 h |

## 5. Ripartizione delle ~8 ore residue

| Tipo | Attività | Ore |
|---|---|---|
| **Eseguite ora (non richiedevano approvazioni)** | C5–C14 di questa sessione | ~4 (completate) |
| **Eseguibili subito dopo una risposta semplice** | B3 correzioni fattuali (titolare), B8 supporto Charlotte | 0,75 |
| **Bloccate da Tobia** | B1 + B4 + B5 tecnico | 2,5 |
| **Bloccate dal legale** | B2, B6 | 1,25 |
| **Bloccate da decisioni editoriali/marketing** | B7, B9, B10 | 3,5 |

Il residuo non dipende più da attività tecniche nostre: tutto ciò che si poteva preparare è pronto.

## 6. Rischi e procedure di rollback

| Rischio | Mitigazione | Rollback |
|---|---|---|
| Informative in Production con segnaposto (C01, C02 alta gravità) | bozza pronta in Preview; correzioni fattuali pronte | — (testo invariato da c625cf8) |
| Una release Production porta per errore bozza/archivio/form | interruttori off di default in Production + preflight che blocca se impostati + wrapper obbligatorio | `release:promote -- --rollback <url>` |
| Deploy Production senza preflight | hook bloccante + wrapper; registro `.vercel/release-gate.json` | idem |
| B2 fallisce a metà | una sola transazione: nessun cambiamento parziale; controlli bloccanti | file `_down.sql` in transazione (runbook §Rollback), testato |
| Mappa IRF non raggiungibile | link "apri la mappa completa" fuori dall'iframe | spegnere `NEXT_PUBLIC_RAINFOREST_EMBED` + redeploy |
| Tutti i vecchi URL WordPress → `/it/news`, oggi `noindex` | archivio pronto con 301 specifici dopo l'approvazione | — |
| Limite Brevo 300 email/giorno condiviso con IRF | test QA da 17 email, mai invii a liste senza approvazione | — |
| Copia locale del segreto webhook nello scratchpad | cartella locale non condivisa; da cancellare a fine lavori | rotazione se la cartella fosse stata condivisa |

## 7. Documenti di riferimento

- Tobia: `docs/crm/B2_RUNBOOK_TOBIA.md`
- Referente legale: `docs/legal/DOSSIER_REFERENTE_LEGALE.md`, `docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md`
- Charlotte: `docs/marketing/ARCHIVIO_WORDPRESS_CHARLOTTE.md`, `content-archive/wordpress/BROKEN_LINKS_REPLACEMENTS.md`
- QA: `docs/release/QA_REAL_EMAIL_PLAN.md`
- Mappa: `docs/italian-rainforest-map-COORDINAMENTO.md`
- UTM: `docs/marketing/UTM_STANDARD.md`
- Deploy: `docs/release/AUTO_DEPLOY_PROTOCOL.md`, `docs/release/SECRET_SCAN_2026-12-17.md`
- Comunicazioni pronte: `docs/release/COMUNICAZIONI_2026-12-17.md`
