# Italian Rainforest on the Rainmakers site — map embed, figures, Production checklist

Status 2026-12-10. RAINMAKERS OS (Airtable, table `tblrIdWOLLeGADUuP`) is the master; Italian Rainforest is its public
projection. The Rainmakers site shows the Italian Rainforest figures and map, never its own variant of them.

## 1. Figures (Giveback card "Italian Rainforest")

- `lib/kpi/rainmakers-os.ts` reads 4 fields of the master view (COMPANY NAME, MAIN TYPE, REGION, STATUS), GET only.
- Perimeter: `lib/kpi/taxonomy.ts`, the same rules as Italian Rainforest (`src/lib/data/taxonomy.ts`, `normalize.ts`,
  `shape-record.mjs` of that project):
  - 21 public MAIN TYPEs (official English names, the same on the IT and EN pages), EVENTS / PRIZES AND AWARDS included;
  - left out: STARTUP / STARTUPS, TO VERIFY / ABROAD, values not in the taxonomy (reported), STATUS INACTIVE / INATTIVO /
    NON ATTIVO / CLOSED; duplicate names counted once (Italian Rainforest name key).
- Figures computed on every refresh (no hard-coded value): publishable total, based in Italy (REGION = an Italian region
  or Italy), international (REGION = a country), without REGION, per type, per region, per country. The dated snapshot in
  `content/shared.ts` is only the fallback when Airtable cannot be read (never zeros).
- New rows are counted with no code change, for example the Agenda 2027 events once they are in the master with MAIN TYPE
  EVENTS / PRIZES AND AWARDS and their country in REGION.
- Checks: `npm run -s kpi:audit` (read-only; exit 1 on a new MAIN TYPE choice or value, an unknown STATUS, a REGION read
  neither as a region nor as a country). `npm run test:kpi` pins the 21 types and the rules.
- When the owner changes the taxonomy: update `lib/kpi/taxonomy.ts` here AND `src/lib/data/taxonomy.ts` in Italian
  Rainforest in the same change.

| Read of 2026-12-10 | Before (rules up to 2026-12-09) | After |
|---|---|---|
| Organisations mapped | 1,776 (656 STARTUPS counted) | **1,121** (= Italian Rainforest map) |
| Based in Italy | 1,627 | **1,009** |
| International | — | 26 |
| Without REGION | — | 86 |

## 2. Map embed

- Where: popup of the "Italian Rainforest" card (Track record → Giveback). The iframe is mounted only when the popup is
  open: nothing is loaded from Italian Rainforest before. Component `components/visuals/RainforestMap.tsx`.
- Code: the official embed (iframe, `loading="lazy"`, `allow="clipboard-write"`, title "Mappa Italian Rainforest" /
  "Italian Rainforest map"), language of the page (`/it/embed/map`, `/en/embed/map`). Height 640 px, min(620px, 70dvh) under 768 px (since the redesigned embed went live on www, 2026-12-18; 760 px before)
  (the Italian Rainforest toolbar takes about half of a 640 px frame on phones). Wide popup (up to 1,080 px).
- Fallback link under the map: "Apri la mappa completa su Italian Rainforest" → `<origin>/<locale>#map` (new tab).
- CSP (`next.config.ts`): `frame-src` allows only YouTube nocookie, the Italian Rainforest Preview, its official domain and
  the origin set in `NEXT_PUBLIC_RAINFOREST_URL`.

## 3. URLs and embed switch (B3, 2026-12-16)

`content/shared.ts` → `rainforest` (`url`, `urlFor`, `sectionUrl`, `embedUrl`, `embedEnabled`): every link (card, FAQ, form
success, JSON-LD Dataset) and the map. Rules in `lib/rainforest-config.ts`, resolved at build time by `next.config.ts`
(also the CSP `frame-src`): **a change of these variables needs a redeploy**.

| Variable | Production default | Preview / local default | Values |
|---|---|---|---|
| `NEXT_PUBLIC_RAINFOREST_URL` (origin, https) | `https://www.italianrainforest.org` | `https://italianrainforest-preview.vercel.app` | any https origin; in Production a `*.vercel.app` origin is refused |
| `NEXT_PUBLIC_RAINFOREST_EMBED` | **off** (no map section, nothing framed) | on | `on` / `off` |

- Embed off: the Italian Rainforest popup shows logo, summary, project text and "Visita il sito" — no map block, no
  iframe, no request to Italian Rainforest; the CSP frames only YouTube.
- Production never frames or links a vercel.app URL (Preview or deployment URL), even if configured.
- Activation after the authorised Italian Rainforest go-live: set `NEXT_PUBLIC_RAINFOREST_EMBED=on` for Production
  (the official origin is already the default), redeploy, smoke-test the popup (section 4, step 2–3).
- Tests: `npm run test:kpi` ("Italian Rainforest switch" cases).

## 4. Production checklist (each step needs approval)

**Status 2026-12-17:**
- Step 1 is done on the Italian Rainforest side: www.italianrainforest.org is on Vercel, the apex redirects with 308.
- Step 2 is verified: `/it/embed/map` and `/en/embed/map` answer 200 with `frame-ancestors *`. Every request goes to
  www.italianrainforest.org only, with no cookies and no localStorage. Google Consent Mode defaults are all "denied"
  and no GTM is loaded. About 1 MB; no horizontal scroll at 390 px. The embed pages are noindex, as expected for
  embeds.
- Preview now uses the official origin: `NEXT_PUBLIC_RAINFOREST_URL=https://www.italianrainforest.org` and
  `NEXT_PUBLIC_RAINFOREST_EMBED=on` (Preview env).
- Production is prepared but stays off: `NEXT_PUBLIC_RAINFOREST_URL` is the official origin and
  `NEXT_PUBLIC_RAINFOREST_EMBED=off`.
- Step 3 = set the Production value to `on` and run a release (worktree, preflight, `--skip-domain`, smoke, promote),
  only after the final authorisation.

1. Italian Rainforest: connect `www.italianrainforest.org` (and the apex redirect) to its Vercel project; today the domain
   points to another server (217.64.195.223, nginx: 403 on `/`, 404 on `/it/embed/map`).
2. Check: `https://www.italianrainforest.org/it/embed/map` and `/en/embed/map` → 200, `Content-Security-Policy:
   frame-ancestors *`, map, filters, list and detail working; the credit link of the embed answers 200.
3. Rainmakers: set `NEXT_PUBLIC_RAINFOREST_EMBED=on` for Production (origin: official domain by default), redeploy,
   check the popup and the links (Production never points to a vercel.app URL).
4. Italian Rainforest Production must not be noindex; the Preview stays noindex.
5. Figures: `npm run -s kpi:audit` clean; the card shows the same total as the Italian Rainforest map.
6. Privacy / cookie policy: the map is third-party content loaded only on opening the popup; Italian Rainforest sets no
   analytics on embeds (to re-check at launch).

## 5. Known limits (Italian Rainforest side, not changed here)

- The "locate me" button of the map cannot work in an iframe without `allow="geolocation"` (not granted by the official
  code): hide it in the embed, or keep it and accept the error.
- In the embed the page scrolls inside the frame (map height `calc(100dvh - 230px)`); on phones the download buttons wrap.
- The embed credit link points to the official domain (404 until step 1).
