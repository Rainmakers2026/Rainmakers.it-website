# Rainmakers.it — dossier per la validazione legale (privacy, cookie, consensi)

Preparato il 2026-12-17 per il referente legale / DPO. **Nessuna approvazione è presunta**: questo documento descrive
lo stato tecnico verificato e le decisioni richieste. Le risposte vanno riportate in fondo (§9) o comunicate al team;
il sito verrà aggiornato solo dopo.

## 0. Urgenza: le pagine pubblicate oggi

In Production (https://www.rainmakers.it/it/privacy, /it/cookie, /en/privacy, /en/cookie) le informative mostrano il
banner "BOZZA — Testo da validare…" e **14 segnaposto visibili** "[CONTENT TO BE PROVIDED]". Servono, per IT ed EN:

| # | Campo | Bozza disponibile (da confermare) |
|---|---|---|
| A | Titolare del trattamento (ragione sociale, sede, P.IVA) | "Rainmakers s.r.l. a Socio Unico, Via Carducci 8, Milano" — fonte: footer nuvolab.com (2021), **non verificata** |
| B | Contatto privacy / DPO | info@rainmakers.it (casella operativa) — confermare o indicare un indirizzo dedicato |
| C | Tempi di conservazione per categoria (§3) | nessuna: da decidere |
| D | Regione di hosting e garanzie per trasferimenti extra-UE (§4) | vedi tabella §4 |
| E | Data di "Ultimo aggiornamento" e numero di versione | proposta: data della validazione; versione `2026-12-v1` |

Appena ricevuti A–E il team aggiorna `content/it/legal.ts` e `content/en/legal.ts`, toglie il banner BOZZA e fa salire
`CONSENT_VERSION` (oggi `2026-10-v2`, salvata con ogni richiesta) — circa 1 ora di lavoro.

## 1. Cosa raccoglie il sito oggi (Production)

- **Moduli disattivati** dal go-live (2026-12-17): i pulsanti aprono un'e-mail verso info@rainmakers.it (mailto); le
  API rispondono 503. **Il sito oggi non salva dati personali inseriti dagli utenti.** I dati arrivano solo per e-mail
  (Google Workspace della casella info@).
- **Log tecnici** di Vercel (hosting): indirizzo IP, user agent, URL. Il firewall Vercel limita le richieste POST ai
  moduli a 10/minuto per IP (anti-abuso). Nota: l'informativa attuale dice "indirizzo IP … non conservato": è vero per
  il database del sito, ma i log dell'hosting lo trattano per un periodo limitato → **formulazione da rivedere**.
- **Vercel Web Analytics** (statistiche): senza cookie e senza localStorage; conteggio aggregato basato su un hash
  giornaliero di IP + user agent, non riconducibile al visitatore il giorno dopo. Vedi la domanda Q1.
- **Nessun altro tracciamento**: nessun Google Analytics, Tag Manager, Meta Pixel, Hotjar, ecc. (verificato sulle
  richieste di rete). Il sito prepara solo un `dataLayer` locale per un futuro Tag Manager, vuoto finché non viene
  installato.

## 2. Cosa raccoglierà dopo la riattivazione dei moduli (in attesa)

| Modulo | Dati | Base giuridica proposta | Destinatari |
|---|---|---|---|
| 4 richieste ("Innova la tua azienda", "Accelera la tua startup", "Giveback", "Lavora con noi") | nome, cognome, e-mail, telefono facoltativo, azienda, ruolo, sito/LinkedIn, testo libero; pitch deck (PDF) o CV (PDF) facoltativi | consenso (casella obbligatoria) — **valutare** se per rispondere a una richiesta sia più corretto l'art. 6.1.b (misure precontrattuali) | Supabase, Airtable, Brevo, Google Workspace |
| Newsletter "Gocce di Innovazione" | e-mail, nome facoltativo, lingua, consenso con data e versione | consenso + **double opt-in** (e-mail di conferma, template Brevo 18) | Supabase, Brevo, Airtable |
| Recensioni (modulo disattivato) | nome, ruolo, azienda, testo, consenso alla pubblicazione | consenso | Supabase, notifica e-mail |

- Testo attuale del consenso: "Ho letto l'informativa privacy e acconsento al trattamento dei miei dati per essere
  ricontattato da Rainmakers." Versione salvata: `CONSENT_VERSION = 2026-10-v2`; newsletter `2026-10-newsletter-v1`.
- E-mail automatiche previste: notifica interna a info@rainmakers.it (SMTP Brevo), e-mail di benvenuto (template Brevo
  5–9), conferma iscrizione newsletter (template 18). Ogni e-mail di marketing contiene il link di disiscrizione.
- Revoca: link di disiscrizione nelle e-mail → pagina /newsletter/unsubscribe; richieste generiche a info@.
- Anti-spam: campo nascosto (honeypot), tempo minimo di compilazione, limite per IP. Nessun CAPTCHA di terze parti.

## 3. Conservazione (decisione richiesta — Q3)

Proposta tecnica da validare (oggi nessuna cancellazione automatica):

| Dati | Proposta |
|---|---|
| Richieste non seguite da collaborazione | 24 mesi dall'ultimo contatto |
| Candidature "Lavora con noi" e CV | 12 mesi (o il termine indicato dal legale) |
| Pitch deck | 24 mesi |
| Iscritti newsletter | fino alla disiscrizione; iscrizioni mai confermate (double opt-in) cancellate dopo 30 giorni |
| Log hosting Vercel | secondo il piano Vercel (giorni) |

## 4. Fornitori (responsabili del trattamento) e trasferimenti

| Fornitore | Uso | Dove | Note da verificare (DPA / SCC) |
|---|---|---|---|
| Vercel Inc. | hosting, firewall, Web Analytics | funzioni in UE (Francoforte, `fra1`); società USA | DPA Vercel, Data Privacy Framework / SCC |
| Supabase | database dei moduli | progetto `wxdocfsqonmhkmhokfhf` — regione da confermare nel pannello | DPA Supabase |
| Airtable (Formagrid Inc.) | CRM interno (base RAINMAKERS OS) | USA | DPA, DPF / SCC |
| Brevo (Sendinblue SAS) | e-mail e newsletter | UE (Francia) | DPA Brevo; account condiviso con Italian Rainforest (liste separate) |
| Google Workspace | casella info@rainmakers.it | UE/USA | DPA Google |
| YouTube (Google) | video del fondatore | caricato **solo al clic** (dominio youtube-nocookie.com) | vedi Q4 |
| Italian Rainforest (progetto collegato) | mappa incorporata (iframe) | Vercel, UE | vedi Q5 |
| Substack | articoli del fondatore (link esterno) | USA | solo link, nessun caricamento |

L'informativa attuale cita solo Supabase e Vercel: **mancano Airtable, Brevo, Google Workspace, YouTube** (quando
i moduli e la newsletter saranno attivi).

## 5. Contenuti di terze parti

- **YouTube**: anteprima statica servita dal sito; il player (youtube-nocookie.com) si carica solo dopo il clic
  dell'utente. Prima del clic nessuna richiesta a Google.
- **Mappa Italian Rainforest** (oggi disattivata in Production, attiva in Preview): iframe da
  https://www.italianrainforest.org caricato **solo all'apertura del popup**. Verificato il 2026-12-17: tutte le
  richieste vanno al solo dominio italianrainforest.org, **nessun cookie, nessun localStorage**, nessun script di
  terze parti; la pagina imposta Google Consent Mode con tutti i consensi "denied" e non carica Google Tag Manager.

## 6. Domande per il referente legale

- **Q1 — Analytics senza cookie.** Vercel Web Analytics non scrive né legge nulla sul dispositivo. Secondo l'analisi
  tecnica non serve il consenso ex art. 122 Codice privacy / art. 5(3) ePrivacy, ma resta l'obbligo informativo
  (art. 13 GDPR) perché tratta IP e user agent in forma transitoria (hash). Confermate? Base giuridica: legittimo
  interesse (statistiche aggregate)?
- **Q2 — Base giuridica dei moduli di richiesta**: consenso (casella obbligatoria) o art. 6.1.b? Se 6.1.b, la casella
  diventa una presa visione dell'informativa.
- **Q3 — Tempi di conservazione** (§3).
- **Q4 — YouTube al clic**: sufficiente una riga nell'informativa e nella cookie policy, o serve un avviso prima del
  clic ("caricando il video accetti…")?
- **Q5 — Mappa Italian Rainforest**: senza cookie né tracciamenti, caricata all'apertura del popup. Basta citarla tra
  i servizi esterni?
- **Q6 — Account Brevo condiviso** con Italian Rainforest (stesso titolare? contitolarità?): chi è il titolare dei
  contatti della newsletter Gocce?
- **Q7 — Futuri GA4 / Meta Pixel**: il piano (`docs/marketing/ANALYTICS_TRACKING_PLAN.md`) prevede un banner di
  consenso con Google Consent Mode v2 e "rifiuta" allo stesso livello di "accetta". Va approvato prima di installare
  qualsiasi tag.
- **Q8 — Richieste degli interessati**: canale (info@ o dedicato) e tempi; il team può esportare / cancellare i dati di
  una persona da Supabase, Airtable e Brevo su richiesta (procedura in §7).

## 7. Procedura tecnica per le richieste degli interessati (bozza)

1. Ricezione a info@ → registrazione della richiesta (data, identità verificata).
2. Ricerca per e-mail in Supabase (5 tabelle), Airtable (base di staging e master), Brevo (contatto), casella info@.
3. Accesso: esportazione JSON/CSV; cancellazione: eliminazione nei tre sistemi + blocco in Brevo per non reinserire.
4. Risposta entro 30 giorni.

## 8. Cosa il team ha già fatto lato tecnico

- Moduli disattivati in Production finché non sono validati.
- Video al clic, mappa al clic, nessun tag di marketing.
- Firewall anti-abuso sui moduli.
- Versione del consenso salvata con ogni richiesta.
- Double opt-in pronto per la newsletter.
- Nessuna chiave o dato personale nel codice pubblicato.

## 9. Risposte del referente legale

| # | Risposta | Data |
|---|---|---|
| A–E | | |
| Q1 | | |
| Q2 | | |
| Q3 | | |
| Q4 | | |
| Q5 | | |
| Q6 | | |
| Q7 | | |
| Q8 | | |
