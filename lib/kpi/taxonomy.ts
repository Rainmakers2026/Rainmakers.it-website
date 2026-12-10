/**
 * Publication rules and taxonomy of the ecosystem figures, shared by Rainmakers and Italian Rainforest.
 *
 * RAINMAKERS OS (Airtable, table RAINMAKERS OS) is the master; Italian Rainforest is its public projection. These rules
 * are the SAME as the Italian Rainforest data layer, so the two sites always show the same perimeter:
 *   ItalianRainforest.it → src/lib/data/taxonomy.ts (CATEGORIES: key, source), src/lib/data/normalize.ts
 *   (normalizeRecord: STARTUP(S) out, TO VERIFY / ABROAD / unknown types out, inactive out; dedupe on the normalised
 *   name) and src/lib/data/shape-record.mjs (INACTIVE_STATUS, countries in REGION).
 * The two repositories cannot import each other: when the owner changes the taxonomy, update both files in the same
 * change (scripts/test-kpi.ts pins the 21 types, `npm run kpi:audit` reports any MAIN TYPE / STATUS value of the master
 * that these rules do not know).
 *
 * Public name of a type = its official ENGLISH name on both sites (never translated, never abbreviated).
 */

export type Family = 'personal' | 'business' | 'financial' | 'environmental';

export interface PlayerType {
  /** Stable key, the same as the Italian Rainforest category key (URLs, filters) */
  key: string;
  family: Family;
  /** Official name = the MAIN TYPE value of the master */
  label: string;
  /** Other spellings met in older exports (normalised comparison) */
  aliases: string[];
}

export const PLAYER_TYPES: readonly PlayerType[] = [
  // Personal enablers
  { key: 'university', family: 'personal', label: 'UNIVERSITY COURSES', aliases: ['CORSI UNIVERSITARI', 'CORSI UNIVERSITARI PUBBLICI'] },
  { key: 'training', family: 'personal', label: 'INFORMAL EDUCATION', aliases: ['FORMAZIONE INFORMALE', 'PERCORSI FORMATIVI PRIVATI', 'CORSI DI FORMAZIONE', 'TRAINING'] },
  { key: 'mentors', family: 'personal', label: 'MENTORS GROUPS', aliases: ['GRUPPI DI MENTOR', 'EMPOWERMENT PROGRAM', 'EMPOWERMENT PROGRAMS'] },
  { key: 'founders', family: 'personal', label: 'FOUNDERS GROUPS', aliases: ['GRUPPI DI FOUNDERS'] },
  // events, prizes, awards and competitions (also the Agenda 2027 events)
  { key: 'events', family: 'personal', label: 'EVENTS / PRIZES AND AWARDS', aliases: ['EVENTI / PREMI', 'EVENTI', 'PREMI', 'EVENTS'] },
  // Business enablers
  { key: 'incubator', family: 'business', label: 'PUBLIC INCUBATORS / ACCELERATORS', aliases: ['INCUBATORS / ACCELERATORS', 'INCUBATORI / ACCELERATORI PUBBLICI', 'INCUBATOR / ACCELERATOR'] },
  { key: 'private-incubator', family: 'business', label: 'PRIVATE INCUBATORS / ACCELERATORS', aliases: ['INCUBATORI / ACCELERATORI PRIVATI'] },
  { key: 'venture-builder', family: 'business', label: 'VENTURE BUILDERS / STARTUP STUDIOS', aliases: ['VENTURE BUILDER / STARTUP STUDIO', 'VENTURE BUILDER', 'STARTUP STUDIO', 'STARTUP STUDIO / VENTURE BUILDER', 'VENTURE BUILDER/STARTUP STUDIO'] },
  { key: 'venture-clients', family: 'business', label: 'VENTURE CLIENTS', aliases: ['VENTURE CLIENT'] },
  // Financial enablers
  { key: 'vc', family: 'financial', label: 'VC FUNDS', aliases: ['VC', 'INVESTOR'] },
  { key: 'angels', family: 'financial', label: 'BUSINESS ANGEL NETWORKS', aliases: ['BUSINESS ANGEL NETWORK', 'BAN', 'BAN/CLUB DEAL', 'BAN / CLUB DEAL'] },
  { key: 'regional-finance', family: 'financial', label: 'RDFIS (REGIONAL DEVELOPMENT FINANCIAL INSTITUTIONS)', aliases: ['FINANZIARIE REGIONALI'] },
  { key: 'cvc', family: 'financial', label: 'CORPORATE VENTURE CAPITAL', aliases: ['CVC'] },
  { key: 'crowdfunding', family: 'financial', label: 'EQUITY CROWDFUNDING PLATFORMS', aliases: ['PIATTAFORME EQUITY CROWDFUNDING', 'CROWDFUNDING', 'CROWDFUNDING PLATFORM'] },
  { key: 'family-office', family: 'financial', label: 'FAMILY OFFICES / HOLDINGS', aliases: ['FAMILY OFFICES', 'FAMILY OFFICE'] },
  { key: 'banks', family: 'financial', label: 'STARTUP BANKS', aliases: ['BANCHE PER STARTUP'] },
  // Environmental enablers
  { key: 'institution', family: 'environmental', label: 'INSTITUTIONS', aliases: ['ISTITUZIONI', 'INSTITUTION'] },
  { key: 'media', family: 'environmental', label: 'MEDIA', aliases: ['MEDIA & COMMUNITIES'] },
  { key: 'associations', family: 'environmental', label: 'CATEGORY ASSOCIATIONS', aliases: ['ASSOCIAZIONI DI CATEGORIA', 'ASSOCIATIONS', 'ASSOCIATION'] },
  { key: 'science-parks', family: 'environmental', label: 'SCIENCE & TECHNOLOGY PARKS', aliases: ['PARCHI SCIENTIFICI TECNOLOGICI', 'PST', 'SCIENCE PARK'] },
  { key: 'coworking', family: 'environmental', label: 'COWORKING SPACES', aliases: ['COWORKING'] },
];

/** MAIN TYPE values that are known but never public */
export const STARTUP_TYPES = new Set(['STARTUP', 'STARTUPS']);
/** Holding buckets the owner empties by reclassifying: known, never public (Italian Rainforest, 2026-12-09) */
export const HOLDING_TYPES = new Set(['TO VERIFY', 'ABROAD']);
/** STATUS of the master: English (current choices ACTIVE / INACTIVE) or Italian (older exports) */
export const INACTIVE_STATUS = /^(INACTIVE|INATTIVO|NON ATTIVO|CLOSED)\b/;
export const ACTIVE_STATUS = /^(ACTIVE|ATTIVO)$/;

/** Spaces and case normalised, as in Italian Rainforest (sourceKey) */
export const typeKey = (raw: string) => raw.normalize('NFKC').toUpperCase().replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim();

const BY_SOURCE = new Map<string, PlayerType>(PLAYER_TYPES.flatMap((t) => [t.label, ...t.aliases].map((s) => [typeKey(s), t] as const)));
export const TYPE_BY_KEY = new Map(PLAYER_TYPES.map((t) => [t.key, t]));

export type TypeClass = { kind: 'public'; type: PlayerType } | { kind: 'startup' } | { kind: 'holding' } | { kind: 'unknown' } | { kind: 'empty' };

export function classifyType(raw: string): TypeClass {
  const k = typeKey(raw);
  if (!k) return { kind: 'empty' };
  if (STARTUP_TYPES.has(k)) return { kind: 'startup' };
  if (HOLDING_TYPES.has(k)) return { kind: 'holding' };
  const type = BY_SOURCE.get(k);
  return type ? { kind: 'public', type } : { kind: 'unknown' };
}

/** Every MAIN TYPE value these rules recognise (public types, their aliases, startups, holding buckets) */
export const KNOWN_TYPE_VALUES = new Set([...BY_SOURCE.keys(), ...STARTUP_TYPES, ...HOLDING_TYPES]);

/** Organisation name key for duplicates: the same normalisation as Italian Rainforest (normName) */
export const nameKey = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');

/** The 20 Italian regions (key = Italian Rainforest region slug) */
export const REGIONS: readonly { key: string; it: string }[] = [
  { key: 'abruzzo', it: 'Abruzzo' },
  { key: 'basilicata', it: 'Basilicata' },
  { key: 'calabria', it: 'Calabria' },
  { key: 'campania', it: 'Campania' },
  { key: 'emilia-romagna', it: 'Emilia-Romagna' },
  { key: 'friuli-venezia-giulia', it: 'Friuli-Venezia Giulia' },
  { key: 'lazio', it: 'Lazio' },
  { key: 'liguria', it: 'Liguria' },
  { key: 'lombardia', it: 'Lombardia' },
  { key: 'marche', it: 'Marche' },
  { key: 'molise', it: 'Molise' },
  { key: 'piemonte', it: 'Piemonte' },
  { key: 'puglia', it: 'Puglia' },
  { key: 'sardegna', it: 'Sardegna' },
  { key: 'sicilia', it: 'Sicilia' },
  { key: 'toscana', it: 'Toscana' },
  { key: 'trentino-alto-adige', it: 'Trentino-Alto Adige' },
  { key: 'umbria', it: 'Umbria' },
  { key: 'valle-d-aosta', it: "Valle d'Aosta" },
  { key: 'veneto', it: 'Veneto' },
];

const slug = (v: string) => v.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const REGION_BY_SLUG = new Map<string, string>(REGIONS.map((r) => [r.key, r.key]));
for (const [alias, key] of [
  ['trentino-alto-adige-sudtirol', 'trentino-alto-adige'],
  ['trentino-sudtirol', 'trentino-alto-adige'],
  ['friuli-venezia-giulia', 'friuli-venezia-giulia'],
  ['valle-daosta', 'valle-d-aosta'],
  ['vallee-d-aoste', 'valle-d-aosta'],
  ['piamonte', 'piemonte'],
  ['lombardy', 'lombardia'],
  ['tuscany', 'toscana'],
  ['sicily', 'sicilia'],
  ['sardinia', 'sardegna'],
  ['apulia', 'puglia'],
] as const)
  REGION_BY_SLUG.set(alias, key);

const NOT_A_COUNTRY = /^(italy|italia|n-a|na|tbd|to-verify|da-verificare|unknown|sconosciut[ao]|-)$/;

/**
 * REGION of the master → where the organisation is based. A value that is not an Italian region is its country
 * (owner, 2026-12-09: abroad players carry the country in REGION). Empty or placeholder → unknown.
 */
export function placeOf(raw: string): { kind: 'italy'; region: string | null } | { kind: 'abroad'; country: string } | { kind: 'unknown' } {
  const v = raw.trim();
  if (!v) return { kind: 'unknown' };
  const s = slug(v);
  const region = REGION_BY_SLUG.get(s);
  if (region) return { kind: 'italy', region };
  if (s === 'italy' || s === 'italia') return { kind: 'italy', region: null };
  if (NOT_A_COUNTRY.test(s) || !/^\p{L}[\p{L} .'’-]{1,40}$/u.test(v)) return { kind: 'unknown' };
  return { kind: 'abroad', country: v.toUpperCase().replace(/\s+/g, ' ') };
}
