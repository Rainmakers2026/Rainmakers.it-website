# Rainmakers.it — dossier legale consolidato (privacy, cookie, consensi)

Versione consolidata del 2026-12-17, per il referente legale / DPO. Sostituisce la versione precedente dello stesso
file. **Nessuna validazione legale è presunta**: il documento descrive lo stato tecnico verificato, il testo oggi in
bozza e le sole decisioni che restano al legale. Le risposte vanno nella tabella del §15.

Convenzioni:

- **VERIFICATO** — fatto controllato nel codice, nella configurazione o su una fonte pubblica (fonte e data indicate).
- **⚠ DA CONFERMARE (legale)** — unica categoria che richiede una decisione o conferma del legale. Ogni voce riporta il
  valore proposto e la sua fonte. Sono elencate tutte insieme nel §1.

File del sito: `content/it/legal.ts`, `content/en/legal.ts` (testi IT/EN allineati, fonti nei commenti),
`components/LegalPage.tsx` (layout), `components/PhText.tsx` + `content/governance.ts` (`PENDING_LEGAL`).

---

## 1. Riepilogo: cosa serve dal legale (solo queste voci)

| # | Voce | Valore proposto / oggi in bozza | Fonte |
|---|---|---|---|
| A | Titolare del trattamento | **RAINMAKERS S.R.L., Via Emilio Motta 17, 20144 Milano (MI) — P.IVA 07342210965, REA MI-1952143** (già pubblicato nella bozza). Da confermare: (1) che il titolare dei dati del sito sia Rainmakers S.R.L.; (2) che Via Emilio Motta 17 sia la **sede legale** (nuvolab.com indica ancora "Rainmakers s.r.l. a Socio Unico, via Carducci 8, 20123 Milano"); (3) se aggiungere "a Socio Unico" | `content/shared.ts` `company` (team, 2026-11-30) e `facts.headquarters` (team, 2026-12-14); footer di https://nuvolab.com/ (letto il 2026-12-17) |
| B | Contatto privacy / DPO | **info@rainmakers.it** (già pubblicato). Confermare o indicare un indirizzo dedicato; indicare se esiste un DPO | `facts.contactEmail` (PRD §12) |
| C | Tempi di conservazione (§12) | Pubblicato: testo provvisorio "In fase di definizione: per informazioni scrivi a info@rainmakers.it". Proposta tecnica nel §12 | proposta del team, nessuna decisione |
| D | Garanzie per i trasferimenti extra-UE (§11) | Pubblicato: testo provvisorio. Proposta: DPA dei fornitori + EU-U.S. Data Privacy Framework / SCC; regione del progetto Supabase da leggere nel pannello | §11 |
| E | Data e versione del testo | Pubblicato: "Ultimo aggiornamento: 17 dicembre 2026" (data della revisione della bozza). Alla validazione: data della validazione, versione `2026-12-v1` | — |
| Q1–Q8 | Domande puntuali | §14 | — |

Alla ricezione delle risposte: aggiornare `content/it/legal.ts` e `content/en/legal.ts`, sostituire le voci
`PENDING_LEGAL`, togliere il banner BOZZA (`draftNotice`) e far salire `CONSENT_VERSION` (oggi `2026-10-v2`) — circa
1 ora di lavoro. **Il banner BOZZA resta finché il legale non valida il testo.**

---

## 2. Stato delle pagine pubbliche (Preview)

/it/privacy, /it/cookie, /en/privacy, /en/cookie — `noindex`, banner "BOZZA"/"DRAFT" visibile.

| | Prima (fino al 2026-12-17) | Ora (bozza consolidata) |
|---|---|---|
| Segnaposto "[CONTENT TO BE PROVIDED]" | 12 nelle informative (6 IT, 6 EN) | **0** |
| Titolare, contatto privacy, data | segnaposto | valori verificati (voci A, B, E) |
| Conservazione, garanzie extra-UE | segnaposto | testo provvisorio con il contatto info@rainmakers.it (voci C, D) |
| Fornitori citati | Supabase, Vercel | + Airtable, Brevo, Google Workspace, YouTube al clic, mappa Italian Rainforest |
| Frase sull'IP "non conservato" | inesatta | corretta: non salvato nel database, trattato per un periodo limitato nei log di hosting |

Scelta sul testo provvisorio: un segnaposto tecnico tra parentesi quadre non informa il lettore; un valore inventato
sarebbe peggio. Il testo "In fase di definizione: per informazioni scrivi a info@rainmakers.it" (EN "Being finalised:
for information write to info@rainmakers.it") dichiara che il dato manca e lascia visibile il canale per chiederlo.
È definito una sola volta (`PENDING_LEGAL` in `content/governance.ts`), resta un segnaposto per gli strumenti
(`npm run check:placeholders` lo elenca, `publishable()` lo esclude) ma `PhText` lo mostra come testo normale, senza
il badge "Da completare" (attributo `data-pending="legal"` per ritrovarlo).

`npm run check:placeholders`: 23 voci prima → 15 dopo (le 12 voci legali diventano 4 voci `PENDING_LEGAL`: C e D in
IT ed EN).

---

## 3. Informativa privacy — contenuto attuale della bozza (IT/EN)

1. **Titolare**: voce A. **Contatto privacy**: voce B.
2. **Dati raccolti**: dati dei moduli (nome, cognome, email, telefono facoltativo, organizzazione, ruolo, sito/LinkedIn,
   informazioni sull'attività, messaggio, PDF facoltativo); newsletter (email, lingua, consenso con data, versione e
   stato, double opt-in); dati tecnici (lingua, UTM, IP non salvato nel database ma trattato nei log di Vercel per un
   periodo limitato); statistiche aggregate Vercel Web Analytics senza cookie.
3. **Finalità e basi giuridiche** (testo invariato, vedi Q2): ricontatto → consenso art. 6.1.a; newsletter → consenso;
   anti-abuso → legittimo interesse art. 6.1.f.
4. **Conservazione**: voce C (provvisorio).
5. **Destinatari**: personale autorizzato; Vercel, Supabase, Airtable, Brevo, Google Workspace come responsabili;
   YouTube al clic; mappa Italian Rainforest; Substack (solo link); regione di hosting (VERIFICATO, §11); garanzie
   extra-UE: voce D (provvisorio); nessuna vendita dei dati.
6. **Diritti**: accesso, rettifica, cancellazione, limitazione, portabilità, opposizione, revoca del consenso,
   disiscrizione dalla newsletter, reclamo al Garante.

## 4. Cookie policy — contenuto attuale della bozza (IT/EN)

VERIFICATO nel codice (2026-12-17):

| Strumento | Tipo | Quando | Durata | Fonte |
|---|---|---|---|---|
| Vercel Web Analytics | nessun cookie, nessun localStorage | ogni visita | — | `app/[locale]/layout.tsx` |
| `rm_utm` | sessionStorage (tecnico) | solo se l'URL contiene parametri UTM | fino alla chiusura della scheda | `lib/crm/client-source.ts` |
| `rm_review` | cookie tecnico, `Secure; SameSite=Lax` | solo personale Rainmakers con `?review=1` | 30 giorni | `components/annotations/ReviewLoader.tsx` |
| Player YouTube | terza parte (youtube-nocookie.com) | solo dopo il clic | regole di Google | `components/YouTubeFacade.tsx` |
| Mappa Italian Rainforest | iframe www.italianrainforest.org | solo all'apertura del popup | nessun cookie (verifica 2026-12-17) | §7 |

Nessun cookie di profilazione o pubblicitario; nessun Google Analytics, Tag Manager, Meta Pixel, Hotjar. Il sito
prepara solo un `window.dataLayer` locale, vuoto, per un eventuale futuro Tag Manager (Q7).

## 5. Consensi

VERIFICATO (`lib/options.ts`, `lib/crm/schema.ts`):

- Moduli di richiesta: casella privacy obbligatoria (`privacy: true`, salvata come `privacy_acknowledged`) e casella
  newsletter **separata, facoltativa, mai preselezionata** (`newsletterOptIn`).
- Testo del consenso: "Ho letto l'informativa privacy e acconsento al trattamento dei miei dati per essere ricontattato
  da Rainmakers." Versione salvata con ogni richiesta: `CONSENT_VERSION = 2026-10-v2`.
- Newsletter: `NEWSLETTER_CONSENT_VERSION = 2026-10-newsletter-v1`, salvata con data.
- Nota: il codice tratta la casella dei moduli come presa visione dell'informativa, mentre l'informativa indica come
  base il consenso (art. 6.1.a) → **Q2**.

## 6. Newsletter "Gocce di Innovazione" e double opt-in

VERIFICATO (`lib/pipeline/newsletter.ts`): stato PENDING (consenso registrato, email di conferma inviata con template
Brevo 18) → SUBSCRIBED solo dopo il clic sul link di conferma (validità 48 ore) → Airtable + lista Brevo 6 + email di
benvenuto (template 5). Ogni email contiene il link di disiscrizione (`/newsletter/unsubscribe`). Invio delle campagne
solo con approvazione esplicita (procedura `npm run news:issue`). Fuori Production le email vanno solo ai destinatari
di test.

## 7. Moduli

VERIFICATO:

| Modulo | Dati | Destinatari |
|---|---|---|
| 4 richieste ("Innova la tua azienda", "Accelera la tua startup", "Giveback", "Lavora con noi") | nome, cognome, email, telefono facoltativo, organizzazione, ruolo, sito/LinkedIn, dati sull'attività (settore, fase, ecc.), messaggio; PDF facoltativo (pitch deck o CV, max 4 MB) o link al documento | Supabase, Airtable (staging), Brevo, notifica interna a info@ (SMTP Brevo, senza allegati) |
| Newsletter | email, nome facoltativo, lingua, consenso | Supabase, Brevo, Airtable |
| Recensioni (disattivato, `POST /api/review` → 404) | nome, ruolo, azienda, testo, consenso alla pubblicazione | Supabase, notifica |

Anti-abuso: campo nascosto (honeypot), tempo minimo di compilazione, limite in memoria per IP (non salvato) e regola
firewall Vercel (10 POST/minuto per IP). Nessun CAPTCHA di terze parti.

Production oggi (go-live 2026-12-17): moduli disattivati, i pulsanti aprono un'email verso info@rainmakers.it; le API
rispondono 503. In Production il sito non salva dati inseriti dagli utenti; arrivano solo per email.

## 8. Mappa Italian Rainforest (iframe)

VERIFICATO il 2026-12-17: iframe da https://www.italianrainforest.org caricato **solo all'apertura del popup**; tutte
le richieste vanno al solo dominio italianrainforest.org; **nessun cookie, nessun localStorage**, nessuno script di
terze parti; la pagina imposta Google Consent Mode con tutti i consensi "denied" e non carica Google Tag Manager.
Oggi disattivata in Production, attiva in Preview. Testo pubblicato: "la mappa viene caricata da
www.italianrainforest.org solo quando la apri; secondo la verifica tecnica del 17/12/2026 non usa cookie né strumenti
di tracciamento". → Q5.

## 9. Supabase, Airtable, Brevo, Vercel, Google Workspace

| Fornitore | Uso (VERIFICATO nel codice) | Sede del fornitore (VERIFICATO, fonte) |
|---|---|---|
| Vercel Inc. | hosting, firewall, Web Analytics, cron | USA (Covina, CA) — https://vercel.com/legal/privacy-policy, letto 2026-12-17; dichiara adesione all'EU-U.S. DPF. Funzioni server in `fra1` Francoforte (`vercel.json`) |
| Supabase Inc. | database dei moduli e della newsletter (una tabella per modulo + `newsletter_subscribers`), file PDF (bucket `join-documents`) | l'informativa (https://supabase.com/privacy, 2026-12-17) cita fornitori in USA e Singapore. **Regione del progetto `wxdocfsqonmhkmhokfhf`: non leggibile dal codice → voce D** |
| Airtable (Formagrid Inc.) | CRM interno: base di staging `appvqTL4nbC6uzOQ6`; trasferimento al master solo dopo approvazione manuale | USA (San Francisco) — https://www.airtable.com/company/privacy, 2026-12-17 |
| Brevo SAS | email transazionali, newsletter (lista 6), liste 9–12, SMTP per le notifiche interne | Francia (17 rue Salneuve, 75017 Paris) — https://www.brevo.com/legal/privacypolicy/, 2026-12-17. Account condiviso con Italian Rainforest → Q6 |
| Google Workspace | casella info@rainmakers.it | contratto/entità Google non verificati |

## 10. Analytics

VERIFICATO: solo Vercel Web Analytics (`@vercel/analytics`), senza cookie e senza localStorage; conteggio aggregato
basato su un hash giornaliero di IP + user agent, non riconducibile al visitatore il giorno dopo. La bozza dice "non usa
cookie e non identifica il singolo visitatore" (tolto "anonime", che è una qualificazione giuridica → Q1). GA4 / Meta
Pixel non installati → Q7.

## 11. Responsabili del trattamento e trasferimenti

- Pubblicato (VERIFICATO): "le funzioni server del sito sono eseguite da Vercel nella regione di Francoforte (UE).
  Brevo ha sede in Francia; Vercel e Airtable hanno sede negli Stati Uniti."
- **⚠ DA CONFERMARE (legale) — voce D**: garanzie per i trasferimenti extra-UE. Proposta: DPA di Vercel, Supabase,
  Airtable, Brevo e Google firmati/accettati + EU-U.S. Data Privacy Framework (dove il fornitore aderisce) o SCC.
  Da verificare: DPA effettivamente accettati negli account; regione del progetto Supabase (pannello Supabase,
  Settings → General); entità Google contraente; durata dei log di Vercel secondo il piano.
- Ruolo di Italian Rainforest e dell'account Brevo condiviso: Q6.

## 12. Conservazione

**⚠ DA CONFERMARE (legale) — voce C / Q3.** Oggi nessuna cancellazione automatica. Proposta tecnica:

| Dati | Proposta |
|---|---|
| Richieste non seguite da collaborazione | 24 mesi dall'ultimo contatto |
| Candidature "Lavora con noi" e CV | 12 mesi (o il termine indicato dal legale) |
| Pitch deck | 24 mesi |
| Iscritti newsletter | fino alla disiscrizione; iscrizioni mai confermate (double opt-in) cancellate dopo 30 giorni |
| Staging Airtable | cancellato ≥ 24 h dopo il trasferimento verificato al master (già implementato, oggi in dry-run) |
| Log hosting Vercel | secondo il piano Vercel (giorni) |

## 13. Diritti degli interessati

Pubblicato: accesso, rettifica, cancellazione, limitazione, portabilità, opposizione al trattamento basato sul
legittimo interesse, revoca del consenso, disiscrizione dalla newsletter, reclamo al Garante; canale: info@rainmakers.it.

Procedura tecnica (bozza, → Q8):

1. Ricezione a info@ → registrazione della richiesta (data, identità verificata).
2. Ricerca per email in Supabase (tabelle dei moduli e `newsletter_subscribers`, bucket PDF), Airtable (staging e
   master), Brevo (contatto), casella info@.
3. Accesso: esportazione JSON/CSV; cancellazione: eliminazione nei sistemi + blocco in Brevo per non reinserire.
4. Risposta entro 30 giorni.

## 14. Domande per il referente legale

- **Q1 — Analytics senza cookie.** Vercel Web Analytics non scrive né legge nulla sul dispositivo: secondo l'analisi
  tecnica non serve il consenso ex art. 122 Codice privacy / art. 5(3) ePrivacy, ma resta l'obbligo informativo
  (art. 13 GDPR). Confermate? Base giuridica: legittimo interesse (statistiche aggregate)?
- **Q2 — Base giuridica dei moduli di richiesta**: consenso (art. 6.1.a, come oggi nell'informativa) o art. 6.1.b
  (misure precontrattuali)? Se 6.1.b, la casella diventa una presa visione (come già la tratta il codice).
- **Q3 — Tempi di conservazione** (§12).
- **Q4 — YouTube al clic**: basta la riga nell'informativa e nella cookie policy, o serve un avviso prima del clic?
- **Q5 — Mappa Italian Rainforest**: senza cookie né tracciamenti, caricata all'apertura del popup. Basta citarla
  (come oggi) tra i contenuti esterni?
- **Q6 — Account Brevo condiviso** con Italian Rainforest: chi è il titolare dei contatti della newsletter Gocce?
  Contitolarità?
- **Q7 — Futuri GA4 / Meta Pixel**: il piano (`docs/marketing/ANALYTICS_TRACKING_PLAN.md`) prevede un banner con
  Google Consent Mode v2 e "rifiuta" allo stesso livello di "accetta". Da approvare prima di installare qualsiasi tag.
- **Q8 — Richieste degli interessati**: canale (info@ o dedicato) e tempi (§13).

## 15. Risposte del referente legale

| # | Risposta | Data |
|---|---|---|
| A — Titolare / sede legale | | |
| B — Contatto privacy / DPO | | |
| C — Conservazione | | |
| D — Trasferimenti extra-UE | | |
| E — Data e versione | | |
| Q1 | | |
| Q2 | | |
| Q3 | | |
| Q4 | | |
| Q5 | | |
| Q6 | | |
| Q7 | | |
| Q8 | | |

---

## Appendice — fonti consultate il 2026-12-17

| Fonte | Esito |
|---|---|
| Vecchio sito WordPress `https://www.rainmakers.it/privacy-policy/` (IP 46.105.248.129) | Informativa **non riutilizzabile**: indica come titolare "Nuvolab s.r.l. a Socio Unico, via Carducci 8, 20123 Milano" (info@nuvolab.com), cita "C.O.P. s.r.l.", "COP", il "Privacy Shield" (invalidato nel 2020) e la casella privacy@chiodiapaga.it: è un modello di terzi mai adattato. `/en/privacy-policy/` serve lo stesso testo italiano. |
| Vecchio sito `/cookie-policy/` | 404: nessuna cookie policy. |
| Vecchio sito, home e `/wp-json/wp/v2/pages` | Pagine: news, home, privacy-policy. Nessun dato societario nel footer. |
| https://nuvolab.com/ (footer) | "NUVOLAB è parte di Rainmakers — Rainmakers s.r.l. a Socio Unico, via Carducci 8, 20123 Milano – Italia, P. IVA 07342210965" (P.IVA coincide con `company.vat`; indirizzo diverso dalla sede attuale → voce A). |
| Registri pubblici (registroimprese.it e aggregatori) | Non consultabili senza accesso/CAPTCHA: non usati. |
| Informative di Vercel, Airtable, Brevo, Supabase | Sedi dei fornitori (§9). |
| Repository | `vercel.json` (fra1), `lib/options.ts`, `lib/crm/schema.ts`, `lib/pipeline/*`, `lib/rate-limit.ts`, `lib/crm/client-source.ts`, `components/YouTubeFacade.tsx`, `components/annotations/ReviewLoader.tsx`, `content/shared.ts`. |
