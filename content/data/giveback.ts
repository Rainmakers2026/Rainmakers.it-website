import { PH } from '../governance';

/**
 * Giveback initiatives (Rainmakers' CSR, "Iniziative impact a supporto della Rainforest italiana"), shown as cards in
 * the track record (team edits, 2026-10-27). Since 2026-11-16 the Giveback branch of the "Cosa fa Rainmakers" chart
 * shows three categories instead of these initiatives. StartuParty and Junior Jedi: cautious descriptions, to be
 * confirmed with the team (no sheet in the company overview); no website on record.
 */
export interface GivebackInitiative {
  slug: string;
  name: string;
  website: string | null;
  /** null: logo-only card, no copy (Imprenditore non sei solo, team request 2026-11-16) */
  summary: { it: string; en: string } | null;
  description: { it: string; en: string } | null;
}

const s = (it: string, en: string) => ({ it, en });

export const giveback: GivebackInitiative[] = [
  {
    slug: 'startuparty',
    name: 'StartuParty',
    website: null,
    // 2026-11-30: from the copy doc ("Rainmakers.it - Copy del sito", revision ¶71); EN aligned to the IT text
    summary: s('Occasioni di incontro tramite feste per l’ecosistema dell’innovazione.', 'Meet-ups, through parties, for the innovation ecosystem.'),
    description: s(
      'Un’iniziativa di Giveback di Rainmakers, senza scopo di lucro: momenti informali in cui founder, aspiranti imprenditori, investitori e innovatori si incontrano e si conoscono. Relazioni che diventano progetti, partnership e investimenti.',
      'A not-for-profit Rainmakers Giveback initiative: informal moments where founders, aspiring entrepreneurs, investors and innovators meet and get to know each other. Relationships that turn into projects, partnerships and investments.',
    ),
  },
  {
    slug: 'junior-jedi',
    name: 'Junior Jedi',
    website: null,
    // 2026-11-23 copy review: new summary (the popup text below still speaks of the next generation, to be aligned)
    summary: s(
      'Ecosistema al servizio della Rainforest italiana tramite eventi e condivisione di competenze e relazioni.',
      'An ecosystem serving the Italian Rainforest through events and the sharing of skills and relationships.',
    ),
    description: s(
      'Un’iniziativa di Giveback di Rainmakers, senza scopo di lucro, per avvicinare i più giovani al fare impresa e all’innovazione: sensibilizzazione, formazione e attivazione dei futuri imprenditori e innovatori.',
      'A not-for-profit Rainmakers Giveback initiative bringing young people closer to entrepreneurship and innovation: awareness, training and activation of future entrepreneurs and innovators.',
    ),
  },
  {
    slug: 'italian-rainforest',
    name: 'Italian Rainforest',
    website: null,
    // {rfOrgs}/{rfItaly}: figures from the Italian Rainforest database (content/shared.ts), filled in by TrackRecord
    summary: s(
      'La mappa ufficiale dell’ecosistema italiano dell’innovazione: {rfOrgs} organizzazioni mappate, {rfItaly} con sede in Italia.',
      'The official map of Italy’s innovation ecosystem: {rfOrgs} organisations mapped, {rfItaly} based in Italy.',
    ),
    description: s(
      'Senza alcuno scopo di lucro e come giveback (CSR) aziendale, Rainmakers ha creato Italian Rainforest: la rappresentazione più completa e dettagliata possibile dell’ecosistema italiano dell’innovazione, con mappa georeferenziata, database e infografica, per renderlo più trasparente, aperto e interconnesso.',
      'On a not-for-profit basis, as its corporate giveback (CSR), Rainmakers created Italian Rainforest: the most complete and detailed picture possible of Italy’s innovation ecosystem, with a geo-referenced map, a database and an infographic, to make it more transparent, open and connected.',
    ),
  },
  // Added 2026-11-16 (team request): descriptions not supplied yet; Imprenditori anonimi logo supplied 2026-11-17
  {
    slug: 'imprenditori-anonimi',
    name: 'Imprenditori anonimi',
    website: 'https://www.imprenditorianonimi.it',
    // summary from the 2026-11-23 copy review; description supplied by the team on 2026-12-22 (IT), EN translation to approve
    summary: s(
      'Gruppo di auto aiuto tra imprenditori che devono risolvere problemi connessi alla propria scelta di vita.',
      'A self-help group for entrepreneurs facing problems connected with their choice of life.',
    ),
    description: s(
      'Fare impresa può essere un percorso solitario. Imprenditori Anonimi è un gruppo di mutuo aiuto in cui founder e imprenditori condividono, senza filtri e senza giudizio, le difficoltà del proprio percorso, dallo stress all’ansia, e le soluzioni che hanno trovato. Ci si incontra di persona e ci si sostiene ogni giorno in un gruppo WhatsApp. Per entrare basta un primo passo: chiedere aiuto.',
      'Building a business can be a lonely journey. Imprenditori Anonimi is a mutual-aid group where founders and entrepreneurs share, openly and without judgement, the difficulties of their journey, from stress to anxiety, and the solutions they have found. Members meet in person and support each other every day in a WhatsApp group. Joining takes just one first step: asking for help.',
    ),
  },
];

/**
 * Archived 2026-11-27 (team request): no longer shown on the site. Kept here, with their logos in public/brand and the
 * mappings in content/data/logos.ts, so they can be restored by moving them back into `giveback`.
 */
export const archivedGiveback: GivebackInitiative[] = [
  {
    slug: 'imprenditore-non-sei-solo',
    name: 'Imprenditore non sei solo',
    website: null,
    summary: null,
    description: null,
  },
  {
    slug: 'startup-weekend-italia',
    name: 'Startup Weekend Italia',
    website: null,
    summary: s(
      'Iniziativa per dare maggiori risorse, visibilità e coordinamento a tutti gli hackathon per la creazione di nuove imprese in Italia con Startup Weekend.',
      'An initiative giving more resources, visibility and coordination to all the hackathons for creating new companies in Italy with Startup Weekend.',
    ),
    description: s(PH.provided, PH.provided),
  },
  {
    slug: 'soldi-gratis',
    name: 'Soldi gratis',
    website: null,
    summary: s(PH.provided, PH.provided),
    description: s(PH.provided, PH.provided),
  },
];
