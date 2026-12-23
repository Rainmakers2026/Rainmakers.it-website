/**
 * Rainmakers Tribe — startups created, co-founded or accelerated by Rainmakers.
 * Source: "Rainmakers — Company Overview", Milano, maggio 2025 (portfolio status, slide "Rainmakers Tribe")
 * and the detail sheets in the same document (©2023: FTE, revenue, founding year, HQ).
 * Figures are the latest available in the document (2023) and are shown with that date.
 */

export type TribeStatus = 'active' | 'exit' | 'minority' | 'writeoff';

export interface TribeCompany {
  slug: string;
  name: string;
  status: TribeStatus;
  sector: { it: string; en: string } | null;
  website: string | null;
  city: string | null;
  founded: number | null;
  fte: number | null;
  /** Latest available revenue, € thousands (2023 sheet) */
  revenueK: number | null;
  summary: { it: string; en: string };
  description: { it: string; en: string };
  /** Exit / status note */
  note?: { it: string; en: string };
  source: string;
}

const deck = 'Company Overview Rainmakers (maggio 2025; schede Tribe ©2023)';
const oldSite = 'rainmakers.it (2021) + Company Overview maggio 2025 (stato)';

const s = (it: string, en: string) => ({ it, en });

export const tribe: TribeCompany[] = [
  // ───────────── Active holdings (11; 2026-11-10: + Buy Buy Shop and Trade to World; 2026-10-23: Noonic and Verbalizza → exit, DIS, Mapadore and Ncode → write-off) ─────────────
  {
    slug: 'startup-geeks',
    name: 'Startup Geeks',
    status: 'active',
    sector: s('EduTech', 'EduTech'),
    website: 'https://www.startupgeeks.it',
    city: 'Mantova',
    founded: 2020,
    fte: 28,
    revenueK: 1050,
    summary: s('Forma nuovi imprenditori con divulgazione, formazione, network e incubazione.', 'Creates new entrepreneurs through outreach, training, networking and incubation.'),
    description: s(
      'Azienda full remote che ha l’obiettivo di fondare nuovi imprenditori. Il progetto cardine è Startup Builder, programma di incubazione online per idee e startup in fase di validazione (pre-MVP), che tra il 2020 e il 2021 ha supportato oltre 250 progetti. Con workshop, formazione e consulenze di open innovation aiuta anche le corporate a essere più innovative.',
      'A fully remote company whose goal is to create new entrepreneurs. Its flagship is Startup Builder, an online incubation programme for ideas and startups in validation (pre-MVP), which supported more than 250 projects in 2020–2021. Through workshops, training and open innovation consulting it also helps corporates become more innovative.',
    ),
    source: deck,
  },
  {
    slug: 'trovabando',
    name: 'Trovabando',
    status: 'active',
    sector: s('Finanza agevolata', 'Public funding'),
    website: 'https://www.trovabando.it',
    city: 'Roma',
    founded: 2014,
    fte: 9,
    revenueK: 350,
    summary: s('SaaS che trova i bandi e le agevolazioni pubbliche giusti per ogni impresa.', 'SaaS that finds the right public grants and incentives for each company.'),
    description: s(
      'Startup innovativa fondata da docenti del dipartimento di Studi Aziendali dell’Università Roma Tre e da consulenti aziendali. Aiuta PMI, startup innovative, aspiranti imprenditori e consulenti a trovare fondi europei, bandi e agevolazioni pubbliche grazie a un SaaS con algoritmo proprietario.',
      'An innovative startup founded by lecturers of the Business Studies department of Roma Tre University and business consultants. It helps SMEs, innovative startups, aspiring entrepreneurs and their advisors find EU funds, calls and public incentives through a SaaS with a proprietary algorithm.',
    ),
    source: deck,
  },
  {
    slug: 'easysea',
    name: 'Easysea',
    status: 'active',
    sector: s('Nautica', 'Marine'),
    website: 'https://www.easysea.org',
    city: 'Napoli',
    founded: 2019,
    fte: 4,
    revenueK: 300,
    summary: s('Accessori tecnologici e di design per la nautica, venduti in 96 paesi.', 'Technology and design accessories for sailing, sold in 96 countries.'),
    description: s(
      'Punta a diventare la “Apple dell’accessoristica per la nautica”, lanciando ogni anno nuovi accessori tecnologici e di design, a partire da Flipper, una manovella pieghevole per winch. I prodotti sono venduti in 96 nazioni (95,5% fuori dall’Italia), con fatturato raddoppiato ogni anno dalla fondazione; nel 2023 ha attivato la distribuzione B2B accanto al canale B2C online.',
      'Aims to become “the Apple of sailing accessories”, launching new technology and design accessories every year, starting with Flipper, a folding winch handle. Products are sold in 96 countries (95.5% outside Italy) and revenue has doubled every year since founding; in 2023 it added B2B distribution to its online B2C channel.',
    ),
    source: deck,
  },
  {
    slug: 'mercurion',
    name: 'Mercurion',
    status: 'writeoff', // 2026-11-23 copy review (was active)
    sector: s('Logistica / E-commerce', 'Logistics / E-commerce'),
    website: null,
    city: 'Teggiano (SA)',
    founded: 2023,
    fte: 2,
    revenueK: null,
    summary: s('Servizi di logistica integrata per gli e-commerce.', 'Integrated logistics services for e-commerce.'),
    description: s(
      'Si rivolge ai titolari di e-commerce, permettendo di delegare al 100% la logistica e accompagnandoli verso l’azzeramento delle emissioni di CO2 delle spedizioni. Stocca e assicura gratuitamente la merce dei clienti nel proprio magazzino.',
      'Serves e-commerce owners, letting them fully outsource logistics and guiding them towards zero CO2 emissions on shipping. It stores and insures customers’ goods in its warehouse free of charge.',
    ),
    source: deck,
  },
  // Added on 2026-11-10 (team request), logos supplied as images. Short texts from the logo and the public website:
  // to be confirmed by the team, like status, city and founding year.
  {
    slug: 'buy-buy-shop',
    name: 'Buy Buy Shop',
    status: 'active',
    sector: s('Retail automatico', 'Automated retail'),
    website: null,
    city: null,
    founded: null,
    fte: null,
    revenueK: null,
    summary: s('Negozi con vending machine, aperti a ogni ora.', 'Shops with vending machines, open around the clock.'),
    description: s(
      'Progetto di open venture building nel retail automatico: punti vendita con distributori automatici, per acquistare in autonomia a qualsiasi ora.',
      'An open venture building project in automated retail: shops with vending machines, where customers buy on their own at any hour.',
    ),
    source: 'Team Rainmakers (2026-11-10)',
  },
  {
    slug: 'trade-to-world',
    name: 'Trade to World',
    status: 'active',
    sector: s('Marketplace B2B', 'B2B marketplace'),
    website: 'https://tradeto.world/',
    city: null,
    founded: null,
    fte: null,
    revenueK: null,
    summary: s('Marketplace B2B che rende facile l’export, per un commercio equo e sostenibile.', 'A B2B marketplace that makes exporting easy, for fair and sustainable trade.'),
    description: s(
      'Marketplace B2B “one stop” che mette in contatto buyer e seller all’ingrosso di molti settori, dall’agroalimentare all’automotive, insieme ai fornitori di servizi per le imprese, promuovendo un commercio equo e sostenibile.',
      'A “one stop” B2B marketplace connecting wholesale buyers and sellers across many industries, from food and agriculture to automotive, together with business service providers, while promoting fair and sustainable trade.',
    ),
    source: 'tradeto.world (2026-11-10)',
  },
  {
    slug: 'noonic',
    name: 'Noonic',
    // statuses updated on the team's request, 2026-10-23
    status: 'exit',
    sector: s('Marketing agency', 'Marketing agency'),
    website: 'https://www.noonic.com',
    city: 'Milano',
    founded: 2014,
    fte: 35,
    revenueK: 3301,
    summary: s('Agenzia di conversion marketing, growth marketing e sviluppo di prodotti digitali.', 'An agency for conversion marketing, growth marketing and digital product development.'),
    description: s(
      'Agenzia di conversion marketing e sviluppo di prodotti digitali con esperienza decennale, specializzata in funnel building, performance e growth marketing. Ha lavorato con clienti come Crédit Agricole e illimity e affiancato numerose startup nel lancio sul mercato e nella prototipazione della value proposition con MVP ad hoc.',
      'A conversion marketing and digital product agency with ten years of experience, specialised in funnel building, performance and growth marketing. It has worked with clients such as Crédit Agricole and illimity and helped many startups launch and prototype their value proposition with custom MVPs.',
    ),
    source: deck,
  },
  {
    slug: 'future-fashion',
    name: 'Future Fashion (DIS – Design Italian Shoes)',
    status: 'writeoff',
    sector: s('FashionTech', 'FashionTech'),
    website: 'http://www.futurefashionsolution.com', // 2026-11-18: the site has no HTTPS
    city: 'Macerata',
    founded: 2017,
    fte: 10,
    revenueK: 1200,
    summary: s('Tecnologia 3D per il commercio online; ha creato il brand DIS di scarpe su misura.', '3D technology for online retail; created the DIS made-to-order shoe brand.'),
    description: s(
      'Startup innovativa che vuole trasformare qualsiasi business in 3D: un team di 3D artist e web developer ottimizza la tecnologia 3D per il web, per esperienze d’acquisto integrabili nei sistemi aziendali. Nel 2017 ha creato DIS – Design Italian Shoes per testare la tecnologia su un caso reale: oggi è il servizio di scarpe personalizzate 100% Made in Italy più veloce al mondo, con un modello omnicanale gestito tramite MTOsuite.',
      'An innovative startup that wants to turn any business into 3D: a team of 3D artists and web developers optimises 3D for the web, creating shopping experiences that integrate with company systems. In 2017 it created DIS – Design Italian Shoes to test the technology on a real case: today it is the world’s fastest 100% Made in Italy custom shoe service, with an omnichannel model run on MTOsuite.',
    ),
    source: deck,
  },
  {
    slug: 'designwanted',
    name: 'DesignWanted',
    status: 'active',
    sector: s('Design / Content marketing', 'Design / Content marketing'),
    website: 'https://www.designwanted.com',
    city: 'Milano',
    founded: 2018,
    fte: 5,
    revenueK: 250,
    summary: s('Digital media company e content agency sul mondo del design.', 'Digital media company and content agency on the world of design.'),
    description: s(
      'Fondata da Patrick Abbattista e nata a Milano, è una risorsa per professionisti, studenti e menti curiose del design: fornisce a product e industrial designer strumenti e conoscenze per un progresso consapevole e sostenibile, con contenuti, approfondimenti, progetti e report. È testata giornalistica registrata e tramite i social raggiunge 1,5M di utenti al giorno.',
      'Founded by Patrick Abbattista and born in Milan, it is a resource for design professionals, students and curious minds: it gives product and industrial designers tools and knowledge for conscious, sustainable progress through content, insights, projects and reports. A registered news outlet, it reaches 1.5M users a day through social media.',
    ),
    source: deck,
  },
  {
    slug: 'verbalizza',
    name: 'Verbalizza',
    status: 'exit',
    sector: s('RegTech', 'RegTech'),
    website: 'https://www.verbalizza.com',
    city: 'Milano',
    founded: 2021,
    fte: 2,
    revenueK: 100,
    summary: s('Assemblee e CdA da remoto con verbale automatico.', 'Remote shareholder and board meetings with automatic minutes.'),
    description: s(
      'Nata dall’esigenza, emersa con il Covid, di svolgere assemblee ordinarie e straordinarie e CdA da remoto. Semplifica e automatizza l’organizzazione e lo svolgimento delle riunioni, con redazione del verbale automatica e contestuale.',
      'Born from the need, which emerged with Covid, to hold ordinary and extraordinary shareholder meetings and board meetings remotely. It simplifies and automates organising and running meetings, producing minutes automatically as the meeting happens.',
    ),
    source: deck,
  },
  {
    slug: 'zanze',
    name: 'Zanze XVI',
    status: 'active',
    sector: s('Ristorazione', 'Restaurants'),
    website: 'https://www.zanze.it',
    city: 'Venezia',
    founded: 2016,
    fte: 12,
    revenueK: 750,
    summary: s('L’“osteria elegante” dello chef Nicola Dinato, Stella Michelin 2021.', 'Chef Nicola Dinato’s “elegant osteria”, Michelin star in 2021.'),
    description: s(
      'Nasce dall’idea dello chef Nicola Dinato, che interpreta un nuovo concetto di ristorazione: l’osteria elegante. A Venezia, dopo l’acqua alta del 2019 e la pandemia, nel 2021 ha ricevuto la Stella Michelin. Sono previste nuove sedi internazionali per esportare questa visione gastronomica italiana.',
      'Created by chef Nicola Dinato around a new restaurant concept: the elegant osteria. Based in Venice, after the 2019 floods and the pandemic it was awarded a Michelin star in 2021. New international locations are planned to export this Italian culinary vision.',
    ),
    source: deck,
  },
  {
    slug: 'kampaay',
    name: 'Kampaay',
    status: 'active',
    sector: s('EventTech', 'EventTech'),
    website: 'https://www.kampaay.com',
    city: 'Milano',
    founded: 2019,
    fte: 62,
    revenueK: 3600,
    summary: s('Piattaforma per organizzare eventi aziendali in pochi click.', 'Platform to organise corporate events in a few clicks.'),
    description: s(
      'Piattaforma digitale per organizzare eventi aziendali in modo semplice: location, food & drink, format virtuali o di team building, allestimenti, servizi tecnici e personale, con preventivo scaricabile in autonomia o ordine diretto.',
      'A digital platform to organise corporate events easily: venues, food & drink, virtual or team-building formats, set-up, technical services and staff, with a self-service quote or direct order.',
    ),
    source: deck,
  },
  {
    slug: 'sano-e-sazio',
    name: 'Sano e Sazio',
    status: 'writeoff', // 2026-11-23 copy review (was active)
    sector: s('FoodTech', 'FoodTech'),
    website: null, // 2026-12-23: sanoesazio.com → sanoesazio.it no longer works (checked by Charlotte)
    city: 'Altamura',
    founded: 2019,
    fte: 4,
    revenueK: 50,
    summary: s('Produzione e vendita di snack salati iperproteici.', 'Makes and sells high-protein savoury snacks.'),
    description: s(
      'Nasce dall’esperienza dei soci nella panificazione e nella comunicazione e crea prodotti alimentari funzionali che, con uno stile di vita sano, riducono il senso di fame prima dei pasti e forniscono nutrienti adeguati. Ha sviluppato Spezza.fame, snack vegetale proteico arricchito con superfood come spirulina e moringa.',
      'Built on the founders’ experience in baking and communications, it creates functional foods that, with a healthy lifestyle, reduce hunger before meals and provide adequate nutrients. It developed Spezza.fame, a plant-based protein snack enriched with superfoods such as spirulina and moringa.',
    ),
    source: deck,
  },
  {
    slug: 'unconventional-road',
    name: 'Unconventional Road',
    status: 'writeoff', // 2026-11-23 copy review (was active)
    sector: s('TravelTech', 'TravelTech'),
    website: null, // 2026-11-18: unconventionalroad.it no longer resolves
    city: 'Milano',
    founded: 2020,
    fte: 4,
    revenueK: 50,
    summary: s('Social tourism alla scoperta delle più belle location italiane.', 'Social tourism discovering the most beautiful places in Italy.'),
    description: s(
      'Propone tour ed esperienze originali in eBike. Il cuore del progetto è l’impatto sociale: accessibilità (50% degli utenti over 60), 70% del giro d’affari a sostegno delle economie locali (guide, noleggiatori, agriturismi), turismo totalmente green e benefici per la salute dei partecipanti.',
      'Offers original eBike tours and experiences. Social impact is at its core: accessibility (50% of users are over 60), 70% of turnover supporting local economies (guides, rentals, farm stays), fully green tourism and health benefits for participants.',
    ),
    source: deck,
  },
  {
    slug: 'mapadore',
    name: 'Mapadore',
    status: 'writeoff',
    sector: s('Software house', 'Software house'),
    website: 'https://www.mapadore.com',
    city: 'Milano',
    founded: 2016,
    fte: 3,
    revenueK: 145,
    summary: s('Automazione dei processi con l’AI, in particolare per le forze vendita.', 'AI-driven process automation, especially for sales teams.'),
    description: s(
      'Software house specializzata nell’automazione e ottimizzazione dei processi business: con l’intelligenza artificiale offre strumenti guidati che potenziano i processi e bilanciano i carichi di lavoro, soprattutto delle forze vendita. Partner Salesforce, nominata “Cool Vendor” da Gartner nel 2018.',
      'A software house specialised in automating and optimising business processes: using artificial intelligence it provides guided tools that strengthen processes and balance workloads, especially for sales teams. A Salesforce partner, named a Gartner “Cool Vendor” in 2018.',
    ),
    source: deck,
  },
  {
    slug: 'ncode',
    name: 'Ncode',
    status: 'writeoff',
    sector: s('EduTech', 'EduTech'),
    website: 'https://www.ncode.it',
    city: 'Milano',
    founded: 2020,
    fte: 8,
    revenueK: 200,
    summary: s('La prima EduTech italiana verticale sul No Code.', 'Italy’s first EduTech focused on No Code.'),
    description: s(
      'Fondata da Lorenzo Lodigiani e Giuseppe Stranieri, forma nuove figure professionali sul No Code, metodologia visuale per creare app, siti e automazioni senza scrivere codice. Ha creato Ncode Academy, community di oltre 200 professionisti.',
      'Founded by Lorenzo Lodigiani and Giuseppe Stranieri, it trains new professionals in No Code, a visual way to build apps, websites and automations without writing code. It created Ncode Academy, a community of more than 200 professionals.',
    ),
    source: deck,
  },

  // ───────────── Exits (6 here + Noonic and Verbalizza above = 8, as in the 2026 deck) ─────────────
  {
    slug: 'impactscool',
    name: 'Edulia', // formerly Impactscool (team request, 2026-11-23); the slug stays for the portfolio references
    status: 'exit',
    sector: s('EduTech', 'EduTech'),
    website: 'https://edulia.it/',
    city: 'Roma',
    founded: 2017,
    fte: 6,
    revenueK: 400,
    summary: s('Scuola di digitale e futuro per le nuove generazioni.', 'A school of digital skills and the future for the next generations.'),
    description: s(
      'Formazione per giovani e adulti su temi di frontiera come tecnologie esponenziali, AI, stampa 3D, biotecnologie e genetica, con format offline e contenuti online: la “versione italiana” della Singularity University. Con l’ingresso in Treccani (Treccani Futura) ha ampliato la formazione online e offline su una platea molto ampia.',
      'Training for young people and adults on frontier topics such as exponential technologies, AI, 3D printing, biotech and genetics, offline and online: the “Italian version” of Singularity University. After joining Treccani (Treccani Futura) it expanded online and offline training to a very wide audience.',
    ),
    note: s('Exit: nata come Impactscool e acquisita da Treccani, oggi è Edulia.', 'Exit: founded as Impactscool and acquired by Treccani, now Edulia.'),
    source: deck,
  },
  {
    slug: 'coppa-landini',
    name: 'Coppa+Landini',
    status: 'exit',
    sector: s('Innovation advisory', 'Innovation advisory'),
    website: null,
    city: 'Milano',
    founded: 2010,
    fte: 15,
    revenueK: 500,
    summary: s('Agenzia di design driven innovation.', 'A design-driven innovation agency.'),
    description: s(
      'Agenzia di UX/UI e società di consulenza specializzata nel design thinking per progetti innovativi (sul modello di Frog o IDEO), in particolare in digital transformation, service design e innovation. Si è dedicata anche al venture building nell’industria creativa e culturale.',
      'A UX/UI agency and consultancy specialised in design thinking for innovation projects (in the vein of Frog or IDEO), especially digital transformation, service design and innovation. It also did venture building in the creative and cultural industries.',
    ),
    note: s('Exit: acquisita da Gellify nel 2017.', 'Exit: acquired by Gellify in 2017.'),
    source: deck,
  },
  {
    slug: 'crowdchicken',
    name: 'CrowdChicken',
    status: 'exit',
    sector: s('Crowdfunding', 'Crowdfunding'),
    website: null,
    city: 'Milano',
    founded: 2010,
    fte: 3,
    revenueK: 80,
    summary: s('Piattaforma CMS per iniziative di crowdfunding donation based.', 'A CMS platform for donation-based crowdfunding initiatives.'),
    description: s(
      'Piattaforma che genera piattaforme di crowdfunding per conto terzi in white label (dopo l’exit solo in modalità B2B2B), come CA Crowd for Life. Un team interno fa formazione e consulenza sulle campagne di crowdfunding per massimizzare la raccolta e ottimizzare l’uso dei dati dei donatori.',
      'A platform that builds white-label crowdfunding platforms for third parties (B2B2B only after the exit), such as CA Crowd for Life. An internal team provides training and consulting on crowdfunding campaigns to maximise fundraising and make better use of donor data.',
    ),
    note: s('Exit: Gellify, 2017.', 'Exit: Gellify, 2017.'),
    source: deck,
  },
  {
    slug: 'instilla',
    name: 'Instilla',
    status: 'exit',
    sector: s('Marketing agency', 'Marketing agency'),
    website: 'https://www.instilla.it',
    city: 'Milano',
    founded: 2015,
    fte: 85,
    revenueK: 3993,
    summary: s('Consulenza digitale e digital marketing; exit tramite MBO nel 2020.', 'Digital consultancy and digital marketing; exit via MBO in 2020.'),
    description: s(
      'Società di consulenza digitale con forte vena strategica e competenze specialistiche: progetti digitali multicanale, digital marketing e digital transformation, customer journey orientati a obiettivi strategici. Tra i clienti TIM, Generali Assicurazioni e Nexi.',
      'A digital consultancy with a strong strategic streak and specialist skills: multichannel digital projects, digital marketing and digital transformation, customer journeys designed around strategic goals. Clients include TIM, Generali Assicurazioni and Nexi.',
    ),
    note: s('Exit: management buy-out nel 2020.', 'Exit: management buy-out in 2020.'),
    source: deck,
  },
  {
    slug: 'this-is-not-a-sushi-bar',
    name: 'This is not a sushi bar',
    status: 'exit',
    sector: s('Food delivery', 'Food delivery'),
    website: null, // 2026-11-18: thisisnotasushibar.com no longer resolves
    city: 'Milano',
    founded: 2007,
    fte: 21,
    revenueK: 2400,
    summary: s('La prima catena di sushi a domicilio di alta qualità a Milano; exit nel 2020.', 'Milan’s first high-quality sushi delivery chain; exit in 2020.'),
    description: s(
      'Prima catena di sushi che nel 2007 ha portato a Milano la consegna a domicilio della cucina giapponese di alta qualità, crescendo fino a coprire tutta la città con una base clienti fidelizzata e coinvolta nella community social del brand.',
      'The first sushi chain to bring high-quality Japanese food delivery to Milan in 2007, growing to cover the whole city with a loyal customer base engaged in the brand’s social community.',
    ),
    note: s('Exit: Mega Holding (Marco Boroli), già socio investitore, nel 2020.', 'Exit: Mega Holding (Marco Boroli), an existing investor, in 2020.'),
    source: deck,
  },
  {
    slug: 'backbone',
    name: 'Backbone',
    status: 'exit',
    sector: s('Finance & controlling', 'Finance & controlling'),
    website: 'https://www.backbone.biz',
    city: 'Treviso',
    founded: 2021,
    fte: 10,
    revenueK: 650,
    summary: s('Business plan, pianificazione finanziaria e controllo di gestione per startup.', 'Business plans, financial planning and controlling for startups.'),
    description: s(
      'Aiuta le startup a definire il business plan, testare business model, identificare e controllare i KPI di crescita, farsi selezionare nei migliori programmi di accelerazione (es. Y Combinator), raccogliere round e vendere in modo profittevole. Servizi: business plan, pianificazione finanziaria e tesoreria, cruscotto per monitorare la performance, revisione contabile.',
      'Helps startups define their business plan, test business models, identify and track growth KPIs, get into top accelerators (e.g. Y Combinator), raise rounds and sell profitably. Services: business plans, financial planning and treasury, performance dashboards, auditing.',
    ),
    note: s('Indicata come exit nel company overview 2025.', 'Listed as an exit in the 2025 company overview.'),
    source: deck,
  },

  // ───────────── Minority stakes (4) ─────────────
  // Descriptions added 2026-12-22 (approved by Charlotte), drafted from each company's official site; WAMI from the press
  // (wami.it shows no readable text). Status line "Partecipazione di minoranza" comes from the participation section.
  ...(
    [
      {
        name: 'Gellify',
        website: 'https://www.gellify.com',
        city: null,
        founded: null,
        summary: s('Sistemi di innovazione basati sull’AI per le imprese.', 'AI-driven innovation systems for companies.'),
        description: s(
          'GELLIFY progetta sistemi di innovazione basati sull’intelligenza artificiale che collegano strategia, tecnologia ed esecuzione, per trasformare le idee in un impatto di business concreto e scalabile. Lavora con le imprese su venturing e innovazione, strategia e trasformazione AI, dati, piattaforme digitali ed esperienze creative.',
          'GELLIFY designs AI-driven innovation systems that connect strategy, technology and execution, turning ideas into real, scalable business impact. It works with companies on venturing and innovation, strategy and AI transformation, data, digital platforms and creative experience.',
        ),
        source: 'gellify.com (22/12/2026)',
      },
      {
        name: 'Startup Wise Guys',
        website: 'https://startupwiseguys.com',
        city: 'Tallinn',
        founded: 2012,
        summary: s('Fondi VC e acceleratori per startup B2B.', 'VC funds and accelerators for B2B startups.'),
        description: s(
          'Nata nel 2012 a Tallinn, in Estonia, Startup Wise Guys gestisce fondi di venture capital e programmi di accelerazione internazionali per founder di startup B2B, in settori come cybersecurity, fintech, SaaS e sostenibilità. Ha sostenuto oltre 800 founder, con più di 25 exit e oltre 460 milioni di euro raccolti dalle aziende in portafoglio.',
          'Founded in 2012 in Tallinn, Estonia, Startup Wise Guys runs international venture capital funds and accelerator programmes for B2B startup founders, in verticals such as cybersecurity, fintech, SaaS and sustainability. It has backed 800+ founders, with 25+ exits and over €460M raised by its portfolio companies.',
        ),
        source: 'startupwiseguys.com + /about (22/12/2026)',
      },
      {
        name: 'Airlite',
        website: 'https://www.airlite.com',
        city: null,
        founded: null,
        summary: s('Pittura ecologica che purifica l’aria.', 'Eco-friendly paint that purifies the air.'),
        description: s(
          'Airlite sviluppa una pittura ecologica a base minerale, per interni ed esterni, che sfrutta la luce per purificare l’aria e ridurre l’inquinamento, migliorando il benessere abitativo. È prodotta con energia rinnovabile e materiali riciclati.',
          'Airlite develops an eco-friendly mineral-based paint for indoor and outdoor use that uses light to purify the air and reduce pollution, improving wellbeing at home. It is made with renewable energy and recycled materials.',
        ),
        source: 'airlite.com (official description, 22/12/2026) + press (photocatalysis)',
      },
      {
        name: 'WAMI',
        website: null,
        city: 'Milano',
        founded: null,
        summary: s('Acqua minerale che finanzia acqua potabile per chi non ce l’ha.', 'Mineral water that funds drinking water for those without it.'),
        description: s(
          'Startup milanese, WAMI vende acqua minerale in confezioni riciclabili con un modello “buy one, give one”: ogni prodotto acquistato finanzia 100 litri di acqua potabile per comunità che ne sono prive, soprattutto in Africa, con progetti realizzati insieme a ONG partner.',
          'A Milan-based startup, WAMI sells mineral water in recyclable packaging with a “buy one, give one” model: every product bought funds 100 litres of drinking water for communities that lack it, mainly in Africa, through projects run with partner NGOs.',
        ),
        source: 'StartupItalia + Dealroom (22/12/2026)',
      },
    ] as const
  ).map(
    (c): TribeCompany => ({
      slug: c.name.toLowerCase().replace(/\s+/g, '-'),
      name: c.name,
      status: 'minority',
      sector: null,
      website: c.website,
      city: c.city,
      founded: c.founded,
      fte: null,
      revenueK: null,
      summary: c.summary,
      description: c.description,
      source: c.source,
    }),
  ),

  // ───────────── Write-offs (5 here + DIS, Mapadore and Ncode above) ─────────────
  {
    slug: 'chi-odia-paga',
    name: 'Chi Odia Paga',
    status: 'writeoff',
    sector: s('LegalTech', 'LegalTech'),
    website: null, // 2026-12-23: chiodiapaga.it answers 403 Forbidden (checked by Charlotte)
    city: 'Milano',
    founded: 2019,
    fte: 4,
    revenueK: 150,
    summary: s('LegalTech per tutelare le vittime di odio online.', 'LegalTech protecting victims of online hate.'),
    description: s(
      'Creata dallo startup studio di Rainmakers con l’advisory di LT42 e il supporto del fondo di impact investing Oltre Venture. Opera sulle condotte online illecite sul piano penale e civile, aiutando le vittime di odio online a tutelare i propri diritti, con legali competenti e un team di informatica forense.',
      'Created by the Rainmakers startup studio with advisory from LT42 and backing from impact fund Oltre Venture. It acts on unlawful online conduct under criminal and civil law, helping victims of online hate protect their rights with specialised lawyers and a digital forensics team.',
    ),
    source: deck,
  },
  {
    slug: 'robo-for-it',
    name: 'Robo for IT',
    status: 'writeoff',
    sector: s('Digital transformation', 'Digital transformation'),
    website: null, // 2026-11-18: roboforit.com no longer resolves
    city: 'Milano',
    founded: 2020,
    fte: 3,
    revenueK: 250,
    summary: s('Business transformation company con practice per vendite, delivery e service.', 'Business transformation company with sales, delivery and service practices.'),
    description: s(
      'Usa tecnologia, metodo ed execution per disegnare, implementare e avviare la trasformazione digitale, con practice dedicate: Robo for Sales, Robo for Delivery (logistica e delivery) e Robo for Service (supporto tecnico).',
      'Uses technology, method and execution to design, implement and launch digital transformation, with dedicated practices: Robo for Sales, Robo for Delivery (logistics and delivery) and Robo for Service (technical support).',
    ),
    source: deck,
  },
  {
    slug: 'fornace',
    name: 'Fornace',
    status: 'writeoff',
    sector: s('Comunicazione digitale', 'Digital communications'),
    website: null,
    city: null,
    founded: null,
    fte: null,
    revenueK: null,
    summary: s('Comunicazione digitale per i brand.', 'Digital communications for brands.'),
    description: s('Gestiva con visione e semplicità le esigenze di comunicazione digitale dei brand.', 'Handled brands’ digital communication needs with vision and simplicity.'),
    source: oldSite,
  },
  {
    slug: 'bidtotrip',
    name: 'BidToTrip',
    status: 'writeoff',
    sector: s('TravelTech', 'TravelTech'),
    website: null,
    city: null,
    founded: null,
    fte: null,
    revenueK: null,
    summary: s('Aste online per viaggi, hotel e vacanze di lusso.', 'Online auctions for luxury travel, hotels and holidays.'),
    // past tense (write-off; Charlotte, 2026-12-23)
    description: s('Era il primo sito di aste online dedicate a viaggi, hotel e vacanze di lusso in tutto il mondo.', 'It was the first online auction site for luxury travel, hotels and holidays worldwide.'),
    source: oldSite,
  },
  {
    slug: 'startuphome',
    name: 'Startup Home',
    status: 'exit', // 2026-11-23 copy review (was write-off)
    sector: s('Co-living', 'Co-living'),
    website: null,
    city: null,
    founded: null,
    fte: null,
    revenueK: null,
    summary: s('Co-living e co-working per startup in UK.', 'Co-living and co-working for startups in the UK.'),
    description: s(
      'Co-living per imprenditori e freelance, nato dall’idea che riunire persone appassionate nello stesso luogo sia la formula per l’innovazione.',
      'Co-living for entrepreneurs and freelancers, based on the idea that bringing passionate people together in one place is the recipe for innovation.',
    ),
    source: oldSite,
  },
];

export const tribeStats = {
  exits: tribe.filter((c) => c.status === 'exit').length,
  active: tribe.filter((c) => c.status === 'active').length,
  minority: tribe.filter((c) => c.status === 'minority').length,
  writeoff: tribe.filter((c) => c.status === 'writeoff').length,
};
