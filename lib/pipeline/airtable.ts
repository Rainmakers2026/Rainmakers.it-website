import 'server-only';
import { AIRTABLE_BASE, AIRTABLE_FORBIDDEN, AIRTABLE_NEWSLETTER_UNSUB_TABLE, AIRTABLE_TABLE, airtableToken, type PipelineTable } from './config';
import type { RequestRow } from './requests';
import type { SubscriberRow } from './newsletter';

/**
 * Supabase → Airtable staging base. Upsert on "SUPABASE ID": a retry updates the same record, never a second one.
 * Only the fields filled from the site are sent: the review fields (APPROVAZIONE MANUALE, REVIEW STATUS, REVIEWER,
 * NOTE INTERNE, MASTER …) are never written, so manual work in Airtable is kept. Field names as in the base
 * (discovered on 2026-12-01); select fields are written with existing options only (no typecast on those).
 */
const testMark = (row: { is_test?: boolean }) => (row.is_test ? '[TEST PREVIEW] ' : '');
const p = (row: RequestRow) => row.form_payload as Record<string, unknown> & { readable?: Record<string, string>; form_label?: string };
const lang = (row: { locale: string | null }) => (row.locale === 'en' ? 'EN' : 'IT');
const date = (iso: string | null) => (iso ? iso.slice(0, 19).replace('T', ' ') : '');

export function airtableFields(table: PipelineTable, row: RequestRow | SubscriberRow): Record<string, unknown> {
  if (table === 'newsletter_subscribers') {
    const s = row as SubscriberRow;
    return {
      'SUPABASE ID': s.id,
      Name: `${testMark(s)}${[s.first_name, s.last_name].filter(Boolean).join(' ') || s.email}`,
      EMAIL: s.email,
      'FIRST NAME': s.first_name ?? '',
      'LAST NAME': s.last_name ?? '',
      'SOURCE FORM': 'GOCCE DI INNOVAZIONE',
      LANGUAGE: lang(s),
      'NEWSLETTER CONSENT': s.newsletter_consent === true,
      'CONSENT DATE': s.newsletter_consent_at,
      'CONSENT VERSION': s.newsletter_consent_version,
      'PRIVACY VERSION': s.privacy_notice_version,
      'DOUBLE OPT-IN': s.double_opt_in_confirmed === true,
      'DOUBLE OPT-IN CONFIRMATION DATE': s.double_opt_in_confirmed_at,
      'STATUS 2': s.subscription_status,
      'BREVO CONTACT ID': s.brevo_contact_id ? String(s.brevo_contact_id) : '',
      'LAST BREVO SYNC': s.brevo_synced_at,
    };
  }
  const r = row as RequestRow;
  const f = p(r);
  const rd = f.readable ?? {};
  const base = { 'SUPABASE ID': r.id, 'SUPABASE TABLE': table, FORM: `${testMark(r)}${f.form_label ?? ''}` };
  if (table === 'corporate_innovation_requests') {
    return {
      ...base,
      SOURCE: 'INNOVA LA TUA STARTUP', // the only option of this select in the base (label to be fixed by the team)
      LINGUA: lang(r),
      'NOME CONTATTO': r.first_name ?? '',
      'COGNOME CONTATTO': r.last_name ?? '',
      'TELEFONO CONTATTO': r.phone ?? '',
      'ORGANIZZAZIONE DICHIARATA': (r.company_name as string) ?? '',
      'SITO WEB DICHIARATO': (r.website as string) ?? '',
      'RUOLO CONTATTO': (r.role as string) ?? '',
      'SETTORE DICHIARATO': (r.industry as string) ?? '',
      'SFIDA DI INNOVAZIONE': (r.innovation_challenge as string) ?? '',
      'PRESA VISIONE PRIVACY': r.privacy_acknowledged === true,
      'VERSIONE PRIVACY': r.privacy_notice_version ?? '',
      EMAIL: r.email,
    };
  }
  if (table === 'startup_acceleration_requests') {
    return {
      ...base,
      SOURCE: 'ACCELERA LA TUA STARTUP',
      LINGUA: lang(r),
      'NOME CONTATTO': r.first_name ?? '',
      'COGNOME CONTATTO': r.last_name ?? '',
      'TELEFONO CONTATTO': r.phone ?? '',
      'ORGANIZZAZIONE DICHIARATA': (r.company_name as string) ?? '',
      'SITO WEB DICHIARATO': (r.website as string) ?? '',
      'SETTORE DICHIARATO': (r.industry as string) ?? '',
      'FASE STARTUP': (r.startup_stage as string) ?? '',
      'DESCRIZIONE STARTUP': (r.description as string) ?? '',
      'LINK PITCH': (r.pitch_url as string) ?? '',
      // private file: only its storage reference, never a public URL
      'RIFERIMENTO PITCH PRIVATO': r.pitch_storage_path ? `supabase://join-documents/${r.pitch_storage_path}` : '',
      'PRESA VISIONE PRIVACY': r.privacy_acknowledged ? `SI · ${date(r.privacy_acknowledged_at)}` : 'NO',
      'VERSIONE PRIVACY': r.privacy_notice_version ?? '',
      EMAIL: r.email,
    };
  }
  if (table === 'giveback_requests') {
    return {
      ...base,
      SOURCE: 'UNISCITI AL GIVEBACK',
      LINGUA: lang(r),
      'NOME CONTATTO': r.first_name ?? '',
      'COGNOME CONTATTO': r.last_name ?? '',
      'TELEFONO CONTATTO': r.phone ?? '',
      'ORGANIZZAZIONE DICHIARATA': (r.company_name as string) ?? '',
      'SITO WEB DICHIARATO': (r.website as string) ?? '',
      'RUOLO CONTATTO': (r.role as string) ?? '',
      COMPETENZE: (r.skills as string) ?? '',
      'INTERESSI GIVEBACK': (r.interests as string) ?? '',
      DISPONIBILITA: (r.availability as string) ?? '',
      'CONTRIBUTO PROPOSTO': (r.contribution as string) ?? '',
      'PRESA VISIONE PRIVACY': r.privacy_acknowledged ? 'SI' : 'NO',
      'VERSIONE PRIVACY': r.privacy_notice_version ?? '',
      'DATA PRIVACY': date(r.privacy_acknowledged_at),
      EMAIL: r.email,
    };
  }
  // WORK WITH US: only what is needed to handle the application; the CV stays private in Supabase Storage
  return {
    ...base,
    SOURCE: 'LAVORA CON NOI',
    LANGUAGE: lang(r),
    'CONTACT NAME': r.first_name ?? '',
    'CONTACT SURNAME': r.last_name ?? '',
    'TELEFONO CONTATTO': r.phone ?? '',
    EMAIL: r.email,
    'LINKEDIN PROFILE': (r.linkedin_url as string) ?? '',
    'AREA OF INTEREST': (r.role as string) ?? rd['Area di interesse'] ?? '',
    MESSAGE: (r.message as string) ?? '',
    CV: r.cv_storage_path ? `supabase://join-documents/${r.cv_storage_path}` : ((f.document_link as string) ?? ''),
    'PRESA VISIONE PRIVACY': r.privacy_acknowledged ? 'SI' : 'NO',
    'PRIVACY VERSION': r.privacy_notice_version ?? '',
    'DATA PRIVACY': date(r.privacy_acknowledged_at),
  };
}

export type AirtableOutcome = { ok: true; recordId: string } | { ok: false; error: string; retryable: boolean };

/** Upsert in the allowlisted staging table (never the master). */
export async function upsertAirtable(table: PipelineTable, row: RequestRow | SubscriberRow): Promise<AirtableOutcome> {
  const tableId = AIRTABLE_TABLE[table];
  if (!tableId || AIRTABLE_FORBIDDEN.has(tableId)) return { ok: false, error: 'table_not_allowed', retryable: false };
  const fields = Object.fromEntries(Object.entries(airtableFields(table, row)).filter(([, v]) => v !== null && v !== undefined));
  try {
    const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/${tableId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${airtableToken()}`, 'Content-Type': 'application/json' },
      // typecast lets "STATUS 2" / "SOURCE FORM" of the newsletter table take their values; the request tables' selects
      // receive their existing option
      body: JSON.stringify({ records: [{ fields }], performUpsert: { fieldsToMergeOn: ['SUPABASE ID'] }, typecast: table === 'newsletter_subscribers' }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => null)) as { records?: { id: string }[]; error?: { type?: string } } | null;
    if (res.ok && json?.records?.[0]?.id) return { ok: true, recordId: json.records[0].id };
    return { ok: false, error: `http_${res.status}${json?.error?.type ? `_${json.error.type}` : ''}`, retryable: res.status === 429 || res.status >= 500 };
  } catch {
    return { ok: false, error: 'network_error', retryable: true };
  }
}

/** Fields of NEWSLETTER RM UNSUBSCRIBED USERS (same set as the Italian Rainforest twin table, read 2026-12-22) */
export function unsubscribedFields(s: SubscriberRow): Record<string, unknown> {
  return {
    'UNSUB KEY': `${s.id}:${s.unsubscribed_at ?? ''}`,
    'SUPABASE ID': s.id,
    Name: `${testMark(s)}${[s.first_name, s.last_name].filter(Boolean).join(' ') || s.email}`,
    EMAIL: s.email,
    'FIRST NAME': s.first_name ?? '',
    'LAST NAME': s.last_name ?? '',
    'SOURCE FORM': 'GOCCE DI INNOVAZIONE',
    LANGUAGE: lang(s),
    'ORIGINAL CONSENT DATE': s.newsletter_consent_at,
    'CONSENT VERSION': s.newsletter_consent_version,
    'PRIVACY VERSION': s.privacy_notice_version,
    'REGISTRATION DATE': (s.created_at as string | undefined) ?? null,
    'UNSUBSCRIBE DATE': s.unsubscribed_at,
    // the link and the Brevo webhook both go through unsubscribe(): the channel is not stored in Supabase
    'UNSUBSCRIBE CHANNEL': 'LINK DISISCRIZIONE O BREVO',
    'UNSUBSCRIBE REASON': 'UNSUBSCRIBED',
    'STATUS 2': 'UNSUBSCRIBED',
    'BREVO CONTACT ID': s.brevo_contact_id ? String(s.brevo_contact_id) : '',
  };
}

type Call = { ok: true; status: number; json: Record<string, unknown> | null } | { ok: false; status: number; json: Record<string, unknown> | null };
async function call(method: string, path: string, body?: unknown): Promise<Call> {
  try {
    const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/${path}`, {
      method,
      headers: { Authorization: `Bearer ${airtableToken()}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    return { ok: res.ok, status: res.status, json };
  } catch {
    return { ok: false, status: 0, json: null };
  }
}
const callError = (c: Call) => ({ error: `http_${c.status}`, retryable: c.status === 0 || c.status === 429 || c.status >= 500 });

/**
 * Gocce unsubscribe, "move" (Charlotte, 2026-12-22): 1. upsert the history record in UNSUBSCRIBED on UNSUB KEY
 * (subscriber id + unsubscribe date: a retry never duplicates it, a later re-subscribe → unsubscribe adds a new one);
 * 2. read it back; 3. only then delete the subscriber's record(s) from SUBSCRIBED (by SUPABASE ID; none left = done).
 * A failure at any step leaves SUBSCRIBED untouched or half-cleaned, and the retry job runs the same steps again.
 */
export async function moveUnsubscribed(s: SubscriberRow): Promise<AirtableOutcome> {
  const subscribed = AIRTABLE_TABLE.newsletter_subscribers;
  if (AIRTABLE_FORBIDDEN.has(AIRTABLE_NEWSLETTER_UNSUB_TABLE) || AIRTABLE_FORBIDDEN.has(subscribed)) return { ok: false, error: 'table_not_allowed', retryable: false };
  if (!s.unsubscribed_at) return { ok: false, error: 'unsubscribed_at_missing', retryable: false };
  const fields = Object.fromEntries(Object.entries(unsubscribedFields(s)).filter(([, v]) => v !== null && v !== undefined));
  const up = await call('PATCH', AIRTABLE_NEWSLETTER_UNSUB_TABLE, { records: [{ fields }], performUpsert: { fieldsToMergeOn: ['UNSUB KEY'] }, typecast: true });
  const id = (up.json?.records as { id: string }[] | undefined)?.[0]?.id;
  if (!up.ok || !id) return { ok: false, ...callError(up) };
  const check = await call('GET', `${AIRTABLE_NEWSLETTER_UNSUB_TABLE}/${id}`);
  if (!check.ok) return { ok: false, error: `unsub_record_not_verified_${check.status}`, retryable: true };
  const q = new URLSearchParams({ filterByFormula: `{SUPABASE ID}="${s.id.replace(/"/g, '')}"`, pageSize: '10' });
  const found = await call('GET', `${subscribed}?${q}`);
  if (!found.ok) return { ok: false, ...callError(found) };
  for (const rec of (found.json?.records as { id: string }[] | undefined) ?? []) {
    const d = await call('DELETE', `${subscribed}/${rec.id}`);
    if (!d.ok && d.status !== 404) return { ok: false, ...callError(d) };
  }
  return { ok: true, recordId: id };
}
