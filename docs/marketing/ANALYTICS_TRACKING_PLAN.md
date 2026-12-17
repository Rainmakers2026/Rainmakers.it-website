# Rainmakers.it — piano tecnico analytics, conversioni e campagne

Stato 2026-12-17. **Nulla di quanto segue è installato**: oggi il sito usa solo Vercel Web Analytics (senza cookie).
Ogni tag di terze parti richiede prima il parere legale (dossier `docs/legal/DOSSIER_LEGALE_2026-12-17.md`, Q1 e Q7) e
l'approvazione del team. Nessuna campagna, nessuna spesa.

## 1. Architettura proposta

```
pagina → lib/analytics.ts track(event) ─┬─ Vercel Web Analytics (già attivo, senza cookie)
                                        └─ window.dataLayer.push({event,…})  (già attivo, oggi nessuno lo legge)
                                               │
                          [dopo consenso]  Google Tag Manager (1 container web)
                                               ├─ GA4 (Consent Mode v2, analytics_storage)
                                               └─ Meta Pixel (solo con ad_storage / marketing = granted)
```

- Il sito invia già **24 eventi** stabili (`lib/analytics.ts`, tabella §3) a `dataLayer`: GTM li riceve senza modifiche
  al codice delle sezioni.
- Da sviluppare (circa 1 giorno, **dopo l'approvazione legale**):
  - banner di consenso proprio (nessun CMP esterno), con "Accetta", "Rifiuta" e "Preferenze" allo stesso livello;
  - impostazioni predefinite di Consent Mode v2 tutte `denied` prima di GTM;
  - GTM caricato solo dopo il consenso, oppure in modalità Consent Mode avanzata (decisione legale);
  - CSP aggiornata solo per i domini necessari: `www.googletagmanager.com`, `*.google-analytics.com`,
    `connect.facebook.net`, `www.facebook.com`;
  - link "Preferenze cookie" nel footer per cambiare o revocare la scelta;
  - aggiornamento della cookie policy.
- Variabile prevista: `NEXT_PUBLIC_GTM_ID` (vuota = nessun tag); il codice resta inerte finché non è impostata.

## 2. Conversioni (KPI)

| Conversione | Evento | Quando |
|---|---|---|
| Richiesta inviata (4 moduli) | `join_application_submit` (proprietà `form`) | risposta OK dell'API (non al clic) |
| Iscrizione Gocce | `newsletter_signup` | richiesta accettata (la conferma double opt-in è una seconda tappa, misurata in Brevo) |
| Contatto e-mail (fallback attuale) | `contact_cta_click` | clic su un mailto |
| Interesse Italian Rainforest | `rainforest_cta_click` | apertura mappa o link |
| Video fondatore | `video_play` | clic sull'anteprima |

Gli eventi non contengono mai dati personali (nome, e-mail): vincolo già scritto in `lib/analytics.ts`.

## 3. Catalogo eventi esistente

`page_view`, `language_switch`, `hero_cta_click`, `rainforest_cta_click`, `community_cta_click`, `contact_cta_click`,
`review_cta_click`, `review_submit`, `lead_form_start`, `lead_form_submit`, `lead_form_error`, `whatsapp_click`,
`faq_open`, `scroll_depth`, `tribe_card_expand`, `advisory_card_expand`, `giveback_card_expand`, `service_expand`,
`explorer_filter`, `video_play`, `founder_portfolio_open`, `join_application_submit`, `community_request`,
`newsletter_signup`.

## 4. UTM

- Le richieste salvano già i parametri UTM della visita (colonna `form_payload`) per attribuire la fonte nel CRM.
- Convenzione (minuscole, trattino):
  - `utm_source`: `linkedin` | `facebook` | `instagram` | `newsletter` | `brevo` | `partner-<nome>`
  - `utm_medium`: `social` | `paid-social` | `email` | `referral`
  - `utm_campaign`: `<aaaa-mm>-<tema>`, ad esempio `2027-01-gocce-lancio`
  - `utm_content`: variante del post o della creatività
- Esempio: `https://www.rainmakers.it/it?utm_source=linkedin&utm_medium=social&utm_campaign=2027-01-gocce-lancio`
- I link nelle e-mail Gocce e nei post di Metricool usano sempre questa convenzione.

## 5. Istruzioni per Matteo (account esterni — nessuna spesa, nessuna pubblicazione)

1. **GA4** (https://analytics.google.com):
   - crea la proprietà "Rainmakers.it", fuso orario Europa/Roma, valuta EUR;
   - crea lo stream web `https://www.rainmakers.it`;
   - annota il Measurement ID `G-…`;
   - in Amministrazione: conservazione dati 14 mesi, Google Signals **off**, condivisione dati **off**.
2. **GTM** (https://tagmanager.google.com):
   - crea il container web "www.rainmakers.it" e annota l'ID `GTM-…`;
   - **non pubblicare** nessuna versione;
   - aggiungi Charlotte come amministratore.
3. **Meta** (https://business.facebook.com):
   - in Events Manager crea il dataset/Pixel "Rainmakers.it" e annota l'ID;
   - **non** installarlo, **non** creare campagne;
   - verifica il dominio rainmakers.it con il metodo **meta tag**: comunica il valore al team, che lo aggiunge al sito
     (nessuna modifica DNS).
4. **Metricool** (https://app.metricool.com): collega le pagine LinkedIn e Facebook di Rainmakers in sola lettura e
   pubblicazione; usa i link UTM del §4.
5. Manda a Claude o al team i tre ID (G-, GTM-, Pixel): non sono segreti, ma l'installazione avviene solo dopo il via
   libera legale.

Tempo: circa 45 minuti.

## 6. Dashboard KPI

- Oggi: Vercel Analytics (visite, pagine, referrer, paesi), nel pannello Vercel → progetto → Analytics.
- Dopo GA4: rapporto "Conversioni" con le 5 conversioni del §2. Il CRM (Airtable) resta la fonte per le richieste
  effettive, perché GA4 perde chi rifiuta i cookie.
- Newsletter: Brevo → Campagne (aperture, clic, disiscrizioni) e lista 6 (iscritti confermati).
