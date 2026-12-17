/**
 * Content governance (PRD §43, §53).
 * Every fact is VERIFIED, TO_VERIFY or PLACEHOLDER. Never invent content:
 * use one of the placeholder strings below instead.
 */
export type ContentStatus = 'VERIFIED' | 'TO_VERIFY' | 'PLACEHOLDER';

export const PH = {
  content: '[PLACEHOLDER — CONTENT REQUIRED]',
  statistic: '[STATISTIC TO VERIFY]',
  link: '[LINK TO BE PROVIDED]',
  whatsapp: '[WHATSAPP COMMUNITY LINK TO BE PROVIDED]',
  testimonial: '[TESTIMONIAL PLACEHOLDER]',
  provided: '[CONTENT TO BE PROVIDED]',
} as const;

const PLACEHOLDER_RE = /\[(PLACEHOLDER — CONTENT REQUIRED|STATISTIC TO VERIFY|LINK TO BE PROVIDED|WHATSAPP COMMUNITY LINK TO BE PROVIDED|TESTIMONIAL PLACEHOLDER|CONTENT TO BE PROVIDED|STATISTIC TO BE VERIFIED)\]/;

/**
 * Reader-facing interim text for a mandatory legal item (privacy / cookie pages) that is still PENDING LEGAL
 * CONFIRMATION (docs/legal/DOSSIER_LEGALE_2026-12-17.md). It keeps the contact channel visible instead of a bare
 * "[CONTENT TO BE PROVIDED]". It is still a placeholder for the tooling (isPlaceholder → listed by
 * `npm run check:placeholders`, never `publishable`), but PhText renders it as plain text, without the badge.
 */
export const PENDING_LEGAL = {
  it: 'In fase di definizione: per informazioni scrivi a info@rainmakers.it',
  en: 'Being finalised: for information write to info@rainmakers.it',
} as const;

export function isPendingLegal(value: string | null | undefined): boolean {
  return !!value && (value.includes(PENDING_LEGAL.it) || value.includes(PENDING_LEGAL.en));
}

export function isPlaceholder(value: string | null | undefined): boolean {
  return !value || PLACEHOLDER_RE.test(value) || isPendingLegal(value);
}

/** A value with its provenance, so reviewers can see where every fact comes from. */
export interface Fact<T> {
  value: T;
  status: ContentStatus;
  source?: string;
  note?: string;
}

export const fact = <T,>(value: T, status: ContentStatus, source?: string, note?: string): Fact<T> => ({
  value,
  status,
  source,
  note,
});

/** True only for facts that may be published as-is. */
export const publishable = <T,>(f: Fact<T>) => f.status === 'VERIFIED' && !(typeof f.value === 'string' && isPlaceholder(f.value));
