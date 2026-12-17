# UTM — adozione dello standard condiviso (lato Rainmakers)

Stato: **adozione proposta** (2026-12-17), nulla è ancora applicato. Lo standard condiviso Rainmakers · Italian
Rainforest · Meta-Marketing-Automation ha **una sola fonte**:
`C:\Users\charl\Meta-Marketing-Automation\docs\UTM-STANDARD.md` (repo locale MMA, commit `6386b53`, "PROPOSTA, non
ancora applicata"). Questo file **non** è un secondo standard: non ne copia la tabella, la cita. Contiene solo ciò che
serve a Rainmakers per adottarlo — inventario del sito, differenze, cosa cambia e dove, esigenze non coperte (da
proporre al file canonico, non da applicare qui) — e la raccomandazione `rm_` / `rmk_`. Se il file canonico cambia,
vale il file canonico.

Inventario in sola lettura su: `rainmakers-web` (`preview/rainmakers`), Italian Rainforest (`ItalianRainforest.it` @
`9503885`), MMA (`master` @ `6386b53`, pacchetto Rainmakers sul branch locale `brand/rainmakers-package`). Niente qui
autorizza Pixel, Conversions API, campagne, invii Brevo o scritture su Meta.

## 1. Cosa adotta Rainmakers (riassunto del canonico)

- `utm_source` = piattaforma, mai lo strumento: `facebook` (anche per annunci Meta su più posizionamenti), `instagram`,
  `linkedin`, `x`, `tiktok`, `whatsapp`, `newsletter`, `partner-<nome>`. **Non** `meta`, **non** `brevo`.
- `utm_medium`: `social`, `paid-social`, `email`, `messaging`, `referral`.
- `utm_campaign`: prefisso del brand + tema (per Rainmakers vedi §2 sul prefisso). Esempio canonico Rainmakers:
  `rmk_2027-01-gocce-lancio`; annunci Meta: slug del nome della campagna (`irf_awareness_lancio_mappa_it`).
- `utm_content`: `<variante>_<formato>`, es. `v1_1x1`, `a_4x5`.
- Minuscole, cifre, `-` e `_`; mai dati personali.

## 2. Raccomandazione: prefisso `rm_` (non `rmk_`)

Raccomando **`rm_`**, per un solo motivo pratico e uno di coerenza:

1. Il motore di MMA ricava `utm_campaign` dal nome della campagna Meta con `slugify`
   (`src/manage/naming.ts:48`) e il prefisso del nome è `namePrefix: "RM"` (`config/brands/rainmakers/brand.json:4`):
   `RM | Traffic | Gocce | IT` → `rm_traffic_gocce_it`. Con `rmk_` servirebbe un'eccezione nel builder (o rinominare
   tutte le campagne in `RMK | …`, in contrasto con il pacchetto e con `parseName`), cioè due prefissi per lo stesso
   brand: proprio il doppione da evitare. Per IRF il problema non esiste (`IRF` → `irf_`).
2. Tutto il resto di Rainmakers usa già `RM`/`rm`: naming Meta del pacchetto (`RM | …`), attributi Brevo `RM_*`,
   chiave di sessione `rm_utm`, skill `rm-*`.

`rmk_` non dà vantaggi tecnici (nessuna collisione: l'altro prefisso è `irf_` e l'eccezione storica è
`rainforest_radar_`). Se l'owner preferisce `rmk_`, va cambiato anche `namePrefix` o aggiunta una mappatura esplicita in
MMA — decisione da prendere nel file canonico, non qui.

## 3. Differenze tra il piano del sito e il canonico

Fonte attuale sul sito: `docs/marketing/ANALYTICS_TRACKING_PLAN.md:50-59`.

| Aspetto | Sito oggi | Canonico | Cosa cambia per Rainmakers |
|---|---|---|---|
| `utm_source` | `linkedin`, `facebook`, `instagram`, `newsletter`, **`brevo`**, `partner-<nome>` | senza `brevo` (strumento) | togliere `brevo`; le e-mail usano `newsletter` |
| `utm_medium` | `social`, `paid-social`, `email`, `referral` | + `messaging` | nessun conflitto; `messaging` se si usa WhatsApp |
| `utm_campaign` | `<aaaa-mm>-<tema>` senza prefisso (`2027-01-gocce-lancio`) | prefisso brand + `_` (`rmk_2027-01-gocce-lancio`) | aggiungere il prefisso (`rm_2027-01-gocce-lancio` con la raccomandazione §2); paid = slug del nome Meta |
| `utm_content` | "variante del post o della creatività", formato libero | `<variante>_<formato>` | `v1_1x1`, non `v1-1x1` |
| Separatore | trattino ovunque | `-` e `_` ammessi; `_` dopo il prefisso | solo il prefisso usa `_`; il resto può restare a trattino |

Source e medium coincidono già (salvo `brevo`): le differenze reali sono **prefisso**, **separatore dopo il prefisso** e
**`brevo`**.

## 4. Link Rainmakers già distribuiti con la vecchia convenzione

Verifica del 2026-12-17: **nessun link distribuito si rompe.**

| Dove | Risultato |
|---|---|
| Uscite Gocce di Innovazione (`content/news/articles.json`) | file vuoto (`[]`): nessuna uscita preparata né inviata |
| Generatore campagne Gocce (`scripts/editorial/gdi-issue.ts:103-104`) | i link "Leggi sul sito" non hanno UTM |
| Contenuti del sito (`content/`, `public/`, archivio WordPress) | nessun `utm_` |
| Storia git di `content/`, `public/`, `scripts/` | nessun link con `utm_source=` (l'unico commit trovato tocca `scripts/legacy/test-crm.ts`, fixture di test) |
| Template Brevo (backup del 2026-12-17 11:49 nello scratchpad: template 5, 6, 7, 8, 9, 18) | nessun `utm_`; link solo a `{{ unsubscribe }}`, `{{ params.DOIurl_* }}`, `#top` |
| Codice che legge gli UTM (`lib/crm/client-source.ts`, `lib/options.ts:11`, `lib/validation.ts`) | accetta qualsiasi valore fino a 200 caratteri: il cambio di convenzione non richiede modifiche al codice |

Da verificare fuori dal repo (non visibile da qui): post già pubblicati da Matteo su LinkedIn / Facebook / Metricool con
i link del §4 del tracking plan. Se esistono, restano validi (il sito li registra comunque); cambierebbe solo il
raggruppamento nei report (campagna senza prefisso).

Segnalazione a margine, non UTM: nel backup del **template Brevo 5** (benvenuto Gocce) c'è un link a
`https://rainmakers-preview-rainmakers3.vercel.app/it` (alias legacy della Preview) invece di `https://www.rainmakers.it`.
Da controllare sul template vivo prima di qualsiasi invio reale (Brevo è un gate: nessuna modifica fatta).

## 5. Esigenze Rainmakers non coperte dal canonico (da proporre a chi lo mantiene)

Proposte, non regole: entrano in vigore solo se aggiunte a `Meta-Marketing-Automation/docs/UTM-STANDARD.md`.

1. **Gocce di Innovazione**: `utm_source=newsletter&utm_medium=email&utm_campaign=rm_<aaaa-mm>-gocce` (dall'id
   `gdi-YYYY-MM`), `utm_content` = posizione del link (`articolo-1`, `cta`). In Brevo lasciare **spento** il
   tracciamento Google Analytics automatico della campagna (aggiungerebbe un secondo `utm_campaign`).
2. **Cross-promozione RM ↔ IRF**: il prefisso è il brand che possiede l'iniziativa, non il sito di destinazione (una
   Gocce che porta alla mappa IRF resta `rm_…`). Link permanenti di sito: `utm_source=rainmakers` /
   `italianrainforest`, `utm_medium=referral`, `utm_campaign=rm_sito` / `irf_sito`, `utm_content` = `data-location`.
3. **QR / offline**: un medium dedicato (proposta `offline`, in GA4 finisce in "Unassigned" ma è filtrabile), source =
   evento o materiale.
4. **E-mail automatiche** (benvenuto, conferme): `newsletter` o una source dedicata; da decidere.
5. **Link mai tracciati**: conferma double opt-in e disiscrizione (link firmati), `/api/*`, `src` dell'iframe della
   mappa IRF (`content/shared.ts:126`, `embedUrl`), link interni del sito.
6. **Lunghezza massima**: il canonico non la fissa; IRF valida `^[a-z0-9][a-z0-9_-]{0,59}$` (`src/lib/shortlinks.ts:61`),
   MMA `^[a-z0-9_\-.]{1,100}$` (`src/manage/utm.ts:6`, ammette il punto). Proposta: la regex IRF per tutti.

## 6. Cosa cambia e dove (dopo l'approvazione del canonico)

| # | Progetto | File / riga | Modifica | Gate |
|---|---|---|---|---|
| R1 | Rainmakers | `docs/marketing/ANALYTICS_TRACKING_PLAN.md:50-59` | sostituire gli elenchi con il rimando al canonico e a questo file | doc |
| R2 | Rainmakers | `scripts/editorial/gdi-issue.ts:103-104` | aggiungere gli UTM Gocce (§5.1) ai link "Leggi sul sito" | codice; gli invii restano dietro approvazione |
| R3 | Rainmakers | `content/shared.ts:122-124` (`urlFor`, `sectionUrl`; non `embedUrl`) | UTM di cross-promozione (§5.2) | dopo l'ok della sessione IRF (cambia i dati GA4 di IRF) |
| R4 | Rainmakers | `components/LeadForm.tsx:77-82`, `components/ReviewForm.tsx:41-46` | usare `visitUtm()` (oggi leggono solo l'URL corrente, perdono gli UTM dopo una navigazione) | moduli e recensioni sono gate |
| R5 | Rainmakers | `app/api/newsletter/route.ts:35`, `lib/pipeline/newsletter.ts:160-170` | salvare gli UTM delle iscrizioni Gocce (oggi inviati dal client e scartati) — senza, il "costo per iscrizione confermata" del pacchetto non è calcolabile | migrazione Supabase (gate) |
| M1 | MMA (agente MMA) | `config/brands/{rainmakers,irf}/brand.json:23-26`, `src/manage/plan-markdown.ts:40` | già nel canonico: `meta` → `facebook`, `paid_social` → `paid-social` | agente MMA |
| M2 | MMA, pacchetto Rainmakers (branch locale `brand/rainmakers-package`) | `brand-package.json:200-209,233-234`; `BRAND_PACKAGE.md:125-138`; `tests/rainmakers-brand-package.test.ts:10-11,35-43` | citare il canonico e `brand.json` invece di ripetere i valori; prefisso nella campagna; `v1_1x1`; il test non può più imporre `^[a-z0-9-]+$` né `^\d{4}-\d{2}-` | sessione Rainmakers / agente MMA; locale, nessun push |
| I1 | IRF (sessione IRF) | `src/lib/site.ts:21` (link verso rainmakers.it) | eventuale UTM di cross-promozione (§5.2) | sessione IRF |

Differenze che restano (necessarie): `rainforest_radar_<AAMM>` di IRF (link distribuiti e bloccati); chiavi di sessione
`rm_utm` / `irf_utm` (domini diversi); `irf_utm_*` nel dataLayer (solo IRF ha GTM/GA4); short link `/r/` solo IRF;
IRF tiene una colonna `UTM` su Airtable di staging, Rainmakers non porta mai gli UTM su Airtable; Rainmakers salva
l'**ultimo** tocco della sessione (`lib/crm/client-source.ts`), IRF il **primo** (`src/lib/analytics.ts:113-118`) —
irrilevante finché non si confrontano i due brand nello stesso report (decisione aperta).

## 7. Regole contro i duplicati

- **Configurazione**: una sola fonte della convenzione (il file canonico MMA); i valori di default per il paid stanno
  solo in `brand.json` di MMA; i link si generano solo con il generatore del loro canale (annunci → MMA
  `buildUtmUrl`; RADAR e short link → script IRF; Gocce → `gdi-issue.ts`). Niente "Parametri URL" in Ads Manager. Un solo
  progetto Meta e un solo AI Campaign Studio (MMA): nessuna copia in `rainmakers-web`.
- **Contatti**: Brevo è un account condiviso con IRF; Rainmakers scrive solo `FIRSTNAME`, `LASTNAME` e `RM_*`
  (`BREVO_RM_ATTRIBUTES=1`), mai `SUPABASE_ID` / `SOURCE_FORM` o attributi IRF; nessun attributo UTM su Brevo (gli UTM
  restano in Supabase); lista 6 solo Rainmakers, liste 7 e 14 solo IRF; gli UTM di Rainmakers non vanno mai su Airtable;
  MMA riceve solo conteggi aggregati per `utm_campaign`, mai contatti.
- **Tracking**: oggi niente Pixel, Conversions API, Lead Ads o tag pubblicitari; si salvano solo `utm_*` (non `fbclid`,
  `gclid`).

## 8. Nota per l'agente Meta-Marketing-Automation (da incollare)

```text
UTM, sessione Rainmakers (2026-12-17). Adottiamo docs/UTM-STANDARD.md di MMA (6386b53) come unica fonte; rainmakers-web
docs/marketing/UTM_STANDARD.md ne è solo l'adozione lato sito (nessun secondo standard). Nessun push, nessuna
scrittura Meta, nessun Pixel/CAPI. Il file canonico non è stato toccato.

Da decidere nel canonico:
1. Prefisso Rainmakers: proponiamo rm_ invece di rmk_, perché slugify("RM | Traffic | Gocce | IT") con namePrefix "RM"
   (brand.json:4) dà già rm_traffic_gocce_it; rmk_ richiederebbe un'eccezione nel builder o il rename RM -> RMK.
2. Integrazioni proposte (rainmakers-web UTM_STANDARD.md §5): Gocce (newsletter/email/rm_<aaaa-mm>-gocce), cross-promo
   RM <-> IRF (source rainmakers / italianrainforest, medium referral, prefisso = brand proprietario), QR (medium
   offline), link mai tracciati (DOI, disiscrizione, iframe embed), regex comune ^[a-z0-9][a-z0-9_-]{0,59}$
   (src/manage/utm.ts:6 oggi ammette il punto e 100 caratteri).

Pacchetto Rainmakers (branch locale brand/rainmakers-package, NON fare push), dopo la decisione:
- brand-package.json:200-209 advertising.utm: togliere gli elenchi copiati dal sito, citare docs/UTM-STANDARD.md e
  brand.json defaultUtm; esempio
  https://www.rainmakers.it/it?utm_source=facebook&utm_medium=paid-social&utm_campaign=rm_traffic_gocce_it&utm_content=v1_1x1#newsletter
  (rm_ o rmk_ secondo la decisione); togliere "conflictWithBrandJson", "paidMetaDefault", "organicDefault".
- brand-package.json:233-234 decisionsPending: allineamento UTM risolto dal canonico; resta aperto solo il prefisso.
- BRAND_PACKAGE.md §8 (r. 125-138): 3 righe di rimando al canonico + esempio.
- tests/rainmakers-brand-package.test.ts:10-11 e 35-43: non più ^[a-z0-9-]+$ e ^\d{4}-\d{2}-; verificare
  medium = brand.defaultUtm.utm_medium e campagna = slugify del nome d'esempio.
- KPI "costo per iscrizione confermata": oggi il sito non salva gli UTM delle iscrizioni Gocce (serve una migrazione
  Supabase, gate): segnarlo come non ancora calcolabile.
Nessun link Rainmakers già distribuito usa la vecchia convenzione: il cambio non rompe nulla.
```

## 9. Decisioni aperte

1. Prefisso Rainmakers `rm_` (raccomandato) o `rmk_` — nel file canonico.
2. Integrazioni §5 (Gocce, cross-promozione, QR, e-mail automatiche, regex comune) — nel file canonico.
3. Primo o ultimo tocco nella sessione (oggi Rainmakers ultimo, IRF primo).
4. UTM sui link permanenti RM ↔ IRF (R3, I1): serve l'ok delle due sessioni.
5. UTM delle iscrizioni Gocce (R5): migrazione Supabase, gate.
6. Link al Preview nel template Brevo 5 (§4): verificare sul template vivo.
