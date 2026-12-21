# Mappa Italian Rainforest nel sito Rainmakers — coordinamento con il redesign dell'embed

Stato al 2026-12-17. Documento di coordinamento tra il sito Rainmakers (`rainmakers-web`) e il progetto Italian
Rainforest (IRF). Il progetto IRF è stato solo letto (nessuna modifica, commit, push o deploy). Riferimenti tecnici:
`docs/italian-rainforest-map.md` (switch, URL, checklist Production).

## 1. Stato del redesign IRF

- Lavoro nel worktree IRF `C:\Users\charl\IRF-worktrees\embed`, branch locale `work/embed`, commit `1d2fad3`
  ("Embeds redesigned: full-bleed map, one bar, icon legend, light / dark theme, options as query parameters") e
  `7141a43` ("Embed polish … parameters documented and Rainmakers handoff"). Documentazione IRF: `docs/embed.md`,
  `docs/embed-rainmakers-handoff.md` (sola lettura per Rainmakers).
- **Non ancora pubblicato**: il branch non è su `origin`, né in `preview/italianrainforest` (fermo a `9503885`) né in
  `main`. Verifica con curl (2026-12-17): `https://www.italianrainforest.org/{it,en}/embed/map` e
  `https://italianrainforest-preview.vercel.app/it/embed/map` servono ancora l'embed precedente (nessuno script del tema,
  `?theme=dark` senza effetto). Piano IRF: prima la Preview IRF, poi Production dopo l'approvazione visiva del
  proprietario.
- URL invariati: `https://www.italianrainforest.org/it/embed/map`, `/en/embed/map` (anche `/…/embed/database`). Gli
  iframe esistenti ricevono il nuovo aspetto senza modifiche.
- Parametri opzionali (query string, valori sconosciuti ignorati, mai errori): `theme=light|dark` (default light),
  `filters=show|hide`, `legend=show|hide|open`, `zoom=4..12`, `fullscreen=show|hide`, `category` (chiavi tipo, separate
  da virgola), `region`, `city`, `q`.
- Dimensioni: l'embed riempie l'iframe da 260 px di altezza in su, altezza consigliata 560–720 px; layout secondo la
  larghezza dell'iframe (< 768 px una barra + Mappa/Lista; ≥ 768 px lista laterale; ≥ 900 px filtri nella barra).
- Schermo intero: richiede `allow="fullscreen"` sull'iframe; senza (o su iPhone) il pulsante diventa un link alla mappa
  completa sul sito IRF.
- **Nessuna API postMessage**: l'embed non invia né riceve messaggi (nessun evento "ready", "resize" o "error").
- Header IRF su `/embed/*`: `Content-Security-Policy: frame-ancestors *`, `Permissions-Policy: camera=(),
  microphone=(), geolocation=()` (fullscreen non limitato), `noindex`. Nessun GTM/GA, cookie o storage.

## 2. Contratto che Rainmakers si aspetta dall'embed finale

| Voce | Atteso |
|---|---|
| URL | `https://www.italianrainforest.org/<it\|en>/embed/map` (origine **www**: l'apex fa 308 verso www e la `frame-src` di Rainmakers ammette solo l'origine configurata) |
| Parametri | facoltativi; oggi Rainmakers non ne passa nessuno. Eventuale `theme=dark` solo su decisione del proprietario |
| Attributi iframe | `width="100%"`, `loading="lazy"`, `title` localizzato, `allow="clipboard-write; fullscreen"`, `referrerpolicy="strict-origin-when-cross-origin"`, nessun `sandbox`, nessuna trasformazione/scala |
| Dimensioni | larghezza = popup (fino a 1.010 px utili su desktop, 674 px tablet, 324 px a 390 px); altezza 640 px (760 px sotto 768 px finché resta l'embed attuale) |
| Responsive | nessuno scroll orizzontale dentro l'iframe a 324 px di larghezza; controlli utilizzabili |
| CSP | IRF: `frame-ancestors *` (o almeno `https://www.rainmakers.it https://rainmakers-preview.vercel.app`) su `/embed/*`; Rainmakers: `frame-src` con l'origine IRF (già così quando l'embed è on) |
| Privacy | nessun cookie, localStorage/sessionStorage, analytics o richieste a terzi prima o dopo l'interazione; tutte le richieste solo a `www.italianrainforest.org` |
| Disponibilità | 200 su `/it/embed/map` e `/en/embed/map`; il link "Apri la mappa completa" (`/<locale>#map`) risponde 200 |
| postMessage | non richiesto. Utile in futuro: un evento `{ type: 'irf-embed:ready' }` verso `window.parent` per distinguere il caricamento riuscito da una pagina di errore |

## 3. Incompatibilità e chi deve cambiare cosa

| # | Punto | Stato | Chi |
|---|---|---|---|
| 1 | `allow` senza `fullscreen`: il pulsante schermo intero del nuovo embed diventa un link | **Risolto** in `RainforestMap.tsx` (`allow="clipboard-write; fullscreen"`); compatibile con CSP e `Permissions-Policy` di Rainmakers (fullscreen non disattivato; verificato `document.fullscreenEnabled = true` nel frame) | Rainmakers (fatto, non ancora deployato) |
| 2 | Telefoni: iframe 760 px in un dialog alto ~760 px (390×844): la mappa riempie il popup, il link di fallback resta fuori vista | Da fare **dopo** il redesign IRF in Production: altezza `min(620px, 70dvh)` sotto 640 px (con l'embed attuale 760 px serve ancora, la toolbar occupa metà di 640 px) | Rainmakers (CSS `.rf-map__frame` / `.rf-map__iframe` in `app/globals.css`) |
| 3 | Tema scuro (`?theme=dark`) suggerito da IRF per il dialog navy | Decisione del proprietario; oggi il parametro è ignorato dall'embed live, quindi innocuo | Proprietario → Rainmakers (`embedUrl` in `content/shared.ts`) |
| 4 | Nessun postMessage: un errore di rete o un 5xx dentro l'iframe non è rilevabile dal sito ospite (l'evento `load` scatta anche sulla pagina di errore del browser) | Mitigato lato Rainmakers (link sempre visibile + avviso a timeout); rilevazione completa solo con un evento "ready" da IRF | IRF (facoltativo) |
| 5 | Pulsante "trova la mia posizione": l'iframe non ha `allow="geolocation"` e IRF stesso imposta `geolocation=()` | Nascondere nel layout embed (IRF) | IRF |
| 6 | Origine apex `https://italianrainforest.org`: redirect 308 a www, bloccato dalla `frame-src` se configurato come origine | Usare sempre l'origine www (default attuale) | Configurazione Rainmakers |

Nessuna incompatibilità bloccante: URL, assenza di parametri obbligatori, header e privacy coincidono.

## 4. Risultati della checklist (Preview Rainmakers, commit `c45d69b`, 2026-12-17)

Strumenti: Playwright (playwright-core con Chrome installato, fuori dal repo), curl. Screenshot:
`C:\Users\charl\AppData\Local\Temp\claude\466feb5ac52757d1\1c9b02b5-f3bb-4c24-8ac1-9641bc807095\scratchpad\irf`.

**Responsive** (popup Italian Rainforest aperto, IT e EN)

| Viewport | Dialog | Iframe | Scroll orizzontale | Dentro l'iframe |
|---|---|---|---|---|
| Desktop 1440×900 | 1080×810 | 1010×640 | no | larghezza = 1010, nessun overflow |
| Tablet 768×1024 | 728×922 | 674×640 | no | nessun overflow |
| Mobile 390×844 | 350×760 | 324×760 | no | nessun overflow; l'iframe occupa tutto il popup (punto 3.2) |

**Performance**
- Prima dell'apertura del popup: **0 richieste** verso Italian Rainforest (iframe montato solo nel popup) → nessun impatto
  su LCP/TBT della home. Misure home (Chrome headless, cache fredda di rete): LCP 1,2–1,5 s (un primo caricamento a
  freddo del server: 10,2 s, outlier di cold start), TBT stimato (somma long task − 50 ms) 0,2–0,6 s; identici con o
  senza mappa perché la mappa non viene caricata.
- Dopo il clic: evento `load` dell'iframe in 1,2–2,5 s; 26–31 richieste, tutte a `www.italianrainforest.org`;
  0,3–2,8 MB di corpo risposta per apertura (variabile con cache e tile della mappa).
- `loading="lazy"` presente.

**CSP / header** (`curl -I https://rainmakers-preview.vercel.app/it`)
- `frame-src https://www.youtube-nocookie.com https://www.italianrainforest.org`, `frame-ancestors 'none'`,
  `X-Frame-Options: DENY` (riguarda solo l'incorniciamento di Rainmakers), `Permissions-Policy: camera=(), microphone=(),
  geolocation=(), interest-cohort=()` (fullscreen consentito).
- Embed IRF: 200 su `/it` e `/en`, `frame-ancestors *`; apex → 308 www.

**Privacy**
- Nessun cookie nel contesto del browser dopo l'apertura (né Rainmakers né IRF); nel frame `localStorage` e
  `sessionStorage` vuoti, `document.cookie` vuoto. Host contattati dopo il clic: solo `www.italianrainforest.org` e il
  sito Rainmakers. Nessuna richiesta a terzi.

**Indisponibilità del servizio** (richieste a italianrainforest.* intercettate da Playwright)
- Prima della modifica (Preview attuale): connessione rifiutata / 503 → pagina di errore del browser nell'iframe (su
  telefono riempie il popup); servizio che non risponde → riquadro bianco senza fine. Unico aiuto: il link "Apri la mappa
  completa su Italian Rainforest" sotto l'iframe, fuori vista su telefono.
- Dopo la modifica (build locale): servizio che non risponde → dopo 12 s compare, fuori dall'iframe, "La mappa non
  risponde? Aprila direttamente su Italian Rainforest con il link qui sotto." (`role="status"`), sopra il link sempre
  presente. Rifiuto / 503: l'evento `load` scatta sulla pagina di errore e non è distinguibile (punto 3.4): resta il link.
  Caricamento normale: nessun avviso, nessuno spazio aggiunto.

## 5. Modifiche nel sito Rainmakers (non committate, non deployate)

- `components/visuals/RainforestMap.tsx`: componente client; `allow="clipboard-write; fullscreen"`; stato
  `loading → loaded | slow` (`data-state` sul contenitore), timeout `RAINFOREST_LOAD_TIMEOUT_MS = 12000`, avviso fuori
  dall'iframe. La mappa non è ristilizzata né ricostruita.
- `content/types.ts`, `content/it/rainforest.ts`, `content/en/rainforest.ts`: testo `map.unavailable` (IT/EN).
- `components/sections/TrackRecord.tsx`: passa `unavailableLabel`.
- `app/globals.css`: stile `.rf-map__status` (vuoto = nessuno spazio).
- `scripts/test-kpi.ts`: test "Italian Rainforest map: official embed attributes, outage notice outside the frame, IT/EN copy".
- Controlli: `npm run typecheck` ok, `npm run lint` ok (1 warning preesistente in `eslint.config.mjs`), `npm test` ok.
- Il nuovo testo non è nel documento master della copy: da aggiungere/approvare nel flusso copy-sync se richiesto.

## 6. Attivazione in Production (nessun passo senza approvazione)

1. IRF: redesign pubblicato in Preview IRF, approvato visivamente dal proprietario, poi in Production IRF.
2. Ricontrollo: `/it/embed/map` e `/en/embed/map` 200, `frame-ancestors *`, nessun cookie/storage, credit link 200.
3. **Validazione legale** (privacy / cookie policy: contenuto di terzi caricato solo all'apertura del popup) e
   **approvazione esplicita dell'utente**.
4. Rainmakers (se deciso): altezza mobile `min(620px, 70dvh)` e/o `?theme=dark`, poi verifica a 390/768/1440 px.
5. Vercel → Production: `NEXT_PUBLIC_RAINFOREST_EMBED=on` (`NEXT_PUBLIC_RAINFOREST_URL` resta
   `https://www.italianrainforest.org`); serve un nuovo build (valori letti al build).
6. Release secondo il protocollo (`docs/release/AUTO_DEPLOY_PROTOCOL.md`): worktree pulito, preflight, `--prod
   --skip-domain`, smoke del candidato, promote.
7. Smoke test su https://www.rainmakers.it/it e /en: header `frame-src` con l'origine IRF, popup → mappa caricata, link
   "Apri la mappa completa" 200, nessuna richiesta IRF prima del clic, nessun cookie; rollback = `vercel promote` della
   deployment precedente o `NEXT_PUBLIC_RAINFOREST_EMBED=off` + redeploy.

## 7. Nota per il progetto / l'agente Italian Rainforest

> Da Rainmakers (rainmakers-web), 2026-12-17. Abbiamo letto `docs/embed.md` e `docs/embed-rainmakers-handoff.md`.
> Rainmakers continua a usare `https://www.italianrainforest.org/<it|en>/embed/map` senza parametri, iframe
> `width="100%"`, 640 px (760 px sotto 768 px finché resta l'embed attuale), `loading="lazy"`, e da ora
> `allow="clipboard-write; fullscreen"`. Non ristilizziamo né ricostruiamo la mappa; il fallback (link "Apri la mappa
> completa" + avviso dopo 12 s senza `load`) è fuori dall'iframe. Vi chiediamo:
> 1. mantenere stabili URL, `frame-ancestors *` (o almeno www.rainmakers.it e rainmakers-preview.vercel.app) su
>    `/embed/*`, l'assenza di cookie/storage/analytics e di richieste a terzi;
> 2. avvisarci quando il redesign è in Production IRF (oggi `work/embed` non è pubblicato), così adeguiamo l'altezza
>    mobile a `min(620px, 70dvh)` e decidiamo con il proprietario su `theme=dark`;
> 3. facoltativo: un `postMessage` `{ type: 'irf-embed:ready' }` a `window.parent` dopo il primo render dei dati, per
>    distinguere un caricamento riuscito da una pagina di errore;
> 4. nascondere "trova la mia posizione" nell'embed (geolocation non concessa né da voi né da noi);
> 5. mantenere l'embed utilizzabile con un iframe largo 324 px (la nostra larghezza utile su un telefono da 390 px).


## Aggiornamento 2026-12-17 (sera) — risposta della sessione Italian Rainforest

- Il nuovo embed è nella Preview IRF, in attesa dell'approvazione visiva; www invariato.
- **Accettato:** l'embed invierà `postMessage({ type: 'irf-embed-ready' })` al genitore, senza dati. Rainmakers lo ascolta già (`RainforestMap.tsx`, controllo `event.origin` = origine dell'embed), in modo tollerante: finché www non lo invia vale l'evento `load`.
- **Nessuna modifica necessaria:** il pulsante a mirino è "reimposta vista" (Italia intera), non usa la geolocalizzazione.
- Altezza mobile: resta 760 px finché il redesign non è su www, poi `min(620px, 70dvh)`.
- UTM: prefisso `rm_` adottato come proposta nel file canonico (Meta-Marketing-Automation `docs/UTM-STANDARD.md`, commit b3d4b43), in attesa di conferma del titolare.

## Aggiornamento 2026-12-21 — redesign su www, adattamento Rainmakers (solo Preview)

- Il nuovo embed è in Production su www.italianrainforest.org (registro IRF: rilascio del 18/12, commit con il segnale di pronto incluso).
- Verifica sulla Preview Rainmakers (Playwright, Chrome): il messaggio `irf-embed-ready` arriva da `https://www.italianrainforest.org` in 0,5–1,6 s dall'apertura del popup su desktop, tablet e mobile; stato `loaded`, nessuno scroll orizzontale.
- Prima della modifica, a 390×844 l'iframe era 324×760 in un popup di 760 px: il link "apri la mappa completa" restava fuori vista.
- Applicata l'altezza concordata sotto 768 px: `min(620px, 70dvh)` (`app/globals.css`). I browser senza `dvh` scartano la regola e restano a 640 px.
- Production Rainmakers: mappa sempre spenta (validazione legale D12 + approvazione finale).
