/**
 * FROZEN copy of the legal pages served in Production since c625cf8 (2026-12-17). Used when NEXT_PUBLIC_LEGAL_DRAFT is off
 * (default in Production, lib/feature-switches.ts) so the draft in ./legal.ts (Preview) never blocks other releases.
 * Once the legal referent validates ./legal.ts, turn the switch on in Production and delete this file.
 * 2026-12-21 (branch legal/factual-fixes, NOT published until the owner approves): only the purely factual corrections of
 * docs/legal/CRITICITA_INFORMATIVE_PRODUCTION.md C01, C02, C05, C07, C11, C12, C13, with the exact sentences of the
 * Preview draft. BOZZA banner kept; retention (C03) and non-EU safeguards (C04) stay placeholders for the legal referent.
 */
import type { LegalCopy } from '../types';
import { PH } from '../governance';
import { company, facts } from '../shared';

const hq = facts.headquarters.value;

export const legal: LegalCopy = {
  privacy: {
    title: 'Informativa privacy',
    draftNotice:
      'BOZZA — Testo da validare con il consulente legale/DPO prima della pubblicazione. I campi segnati come placeholder vanno completati.',
    updated: 'Ultimo aggiornamento: 21 dicembre 2026',
    sections: [
      {
        title: '1. Titolare del trattamento',
        body: [
          `Titolare: ${company.name}, ${hq.street}, ${hq.postalCode} ${hq.city} (${hq.province}) — P.IVA ${company.vat}, REA ${company.rea}`,
          `Contatto privacy: ${facts.contactEmail.value}`,
        ],
      },
      {
        title: '2. Dati raccolti',
        body: [
          'Dati che inserisci nel modulo “Connettiti con Rainmakers”: nome, cognome, email, azienda, ruolo, profilo e, se li indichi, sito web o LinkedIn e cosa stai cercando.',
          'Per la newsletter: email, lingua scelta e consenso, con data e stato dell’iscrizione.',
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
        body: [`Periodo di conservazione: ${PH.provided}`],
      },
      {
        title: '5. Destinatari',
        body: [
          'Personale autorizzato di Rainmakers e fornitori che agiscono come responsabili del trattamento: Supabase (database) e Vercel (hosting).',
          'Video: i video di YouTube vengono caricati dal dominio youtube-nocookie.com solo quando fai clic per avviarli; da quel momento si applica l’informativa privacy di Google.',
          'Gli articoli di Francesco Inguscio su Substack sono pubblicati da un servizio esterno, soggetto alla propria informativa privacy.',
          `Regione di hosting e garanzie per eventuali trasferimenti extra-UE: ${PH.provided}`,
          'I dati non vengono venduti né ceduti a terzi per finalità di marketing.',
        ],
      },
      {
        title: '6. I tuoi diritti',
        body: [
          'Puoi chiedere accesso, rettifica, cancellazione, limitazione e portabilità dei dati e revocare il consenso in qualsiasi momento, scrivendo al contatto indicato al punto 1.',
          'Puoi inoltre proporre reclamo al Garante per la protezione dei dati personali.',
        ],
      },
    ],
    back: 'Torna alla home',
  },
  cookies: {
    title: 'Cookie policy',
    draftNotice: 'BOZZA — Testo da validare con il consulente legale/DPO prima della pubblicazione.',
    updated: 'Ultimo aggiornamento: 21 dicembre 2026',
    sections: [
      {
        title: '1. Cookie usati da questo sito',
        body: [
          'Questo sito non usa cookie di profilazione né cookie pubblicitari.',
          'Le statistiche di visita sono raccolte con Vercel Web Analytics in forma aggregata, senza cookie e senza identificare il singolo visitatore.',
          'Se arrivi da una campagna, i relativi parametri (UTM) sono conservati nella memoria di sessione del browser fino alla chiusura della scheda, per associarli a un’eventuale richiesta.',
          'Il cookie tecnico “rm_review” viene impostato solo per il personale Rainmakers che attiva la modalità di revisione interna del sito (durata 30 giorni).',
        ],
      },
      {
        title: '2. Siti esterni',
        body: [
          'I video di YouTube vengono caricati dal dominio youtube-nocookie.com solo quando fai clic per avviarli: prima del clic il browser non contatta alcun servizio di Google (l’anteprima è servita dal sito).',
          'I link verso Italian Rainforest e altri siti portano a servizi con proprie policy su cookie e privacy, che ti invitiamo a consultare.'],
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
