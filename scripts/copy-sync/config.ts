/**
 * Copy sync — allowlist and safety limits (docs/google-docs-copy-sync.md §Protezione).
 * The sync may change ONLY string literals of the dictionaries below. Everything else — components, layout, forms,
 * CRM, privacy / cookie texts, consents, KPI and numeric figures, data files, Italian Rainforest — is out of reach.
 */

/** Official master document (Word .docx stored in Drive, read-only). */
export const MASTER_DOC_ID = '1lVs1gMbhq808PD1hpMwzI2GFAgmD3rCK';
export const MASTER_DOC_URL = `https://docs.google.com/document/d/${MASTER_DOC_ID}/edit`;

/** The only files the sync may write (besides its own state under content/copy-sync/). */
export const ALLOWED_FILES = /^content\/((it|en)\/(meta|ui|hero|benefits|founder|track|how|what|mantras|rainforest|proof|connect|faq|final|footer)|data\/(tribe|advisory|giveback))\.ts$/;

/** Popup texts of the data files (portfolio, advisory, Giveback): only these `{ it, en }` fields. */
export const DATA_FIELDS = ['summary', 'description', 'impact', 'note'] as const;

/** Sections (or sub-paths) never touched, even if their file is allowed. */
const DENIED_KEYS: RegExp[] = [
  /^(it|en)\.legal\./, // privacy and cookie policy
  /^(it|en)\.connect\.(forms?|fields|consent|privacy|newsletter\.(consent|privacy))/, // form fields, consents
  /\.(privacy|consent|cookie)[A-Za-z]*(\.|$)/i,
  /\.(href|url|link|src|icon|id|value|anchor|email|phone|track)$/i, // technical values, not copy
  /^(it|en)\.meta\.keywords\./,
];

/** Pure figures ("10+", "783", "15") are data, not copy: KPI and numbers stay out of the sync. */
const NUMERIC = /^[\s\d.,+%€$x×-]*$/;

export function isAllowedKey(id: string, currentText: string): boolean {
  if (DENIED_KEYS.some((r) => r.test(id))) return false;
  if (NUMERIC.test(currentText)) return false;
  const [locale, section] = id.split('.');
  return ALLOWED_FILES.test(section.startsWith('@') ? `content/data/${section.slice(1)}.ts` : `content/${locale}/${section}.ts`);
}

export const LIMITS = {
  /** a new text shorter than this share of the old one needs a human (probably a truncated read) */
  minLengthRatio: 0.25,
  /** more changed keys than this in one run → stop, nothing written (probably a broken read or a restructured doc) */
  maxChangesPerRun: 40,
};
