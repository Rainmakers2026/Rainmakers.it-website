import type { LegalCopy } from '../types';
import { PENDING_LEGAL } from '../governance';
import { company, facts } from '../shared';

/*
 * Informativa privacy e cookie policy — BOZZA (il banner draftNotice resta finché il referente legale non valida).
 * Ogni dato è verificato; le fonti sono nei commenti. Dossier completo e domande aperte:
 * docs/legal/DOSSIER_LEGALE_2026-12-17.md. Le voci PENDING_LEGAL sono IN ATTESA DI CONFERMA LEGALE: non sostituirle
 * con valori non validati. Tenere allineato content/en/legal.ts.
 */

const hq = facts.headquarters.value;

export const legal: LegalCopy = {
  privacy: {
    title: 'Informativa privacy',
    draftNotice:
      'BOZZA — Testo da validare con il consulente legale/DPO prima della pubblicazione. I campi segnati come placeholder vanno completati.',
    // Data della revisione di questo testo (2026-12-17). Alla validazione: data della validazione (dossier, voce E).
    updated: 'Ultimo aggiornamento: 17 dicembre 2026',
    sections: [
      {
        title: '1. Titolare del trattamento',
        body: [
          // Ragione sociale, P.IVA, REA: content/shared.ts `company` (confermati dal team il 2026-11-30, già nel footer);
          // P.IVA anche nel footer di nuvolab.com (letto il 2026-12-17). Sede: `facts.headquarters` (team, 2026-12-14).
          // Da confermare dal legale che la sede indicata sia la sede legale (dossier, voce A).
          `Titolare: ${company.name}, ${hq.street}, ${hq.postalCode} ${hq.city} (${hq.province}) — P.IVA ${company.vat}, REA ${company.rea}`,
          // Casella operativa verificata (`facts.contactEmail`). Eventuale indirizzo dedicato o DPO: dossier, voce B.
          `Contatto privacy: ${facts.contactEmail.value}`,
        ],
      },
      {
        title: '2. Dati raccolti',
        body: [
          // Campi dei moduli: lib/crm/schema.ts (richieste) e lib/validation.ts; PDF: lib/uploads.ts.
          'Dati che inserisci nei moduli del sito (richieste di contatto, aziende, startup, giveback, candidature): nome, cognome, email, telefono se lo indichi, organizzazione e ruolo, sito web o LinkedIn, informazioni sulla tua attività e il tuo messaggio; se lo alleghi, un documento PDF (pitch deck o CV).',
          // Double opt-in: template Brevo 18 (lib/pipeline/newsletter.ts).
          'Per la newsletter: email, lingua scelta e consenso, con data, versione del testo accettato e stato dell’iscrizione. L’iscrizione diventa attiva solo dopo la conferma tramite il link nell’email che ti inviamo (double opt-in).',
          // L'IP non è salvato nel database (lib/rate-limit.ts: limite in memoria); lo trattano i log e il firewall di Vercel.
          'Dati tecnici: lingua della pagina, parametri della campagna di provenienza (UTM) e indirizzo IP. L’indirizzo IP non viene salvato nel database del sito: serve a prevenire gli abusi dei moduli ed è trattato per un periodo limitato nei log tecnici del servizio di hosting (Vercel).',
          'Statistiche di visita aggregate tramite Vercel Web Analytics, che non usa cookie e non identifica il singolo visitatore.',
        ],
      },
      {
        title: '3. Finalità e base giuridica',
        body: [
          'Ricontattarti e indicarti persone, network e risorse dell’ecosistema: consenso (art. 6.1.a GDPR).',
          'Inviarti la newsletter mensile con articoli, novità tech ed eventi: consenso, revocabile in qualsiasi momento.',
          'Prevenire spam e abusi del modulo: legittimo interesse (art. 6.1.f GDPR).',
        ],
      },
      {
        title: '4. Conservazione',
        // IN ATTESA DI CONFERMA LEGALE (dossier, voce C / Q3): nessun periodo è stato ancora deciso.
        body: [`Periodo di conservazione: ${PENDING_LEGAL.it}`],
      },
      {
        title: '5. Destinatari',
        body: [
          'Personale autorizzato di Rainmakers e fornitori che agiscono come responsabili del trattamento:',
          // vercel.json: regions ["fra1"]; @vercel/analytics in app/[locale]/layout.tsx.
          'Vercel Inc. — hosting del sito, firewall anti-abuso e statistiche di visita (Vercel Web Analytics);',
          // lib/crm/db.ts, lib/pipeline/store.ts.
          'Supabase — database in cui sono salvati i dati dei moduli e delle iscrizioni alla newsletter;',
          // lib/pipeline/airtable.ts (base di staging).
          'Airtable (Formagrid Inc.) — gestione interna delle richieste e dei contatti ricevuti;',
          // lib/pipeline/brevo.ts, lib/notify/ (SMTP Brevo).
          'Brevo SAS — invio delle email: conferma dell’iscrizione, newsletter, email di benvenuto e notifiche interne;',
          // Casella info@rainmakers.it (Google Workspace).
          'Google Workspace — casella email info@rainmakers.it, che riceve le richieste e le notifiche.',
          // components/YouTubeFacade.tsx (Founder, FounderPortfolio): player youtube-nocookie.com solo dopo il clic; anteprima via /_next/image.
          'Video: i video di YouTube vengono caricati dal dominio youtube-nocookie.com solo quando fai clic per avviarli; da quel momento si applica l’informativa privacy di Google.',
          // Verifica tecnica del 2026-12-17 (dossier §5): nessun cookie, nessun localStorage, nessuna richiesta a terze parti.
          'Mappa Italian Rainforest: la mappa viene caricata da www.italianrainforest.org solo quando la apri; secondo la verifica tecnica del 17/12/2026 non usa cookie né strumenti di tracciamento.',
          'Gli articoli di Francesco Inguscio su Substack sono pubblicati da un servizio esterno, soggetto alla propria informativa privacy.',
          // Regione: vercel.json (fra1). Sedi: informative privacy di Vercel, Airtable e Brevo (lette il 2026-12-17).
          'Regione di hosting: le funzioni server del sito sono eseguite da Vercel nella regione di Francoforte (UE). Brevo ha sede in Francia; Vercel e Airtable hanno sede negli Stati Uniti.',
          // IN ATTESA DI CONFERMA LEGALE (dossier, voce D): regione del progetto Supabase, DPA firmati, DPF / SCC.
          `Garanzie per eventuali trasferimenti extra-UE: ${PENDING_LEGAL.it}`,
          'I dati non vengono venduti né ceduti a terzi per finalità di marketing.',
        ],
      },
      {
        title: '6. I tuoi diritti',
        body: [
          'Puoi chiedere accesso, rettifica, cancellazione, limitazione e portabilità dei dati, opporti al trattamento basato sul legittimo interesse e revocare il consenso in qualsiasi momento, scrivendo al contatto indicato al punto 1.',
          'Puoi disiscriverti dalla newsletter in qualsiasi momento con il link presente in ogni email.',
          'Puoi inoltre proporre reclamo al Garante per la protezione dei dati personali.',
        ],
      },
    ],
    back: 'Torna alla home',
  },
  cookies: {
    title: 'Cookie policy',
    draftNotice: 'BOZZA — Testo da validare con il consulente legale/DPO prima della pubblicazione.',
    updated: 'Ultimo aggiornamento: 17 dicembre 2026',
    sections: [
      {
        title: '1. Cookie usati da questo sito',
        body: [
          'Questo sito non usa cookie di profilazione né cookie pubblicitari.',
          'Le statistiche di visita sono raccolte con Vercel Web Analytics in forma aggregata, senza cookie e senza identificare il singolo visitatore.',
          // lib/crm/client-source.ts (chiave "rm_utm", sessionStorage).
          'Se arrivi da una campagna, i relativi parametri (UTM) sono conservati nella memoria di sessione del browser fino alla chiusura della scheda, per associarli a un’eventuale richiesta.',
          // components/annotations/ReviewLoader.tsx (cookie "rm_review", Max-Age 30 giorni, solo con ?review=1).
          'Il cookie tecnico “rm_review” viene impostato solo per il personale Rainmakers che attiva la modalità di revisione interna del sito (durata 30 giorni).',
        ],
      },
      {
        title: '2. Contenuti e siti esterni',
        body: [
          'I video di YouTube vengono caricati dal dominio youtube-nocookie.com solo quando fai clic per avviarli: prima del clic il browser non contatta alcun servizio di Google (l’anteprima è servita dal sito).',
          'La mappa Italian Rainforest viene caricata da www.italianrainforest.org solo quando la apri; secondo la verifica tecnica del 17/12/2026 non usa cookie né strumenti di tracciamento.',
          'I link verso Italian Rainforest e altri siti portano a servizi con proprie policy su cookie e privacy, che ti invitiamo a consultare.',
        ],
      },
      {
        title: '3. Modifiche',
        body: [
          'Se in futuro introdurremo strumenti che usano cookie non tecnici, aggiorneremo questa pagina e chiederemo il tuo consenso prima di attivarli.',
        ],
      },
    ],
    back: 'Torna alla home',
  },
};
