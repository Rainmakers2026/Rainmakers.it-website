/**
 * Innovation advisory projects (Rainmakers Advisory, formerly Nuvolab — renamed on 12/02/2021).
 * Source: "Rainmakers — Company Overview", maggio 2025, project sheets (©2023).
 * Every figure below is quoted from the sheet of the corresponding client/project.
 */
export type ClientType = 'corporate' | 'investor' | 'association' | 'institution' | 'third_sector';

/**
 * Projects added in the 2026-11-23 copy review come with a one-line summary only: project name, client type, location,
 * year, impact and description are left out (null) until the team supplies them, rather than invented.
 */
export interface AdvisoryProject {
  slug: string;
  client: string;
  project: string | null;
  type: ClientType | null;
  /** Client type exactly as written on the sheet */
  typeLabel: { it: string; en: string } | null;
  website: string | null;
  location: string | null;
  year: number | null;
  summary: { it: string; en: string };
  impact: { it: string; en: string } | null;
  description: { it: string; en: string } | null;
  /** True when the impact is under NDA or still in progress */
  impactUndisclosed?: boolean;
}

const s = (it: string, en: string) => ({ it, en });
const T = {
  corporate: s('Corporate', 'Corporate'),
  vc: s('VC / Investitore', 'VC / Investor'),
  ban: s('Business angel network', 'Business angel network'),
  assoc: s('Associazione imprenditoriale', 'Business association'),
  ppp: s('Consorzio pubblico-privato', 'Public-private consortium'),
  inst: s('Soggetto istituzionale', 'Public institution'),
  found: s('Istituzionale / Fondazione', 'Institutional / Foundation'),
  third: s('Consorzio terzo settore', 'Third-sector consortium'),
};
const NDA = s('Coperto da NDA', 'Covered by NDA');
const WIP = s('Progetto in corso', 'In progress');

export const advisory: AdvisoryProject[] = [
  {
    slug: '360-capital',
    client: '360 Capital Partners',
    project: '360 by 360',
    type: 'investor',
    typeLabel: T.vc,
    website: null, // 2026-11-18: domain parked (was 360by360competiton.com, misspelled; 360by360competition.com is parked too)
    location: 'Torino / Milano',
    year: 2013,
    summary: s('Ideazione e gestione “chiavi in mano” della prima startup competition promossa da un VC in Italia.', 'Turnkey design and management of the first startup competition run by a VC in Italy.'),
    impact: s('700+ startup analizzate, 2+ investite nelle 2 edizioni', '700+ startups analysed, 2+ invested in over 2 editions'),
    description: s(
      'Per uno dei principali fondi VC italo-francesi abbiamo ideato e gestito 360 by 360, la prima startup competition fatta da un VC in Italia: 300+ startup alla prima edizione, 400+ alla seconda.',
      'For one of the leading Italian-French VC funds we designed and ran 360 by 360, the first startup competition run by a VC in Italy: 300+ startups in the first edition, 400+ in the second.',
    ),
  },
  {
    slug: 'agos',
    client: 'Agos',
    project: 'Innovation Lab',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.agos.it', // official site, checked 2026-12-23 (shown on Charlotte's request)
    location: 'Milano',
    year: 2017,
    summary: s('Scouting di oltre 300 soluzioni di AI e customer interaction da 32 nazioni.', 'Scouting of 300+ AI and customer-interaction solutions from 32 countries.'),
    impact: s('10 PoC', '10 PoCs'),
    description: s(
      'Per uno dei maggiori player del credito al consumo in Italia (Gruppo Crédit Agricole) abbiamo condotto il più rilevante scouting di vendor di AI per il fintech: 300+ vendor da 32 nazioni su credit scoring e customer interaction, fino a 10 PoC funzionanti.',
      'For one of Italy’s largest consumer-credit players (Crédit Agricole Group) we ran the most significant scouting of AI vendors for fintech: 300+ vendors from 32 countries on credit scoring and customer interaction, leading to 10 working PoCs.',
    ),
  },
  {
    slug: 'antea',
    client: 'Antea',
    project: 'Scouting',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.antea.tech',
    location: 'Canada',
    year: 2023,
    summary: s('Scouting tecnologico a livello mondiale di software manutentivi per l’oil & gas.', 'Worldwide technology scouting of maintenance software for oil & gas.'),
    impact: s('100+ startup in target individuate', '100+ target startups identified'),
    description: s(
      'Database di 100+ startup di software manutentivi per l’oil & gas (RCM, FMEA, FMECA, RCA, reliability e predictive maintenance), su cui il cliente ha poi gestito in autonomia contatti e negoziazioni.',
      'A database of 100+ maintenance-software startups for oil & gas (RCM, FMEA, FMECA, RCA, reliability and predictive maintenance), which the client then contacted and negotiated with independently.',
    ),
  },
  {
    slug: 'assolombarda',
    client: 'Assolombarda',
    project: 'MCE 4x4',
    type: 'association',
    typeLabel: T.assoc,
    website: 'https://mce4x4.mobilityconference.it/',
    location: 'Milano',
    year: 2016,
    summary: s(
      'La più grande call for startup sulla mobilità, con la conferenza storica di Assolombarda.',
      'The largest mobility call for startups, combined with Assolombarda’s long-running conference.',
    ),
    impact: s('600+ startup coinvolte + guida sull’innovazione nella mobilità', '600+ startups involved + a guide to mobility innovation'),
    description: s(
      'Per la più grande territoriale di Confindustria abbiamo ideato MCE 4x4, la più grande call for startup ed evento sull’innovazione nella mobilità in Italia: 110 startup nella 1ª edizione, 111 nella 2ª, 101 nella 3ª, 125 nella 4ª, 98 nella 5ª, 104 nella 7ª. Nel 2021 (6ª edizione), per la pandemia, abbiamo curato un report di analisi del settore diffuso all’evento.',
      'For Confindustria’s largest territorial association we created MCE 4x4, Italy’s largest call for startups and event on mobility innovation: 110 startups in the 1st edition, 111 in the 2nd, 101 in the 3rd, 125 in the 4th, 98 in the 5th, 104 in the 7th. In 2021 (6th edition), due to the pandemic, we produced a sector report presented at the event.',
    ),
  },
  {
    slug: 'art-er',
    client: 'Art-Er (ex Aster)',
    project: 'Climate-KIC / Accelmed',
    type: 'institution',
    typeLabel: T.ppp,
    website: 'https://www.art-er.it/', // 2026-11-18: the 2020 article returns 404
    location: 'Bologna / Trento',
    year: 2012,
    summary: s('Formazione e venture acceleration per startup cleantech.', 'Training and venture acceleration for cleantech startups.'),
    impact: s('50+ startup accelerate', '50+ startups accelerated'),
    description: s(
      'Per l’ente di riferimento per l’innovazione dell’Emilia-Romagna eroghiamo dal 2012 contenuti formativi e venture acceleration alle startup dei programmi Accelmed e Climate-KIC: pitching, fundraising, business development, customer development e sviluppo agile.',
      'Since 2012, for Emilia-Romagna’s innovation agency, we have delivered training and venture acceleration to startups in the Accelmed and Climate-KIC programmes: pitching, fundraising, business development, customer development and agile development.',
    ),
  },
  {
    slug: 'ban-tn',
    client: 'BAN TN',
    project: 'Dealflow scouting',
    type: 'investor',
    typeLabel: T.ban,
    website: null,
    location: 'Trento',
    year: 2021,
    summary: s('Scouting di startup Industria 4.0 e prima selezione del dealflow.', 'Industry 4.0 startup scouting and first dealflow screening.'),
    impact: s('100+ startup in target, almeno 1 investimento', '100+ target startups, at least 1 investment'),
    description: s(
      'Per il più grande business angel network della provincia di Trento abbiamo costruito un database di startup soprattutto Industria 4.0, fatto una prima scrematura del dealflow e condiviso pitch pre-qualificati per la valutazione d’investimento.',
      'For the largest business angel network in the province of Trento we built a database of mainly Industry 4.0 startups, screened the dealflow and shared pre-qualified pitches for investment evaluation.',
    ),
  },
  {
    slug: 'cciaa-milano',
    client: 'CCIAA Milano – InnovHub',
    project: 'Voucher startup',
    type: 'institution',
    typeLabel: T.inst,
    website: 'https://www.innovhub-ssi.it',
    location: 'Milano',
    year: 2012,
    summary: s('Affiancamento a startup vincitrici di voucher: business plan, pitch, fundraising.', 'Support for voucher-winning startups: business plan, pitch, fundraising.'),
    impact: s('20+ startup supportate', '20+ startups supported'),
    description: s(
      'Come innovation advisor della Camera di Commercio di Milano abbiamo erogato una ventina di servizi di supporto a startup vincitrici di un voucher: sviluppo del business plan e del pitch e supporto al fundraising.',
      'As innovation advisor to the Milan Chamber of Commerce we delivered around twenty support services to voucher-winning startups: business plan and pitch development and fundraising support.',
    ),
  },
  {
    slug: 'cdp-vc',
    client: 'CDP Venture Capital',
    project: 'Green Transition Fund',
    type: 'investor',
    typeLabel: T.vc,
    website: 'https://www.cdpventurecapital.it',
    location: 'Roma',
    year: 2023,
    summary: s('Temporary management per l’operatività end-to-end di fondi venture della SGR.', 'Temporary management for the end-to-end operations of the firm’s venture funds.'),
    impact: WIP,
    impactUndisclosed: true,
    description: s(
      'Supporto in temporary management all’operatività end-to-end di alcuni fondi venture di CDP Venture Capital SGR (es. Green Transition Fund): gestione del dealflow, due diligence e negoziazione, supporto al closing e monitoraggio delle partecipate.',
      'Temporary-management support for the end-to-end operations of several CDP Venture Capital SGR venture funds (e.g. Green Transition Fund): dealflow management, due diligence and negotiation, closing support and portfolio monitoring.',
    ),
  },
  {
    slug: 'coeso',
    client: 'CO&SO',
    project: 'Open innovation per il terzo settore',
    type: 'third_sector',
    typeLabel: T.third,
    website: 'https://coeso.org',
    location: 'Firenze',
    year: 2021,
    summary: s('Formazione in aula (2 giornate) sull’open innovation applicata al terzo settore.', 'Two days of classroom training on open innovation for the third sector.'),
    impact: s('60 persone delle cooperative formate', '60 people from member cooperatives trained'),
    description: s(
      'Sensibilizzazione delle cooperative del consorzio sul mondo dell’innovazione e delle startup tecnologiche, per far dialogare il terzo settore con le startup.',
      'Raising awareness among the consortium’s cooperatives of innovation and tech startups, to connect the third sector with startups.',
    ),
  },
  {
    slug: 'confindustria-veneto',
    client: 'Confindustria Veneto (Giovani Imprenditori)',
    project: 'Venture Community Veneto',
    type: 'association',
    typeLabel: T.assoc,
    website: 'https://www.confindustria.veneto.it', // official site, checked 2026-12-23
    location: 'Treviso, Verona, Vicenza, Padova',
    year: 2012,
    summary: s('Matchmaking itinerante tra startup e imprenditori veneti.', 'Travelling matchmaking between startups and Veneto entrepreneurs.'),
    impact: s('300+ startup coinvolte', '300+ startups involved'),
    description: s(
      '4 tappe di scouting tecnologico sulle territoriali locali e business speed date con gli imprenditori: abbiamo curato il primo matchmaking e fornito assistenza “a sportello” su deal commerciali e societari.',
      'Four technology-scouting stops across local associations with business speed dates: we ran the first matchmaking round and provided on-demand assistance on commercial and equity deals.',
    ),
  },
  {
    slug: 'confindustria-verona',
    client: 'Confindustria Verona',
    project: 'Impresa per Impresa',
    type: 'association',
    typeLabel: T.assoc,
    website: 'https://www.confindustria.verona.it', // official site, checked 2026-12-23
    location: 'Verona',
    year: 2014,
    summary: s('La più attiva iniziativa di matchmaking tra imprenditori e startup nel veronese.', 'The most active entrepreneur–startup matchmaking initiative in the Verona area.'),
    impact: s('350+ startup in 3 edizioni', '350+ startups over 3 editions'),
    description: s(
      'Ideazione e gestione dell’iniziativa di scouting tecnologico e matchmaking con gli imprenditori del territorio veronese.',
      'Design and management of a technology scouting and matchmaking initiative with entrepreneurs in the Verona area.',
    ),
  },
  {
    slug: 'credit-agricole',
    client: 'Crédit Agricole',
    project: 'Le Village by CA',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.levillagebyca.it/',
    location: 'Milano · Parma · Padova',
    year: 2018,
    summary: s('Design, setup e lancio di Le Village by CA, incubatore e ecosistema di open innovation.', 'Design, set-up and launch of Le Village by CA, an incubator and open innovation ecosystem.'),
    impact: s('150 postazioni per startup', '150 desks for startups'),
    description: s(
      'Nel 2018 abbiamo supportato a Milano design, setup e lancio di Le Village by CA, e poi i Village di Parma (2019) e Padova (2021). Gli incubatori erogano oltre 30 giornate di formazione l’anno (dal partner Gellify) a circa 30 startup ciascuno, con 100–150 postazioni.',
      'In 2018 we supported the design, set-up and launch of Le Village by CA in Milan, then the Villages in Parma (2019) and Padua (2021). The incubators deliver 30+ training days a year (by partner Gellify) to about 30 startups each, with 100–150 desks.',
    ),
  },
  {
    slug: 'electrolux',
    client: 'Electrolux',
    project: 'Scouting “bianco da cucina”',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.electrolux.it', // official site (Italy), checked 2026-12-23
    location: 'Pordenone',
    year: 2014,
    summary: s('Scouting mirato di tecnologie per frigoriferi, lavastoviglie e forni.', 'Targeted scouting of technologies for fridges, dishwashers and ovens.'),
    impact: s('2 PoC', '2 PoCs'),
    description: s('Oltre 40 soluzioni tecnologiche individuate su scala europea per il settore degli elettrodomestici da cucina.', 'More than 40 technology solutions identified across Europe for kitchen appliances.'),
  },
  {
    slug: 'ey',
    client: 'EY',
    project: 'Premio Startup dell’Anno',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.ey.com/it_it/ey-entrepreneur-of-the-year-italy',
    location: 'Milano',
    year: 2017,
    summary: s('Formazione sulle startup e giuria del premio EY Imprenditore dell’Anno, segmento startup.', 'Startup training and jury of the EY Entrepreneur of the Year award, startup category.'),
    impact: s('400+ startup valutate, 5 premiate', '400+ startups evaluated, 5 awarded'),
    description: s(
      'Sensibilizzazione e formazione sul tema startup per la BU Assurance; membri della giuria del premio per il segmento startup dalla sua istituzione (2017), con premiazione in Borsa.',
      'Startup awareness and training for the Assurance business unit; members of the startup-category jury since it was created (2017), with the award ceremony at the Stock Exchange.',
    ),
  },
  {
    slug: 'feduf',
    client: 'FEduF',
    project: 'Digital transformation',
    type: 'institution',
    typeLabel: T.found,
    website: 'https://www.feduf.it',
    location: 'Milano',
    year: 2022,
    summary: s('Digital transformation della Fondazione ABI per l’educazione finanziaria.', 'Digital transformation of the ABI foundation for financial education.'),
    impact: WIP,
    impactUndisclosed: true,
    description: s(
      'Marketing automation, digital marketing ed e-learning per aumentare l’impatto della Fondazione e il numero di cittadini formati sulla gestione delle proprie finanze.',
      'Marketing automation, digital marketing and e-learning to increase the Foundation’s impact and the number of citizens trained in managing their finances.',
    ),
  },
  {
    slug: 'finservice',
    client: 'Gruppo Finservice',
    project: 'Scouting',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.gruppofinservice.com',
    location: 'Mantova',
    year: 2020,
    summary: s('Scouting tecnologico e database di startup per il gruppo.', 'Technology scouting and startup database for the group.'),
    impact: s('100+ startup in target, almeno 1 accordo commerciale', '100+ target startups, at least 1 commercial agreement'),
    description: s('Database di 100+ startup su cui il cliente ha gestito in autonomia contatti e negoziazioni.', 'A database of 100+ startups the client then contacted and negotiated with independently.'),
  },
  {
    slug: 'innovatec',
    client: 'Innovatec',
    project: 'Corporate venture capital',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://innovatec.it', // group site, checked 2026-12-23 (innovatecventure.it no longer resolves since 2026-11-18)
    location: 'Milano',
    year: 2022,
    summary: s('Creazione e gestione del CVC di un’azienda cleantech quotata.', 'Set-up and management of the CVC of a listed cleantech company.'),
    impact: NDA,
    impactUndisclosed: true,
    description: s(
      'Con le nostre startup abbiamo seguito numerosi progetti di innovazione interna e open innovation di gruppo, tra cui la creazione di un fondo di corporate venture capital da 4 M€ per investire in startup cleantech B2B.',
      'Together with our startups we ran several internal and group open innovation projects, including a €4M corporate venture capital fund investing in B2B cleantech startups.',
    ),
  },
  {
    slug: 'intesa-off',
    client: 'Intesa Sanpaolo',
    project: 'Officine Formative',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.officineformative.it',
    location: 'Milano / Torino / Napoli',
    year: 2012,
    summary: s('Ideazione e gestione di una startup school aziendale.', 'Design and management of a corporate startup school.'),
    impact: s('300+ startup formate', '300+ startups trained'),
    description: s(
      'Abbiamo partecipato all’ideazione della startup school Officine Formative e curato ricerca (60+ startup candidate per ognuna delle 8 edizioni), selezione e formazione in aula. Contributor saltuari delle attività di Startup Initiative.',
      'We helped design the Officine Formative startup school and handled sourcing (60+ applicant startups for each of 8 editions), selection and classroom training. Occasional contributors to Startup Initiative.',
    ),
  },
  {
    slug: 'intesa-adottup',
    client: 'Intesa Sanpaolo / Confindustria',
    project: 'AdottUp',
    type: 'corporate',
    typeLabel: T.corporate,
    website: null, // 2026-11-18: adottup.it no longer resolves
    location: 'Napoli',
    year: 2014,
    summary: s('Matchmaking tra la Piccola Industria di Confindustria e startup.', 'Matchmaking between Confindustria’s Piccola Industria and startups.'),
    impact: s('30+ startup coinvolte nel matching', '30+ startups in the matching'),
    description: s(
      'Ricerca di 100+ startup e matchmaking con PMI italiane tramite AdottUp: in parte formate con Officine Formative, in parte messe “in adozione” tramite la piattaforma della Piccola Industria (con relativo “manuale di adozione”).',
      'Sourcing of 100+ startups and matchmaking with Italian SMEs through AdottUp: some trained via Officine Formative, others put up “for adoption” through the Piccola Industria platform (with an “adoption manual”).',
    ),
  },
  {
    slug: 'oltre',
    client: 'Oltre Impact',
    project: 'Oltre 3',
    type: 'investor',
    typeLabel: T.vc,
    website: 'https://www.oltreimpact.com',
    location: 'Milano',
    year: 2021,
    summary: s('Advisor del terzo fondo (100 M€) del principale operatore di impact investing in Italia.', 'Advisor to the third fund (€100M) of Italy’s leading impact investor.'),
    impact: NDA,
    impactUndisclosed: true,
    description: s(
      'Abbiamo digitalizzato la piattaforma d’investimento e rivisto le procedure della SGR; supportiamo la ricerca e valutazione delle opportunità d’investimento e il portafoglio delle partecipate.',
      'We digitised the investment platform and revised the firm’s procedures; we support deal sourcing and evaluation and the portfolio companies.',
    ),
  },
  {
    slug: 'rcs',
    client: 'RCS',
    project: 'Corriere Innovazione',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://corriereinnovazione.corriere.it/',
    location: 'Milano',
    year: 2013,
    summary: s('Advisory per la creazione del verticale del Corriere sull’innovazione.', 'Advisory for the launch of Corriere della Sera’s innovation vertical.'),
    impact: s('24 uscite mensili, oltre 6M di lettori sui dorsi del Corriere + web + eventi', '24 monthly issues, 6M+ readers across Corriere supplements + web + events'),
    description: s(
      'Incarico biennale: contenuti (vision partner e contributor di una rubrica) e pianificazione strategica (business plan e piano strategico del progetto).',
      'A two-year engagement covering content (vision partner and column contributor) and strategic planning (business plan and project strategy).',
    ),
  },
  {
    slug: 'siamosoci',
    client: 'SiamoSoci (Azimut Group)',
    project: 'Mamacrowd',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://mamacrowd.com',
    location: 'Milano',
    year: 2023,
    summary: s('Creazione di un ecosistema di partner a supporto del dealflow della piattaforma di crowdfunding.', 'Building a partner ecosystem feeding the crowdfunding platform’s dealflow.'),
    impact: WIP,
    impactUndisclosed: true,
    description: s(
      'Dal database iniziale (700+ partner in Italia) ai materiali promozionali e legali per gli accordi di affiliazione, fino alla firma degli accordi, per garantire un flusso inbound di candidature pre-seed e seed.',
      'From the initial database (700+ partners in Italy) to promotional and legal materials for affiliation agreements and their signing, to secure an inbound flow of pre-seed and seed applications.',
    ),
  },
  {
    slug: 'startupitalia',
    client: 'StartupItalia',
    project: 'Marketing',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.startupitalia.eu',
    location: 'Milano',
    year: 2022,
    summary: s('Supporto continuativo in marketing strategico e operativo.', 'Ongoing strategic and operational marketing support.'),
    impact: NDA,
    impactUndisclosed: true,
    description: s(
      'Supporto a una delle principali testate dell’innovazione italiana nel marketing della value proposition e nello sviluppo di nuovi servizi per gli utenti.',
      'Support for one of Italy’s leading innovation media in marketing its value proposition and developing new services for its users.',
    ),
  },
  {
    slug: 'talent-garden',
    client: 'Talent Garden',
    project: 'Open Innovation Edu',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://talentgarden.com', // 2026-12-10: talentgarden.org redirects to talentgarden.com (official domain, as in Italian Rainforest)
    location: 'Milano',
    year: 2023,
    summary: s('Percorso formativo sull’open innovation e classe pilota per un cliente corporate.', 'Open innovation training path and a pilot class for a corporate client.'),
    impact: NDA,
    impactUndisclosed: true,
    description: s(
      'Progettazione ed erogazione di una giornata di formazione sulla corporate innovation per un cliente di Talent Garden e di ulteriori contenuti per la loro scuola.',
      'Design and delivery of a corporate innovation training day for a Talent Garden client, and further content for their school.',
    ),
  },
  {
    slug: 'tetra-pak',
    client: 'Tetra Pak Italia',
    project: 'Open innovation nel packaging',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.tetrapak.com/it-it',
    location: 'Bologna',
    year: 2018,
    summary: s('Formazione in aula (1 giornata) sull’open innovation applicata al packaging.', 'One day of classroom training on open innovation for packaging.'),
    impact: s('40 persone formate', '40 people trained'),
    description: s('Sensibilizzazione delle business unit aziendali sul mondo dell’innovazione e delle startup tecnologiche.', 'Raising awareness among business units of innovation and tech startups.'),
  },
  {
    slug: 'unicredit',
    client: 'UniCredit',
    project: 'Start Lab Fintech Accelerator',
    type: 'corporate',
    typeLabel: T.corporate,
    website: null, // 2026-12-23: unicreditstartlab.eu no longer works (503; checked by Charlotte)
    location: 'Milano',
    year: 2014,
    summary: s('Progettazione del primo pilota di corporate incubator e scouting del primo batch fintech.', 'Design of the first corporate incubator pilot and scouting of the first fintech batch.'),
    impact: s('90+ startup selezionate, 10 incubate', '90+ startups selected, 10 incubated'),
    description: s(
      'Abbiamo progettato UniCredit Start Lab – Fintech Accelerator e cercato le startup fintech per alimentarlo (il pilota non ha poi avuto seguito). Siamo contributor, mentor e formatori della Startup Academy sin dalla prima edizione.',
      'We designed UniCredit Start Lab – Fintech Accelerator and sourced fintech startups for it (the pilot was not continued). We have been contributors, mentors and trainers of the Startup Academy since its first edition.',
    ),
  },
  {
    slug: 'bicocca',
    client: 'Università di Milano-Bicocca',
    project: 'iBicocca',
    type: 'institution',
    typeLabel: T.inst,
    website: 'https://www.ibicocca.it',
    location: 'Milano',
    year: 2014,
    summary: s('Il Contamination Lab dell’Ateneo, trasversale a 14 dipartimenti e 33.000 studenti.', 'The university’s Contamination Lab, across 14 departments and 33,000 students.'),
    impact: s('10.000+ studenti coinvolti, 700+ ambassador, 200+ stage in startup', '10,000+ students involved, 700+ ambassadors, 200+ startup internships'),
    description: s(
      'Ideazione e gestione del programma per l’imprenditorialità degli studenti, con formazione e supporto alle idee d’impresa in cicli semestrali. Dal 2021 il progetto è passato ad altri e al team interno dell’Ateneo, che nel frattempo abbiamo formato.',
      'Design and management of the student entrepreneurship programme, with training and support for business ideas in semester cycles. Since 2021 the project has been handed over to other providers and to the university’s internal team, which we trained.',
    ),
  },
  {
    slug: 'vita',
    client: 'Vita Società Editoriale',
    project: 'Startup on demand',
    type: 'corporate',
    typeLabel: T.corporate,
    website: 'https://www.vita.it',
    location: 'Milano',
    year: 2022,
    summary: s('Studio di fattibilità e MVP per la digitalizzazione del non profit italiano.', 'Feasibility study and MVP for digitising the Italian non-profit sector.'),
    impact: WIP,
    impactUndisclosed: true,
    description: s(
      'Per la principale testata del terzo settore italiano stiamo sviluppando una “startup on demand” per la digital transformation del non profit.',
      'For the leading Italian third-sector publication we are developing a “startup on demand” for the digital transformation of non-profits.',
    ),
  },

  // ───────────── Added in the 2026-11-23 copy review: summary only, no website on record yet (logos: content/data/logos.ts) ─────────────
  ...(
    [
      ['almacube', 'Almacube', s('Advisory a supporto dello sviluppo dell’innovazione dell’Università di Bologna.', 'Advisory supporting the development of innovation at the University of Bologna.')],
      ['anatomage', 'Anatomage', s('Scouting tecnologico di startup a livello europeo nel settore VR e AR applicate in ambito medicale.', 'Europe-wide technology scouting of startups in VR and AR applied to medicine.')],
      ['azimut-libera-impresa', 'Azimut Libera Impresa', s('Supporto nella gestione delle startup in portfolio.', 'Support in managing its portfolio startups.')],
      ['blackship', 'Blackship', s('Advisory nella diffusione delle competenze di vendita B2B tra le startup italiane.', 'Advisory on spreading B2B sales skills among Italian startups.')],
      ['feltrinelli-education', 'Feltrinelli Education', s('Supporto nella creazione di contenuti formativi per aspiranti imprenditori.', 'Support in creating training content for aspiring entrepreneurs.')],
      ['real-bowl', 'Real Bowl', s('Fundraising advisory nei round in fase pre-seed e seed.', 'Fundraising advisory for its pre-seed and seed rounds.')],
      ['startup-bakery', 'Startup Bakery', s('Fundraising advisory nei round in fase pre-seed e seed di alcune startup del venture builder.', 'Fundraising advisory for the pre-seed and seed rounds of some of the venture builder’s startups.')],
    ] as const
  ).map(
    ([slug, client, summary]): AdvisoryProject => ({
      slug,
      client,
      project: null,
      type: null,
      typeLabel: null,
      website: null,
      location: null,
      year: null,
      summary,
      impact: null,
      description: null,
    }),
  ),
];

/** Shown although they have no logo or website on record yet (listed in the 2026-11-23 copy review) */
export const advisoryListedInCopy = new Set(['almacube', 'anatomage', 'azimut-libera-impresa', 'blackship', 'feltrinelli-education', 'real-bowl', 'startup-bakery']);
