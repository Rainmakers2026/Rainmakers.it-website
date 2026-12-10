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
  "Italian Rainforest map"), language of the page (`/it/embed/map`, `/en/embed/map`). Height 640 px, 760 px under 768 px
  (the Italian Rainforest toolbar takes about half of a 640 px frame on phones). Wide popup (up to 1,080 px).
- Fallback link under the map: "Apri la mappa completa su Italian Rainforest" → `<origin>/<locale>#map` (new tab).
- CSP (`next.config.ts`): `frame-src` allows only YouTube nocookie, the Italian Rainforest Preview, its official domain and
  the origin set in `NEXT_PUBLIC_RAINFOREST_URL`.

## 3. URLs: one setting

`content/shared.ts` → `rainforest` (`url`, `urlFor`, `sectionUrl`, `embedUrl`): every link (card, FAQ, form success,
JSON-LD Dataset) and the map.

| Variable | Default | Production |
|---|---|---|
| `NEXT_PUBLIC_RAINFOREST_URL` (origin, https) | `https://italianrainforest-preview.vercel.app` | `https://www.italianrainforest.org`, **only after** the checklist below |

The previous Leaflet app is no longer referenced (test in `scripts/test-kpi.ts`).

## 4. Production checklist (each step needs approval)

1. Italian Rainforest: connect `www.italianrainforest.org` (and the apex redirect) to its Vercel project; today the domain
   points to another server (217.64.195.223, nginx: 403 on `/`, 404 on `/it/embed/map`).
2. Check: `https://www.italianrainforest.org/it/embed/map` and `/en/embed/map` → 200, `Content-Security-Policy:
   frame-ancestors *`, map, filters, list and detail working; the credit link of the embed answers 200.
3. Rainmakers: set `NEXT_PUBLIC_RAINFOREST_URL=https://www.italianrainforest.org` for Production (and Preview if wanted),
   rebuild, check the popup and the links (they must not point to the Preview, which is noindex).
4. Italian Rainforest Production must not be noindex; the Preview stays noindex.
5. Figures: `npm run -s kpi:audit` clean; the card shows the same total as the Italian Rainforest map.
6. Privacy / cookie policy: the map is third-party content loaded only on opening the popup; Italian Rainforest sets no
   analytics on embeds (to re-check at launch).

## 5. Known limits (Italian Rainforest side, not changed here)

- The "locate me" button of the map cannot work in an iframe without `allow="geolocation"` (not granted by the official
  code): hide it in the embed, or keep it and accept the error.
- In the embed the page scrolls inside the frame (map height `calc(100dvh - 230px)`); on phones the download buttons wrap.
- The embed credit link points to the official domain (404 until step 1).
