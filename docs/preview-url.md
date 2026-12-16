# Preview URL permanente — Rainmakers.it

| | |
|---|---|
| **URL permanente (decisione dell'utente, 2026-12-08)** | **https://rainmakers-preview.vercel.app/it** — dominio del progetto legato al branch `preview/rainmakers` (`PREVIEW_URL`, `content/shared.ts`) |
| Alias storico, mantenuto | https://rainmakers-preview-rainmakers3.vercel.app/it (`PREVIEW_LEGACY_URL`): usato da `NEXT_PUBLIC_SITE_URL` di Preview (link di conferma DOI e disiscrizione), dal webhook Brevo 2717970 e dall'SQL dello scheduler Supabase |
| Branch | `preview/rainmakers` |
| Verifica | `npm run -s preview:verify -- --all --commit <sha>` (entrambi gli URL, stesso deployment); `--expect "<testo>"` |

Mai come link principale un URL di deployment (`rainmakers-<hash>-rainmakers3.vercel.app`) o di branch generato.

## Stato Vercel (sola lettura, 2026-12-08 sera)

- Progetto `rainmakers.it`, ID `prj_5uJR8Lq9RhhNYf41lHJ5eDroe5lg` (lo stesso di `.vercel/project.json`), team
  `rainmakers3`, piano Hobby. Deployment Protection disattivata; endpoint riservati protetti dall'applicazione.
- Git: `Rainmakers2026/Rainmakers.it-website` (id 1407333087), collegato dall'utente. **Un push su
  `preview/rainmakers` = un deployment Preview automatico.**
- Domini: `rainmakersit.vercel.app` → Production; `rainmakers-preview.vercel.app` → Git branch `preview/rainmakers`.
- **Production Branch — discrepanza aperta.** Il pannello mostra `main`; l'API del progetto (`link.productionBranch`)
  restituisce `feat/website-optimization`, nessun ambiente personalizzato. Su GitHub `main` **non esiste** (404) e il
  branch di default è `feat/website-optimization`. Ipotesi: il pannello mostra `main` come valore predefinito di un
  branch inesistente, mentre il valore salvato è quello di default del repository. Effetto pratico nullo finché il filtro
  dei build salta tutto ciò che non è Preview; da chiarire prima di creare `main` o di toccare `feat/website-optimization`.
- Ignored Build Step: pannello "Only build pre-production"; `vercel.json` → `ignoreCommand`
  (`scripts/vercel/ignore-build.sh`, non ancora committato) prevarrà sul pannello: build solo per `preview/rainmakers`,
  `copy-sync/*` e deploy CLI.
- Variabili Preview: 29, nessuna legata a un branch.

## Stato attuale degli URL (verificato)

| URL | Deployment servito |
|---|---|
| rainmakers-preview.vercel.app | `dpl_4Gihnw6…` del **2026-11-26** (vecchio): il dominio si sposterà al primo deployment Git riuscito del branch |
| rainmakers-preview-rainmakers3.vercel.app | alias manuale, **non segue il branch**. 2026-12-16 (autorizzato): spostato da `dpl_dsHZZU9…` (2026-12-08, commit 4dbe7ff, `rainmakers-3upck6vr4-rainmakers3.vercel.app`, senza noindex) all'ultimo deployment Preview validato; ripristino: `npx vercel alias set rainmakers-3upck6vr4-rainmakers3.vercel.app rainmakers-preview-rainmakers3.vercel.app --scope rainmakers3` |

## Attenzione: l'alias storico non si aggiorna da solo

Le integrazioni puntano all'alias storico: se resta fermo, i link di conferma e disiscrizione e il webhook
continueranno a usare il **codice del vecchio deployment** (per esempio senza il template 18). Due soluzioni, entrambe
modifiche remote da approvare:

1. **(consigliata)** Vercel → Settings → Domains → Add `rainmakers-preview-rainmakers3.vercel.app` → Git branch
   `preview/rainmakers`: i due URL seguono insieme ogni deployment riuscito, nessuna integrazione cambia;
2. oppure, dopo ogni deploy, `vercel alias set <deployment> rainmakers-preview-rainmakers3.vercel.app` (manuale).

Passare le integrazioni al dominio breve (`NEXT_PUBLIC_SITE_URL`, webhook 2717970, SQL scheduler) è possibile più avanti,
sempre con approvazione; l'alias storico va comunque mantenuto finché esistono link già inviati.

## Verifica dell'aggiornamento automatico (al prossimo deployment autorizzato)

1. Push autorizzato di `preview/rainmakers` (commit `A`) → Vercel costruisce la Preview da Git.
2. `npm run -s preview:verify -- --all --commit A`: entrambi gli URL READY, stesso deployment, commit `A`
   (header `X-Rm-Build`), 200 su /it e /en senza login, noindex, endpoint riservati chiusi.
3. Secondo push autorizzato (commit `B`) → stessa verifica con `--commit B`: l'URL non cambia, il contenuto sì.
4. Un build fallito non sposta il dominio: resta l'ultima versione valida.

## Flusso permanente

modifica locale → test (`typecheck`, `lint`, `npm test`, `build`) → **commit e push autorizzati** su
`preview/rainmakers` → build Vercel Preview → domini aggiornati → `preview:verify -- --all --commit <sha>` → report che
termina con `PREVIEW RAINMAKERS: https://rainmakers-preview.vercel.app/it`. Vale anche per Copy Sync (merge della PR),
Gocce/News, traduzioni e integrazioni. Ripiego: deploy CLI da worktree pulito con
`--build-env RM_BUILD_COMMIT=<sha>` + `vercel alias set` su entrambi gli URL.

## Noindex

Fuori da Production: meta `noindex, nofollow` (`lib/seo.ts` → `isIndexable`), `robots.txt` `Disallow: /`
(`app/robots.ts`), header `X-Robots-Tag` (`next.config.ts`). Verificato nel build locale; **i deployment pubblicati oggi
sono ancora indicizzabili** finché non viene deployata questa modifica.
