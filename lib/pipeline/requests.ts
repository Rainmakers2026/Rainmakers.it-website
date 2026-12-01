import 'server-only';
import { FORMS, PRIVACY_VERSION } from '@/lib/crm/forms';
import { readableFields } from '@/lib/crm/readable';
import { submissionData, type CrmForm } from '@/lib/crm/schema';
import { FORM_TABLE, isTestEnvironment, type RequestTable } from './config';
import { insertRow, selectRows } from './store';

/** Human label of each form, as written in Supabase (form_payload.form_label) and in the Airtable FORM field */
export const FORM_LABEL = {
  company: 'Innova la tua azienda',
  invest: 'Investi con noi',
  startup: 'Accelera la tua startup',
  giveback: 'Unisciti al Giveback',
  job: 'Lavora con noi',
} as const;

export interface RequestRow {
  id: string;
  created_at: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  locale: 'it' | 'en' | null;
  source: string;
  form_payload: Record<string, unknown>;
  privacy_acknowledged: boolean | null;
  privacy_acknowledged_at: string | null;
  privacy_notice_version: string | null;
  is_test: boolean;
  airtable_record_id: string | null;
  airtable_sync_status: string;
  airtable_sync_attempts: number;
  brevo_contact_id: number | null;
  brevo_sync_status: string;
  brevo_sync_attempts: number;
  welcome_status: string;
  welcome_attempts: number;
  welcome_claimed_at: string | null;
  welcome_message_id: string | null;
  next_retry_at: string | null;
  [column: string]: unknown;
}

export interface StoredDocument {
  path: string;
  name: string;
  size: number;
}

/** Row for the form's table: dedicated columns (readable labels) + the full answer set in form_payload */
export function buildRequestRow(data: CrmForm, ctx: { sourcePage?: string | null; document?: StoredDocument | null }): Record<string, unknown> {
  const def = FORMS[data.form];
  const r = readableFields(data);
  const now = new Date().toISOString();
  const test = isTestEnvironment();
  const common = {
    idempotency_key: data.idempotencyKey,
    email: data.email,
    first_name: data.firstName,
    last_name: data.lastName,
    phone: data.phone ?? null,
    locale: data.locale,
    privacy_acknowledged: true,
    privacy_acknowledged_at: now,
    privacy_notice_version: PRIVACY_VERSION,
    source: test ? 'RAINMAKERS WEBSITE (PREVIEW TEST)' : 'RAINMAKERS WEBSITE',
    is_test: test,
    form_payload: {
      form: data.form,
      form_id: def.id,
      form_label: FORM_LABEL[data.form],
      area: def.area,
      source_page: ctx.sourcePage ?? null,
      utm: data.utm ?? {},
      job_title: data.jobTitle ?? null,
      organization: data.organizationName ?? null,
      website: data.organizationWebsite ?? null,
      player_type: r['Tipo di player'] ?? null,
      industry: r['Settore'] ?? null,
      country: r['Paese'] ?? null,
      city: data.city ?? null,
      message: data.message ?? null,
      answers: submissionData(data),
      readable: r,
      document: ctx.document ?? null,
      document_link: data.documentLink ?? null,
      newsletter_opt_in: data.newsletterOptIn,
    },
  };
  const table = FORM_TABLE[data.form];
  if (table === 'corporate_innovation_requests') {
    return {
      ...common,
      company_name: data.organizationName ?? null,
      role: data.jobTitle ?? null,
      website: data.organizationWebsite ?? null,
      industry: r['Settore'] ?? null,
      innovation_challenge:
        [r['Obiettivo di innovazione'], r['Collaborazioni di interesse'], data.message].filter(Boolean).join(' — ') ||
        [r['Ticket di investimento'], r['Fasi di investimento'], r['Settori di investimento']].filter(Boolean).join(' — ') ||
        null,
    };
  }
  if (table === 'startup_acceleration_requests') {
    return {
      ...common,
      company_name: data.organizationName ?? null,
      website: data.organizationWebsite ?? null,
      industry: r['Settore'] ?? null,
      startup_stage: r['Fase della startup'] ?? null,
      description: [data.message, r['Bisogno principale'], r['Stato del fundraising']].filter(Boolean).join(' — ') || null,
      pitch_url: data.documentLink ?? null,
      pitch_storage_path: ctx.document?.path ?? null,
    };
  }
  if (table === 'giveback_requests') {
    return {
      ...common,
      company_name: data.organizationName ?? null,
      role: data.jobTitle ?? null,
      website: data.organizationWebsite ?? null,
      skills: r['Tipo di player'] ? `${r['Tipo di player']}${r['Settore'] ? ` · ${r['Settore']}` : ''}` : (r['Settore'] ?? null),
      interests: data.message ?? null,
      availability: r['Disponibilità'] ?? null,
      contribution: r['Contributo'] ?? null,
    };
  }
  return {
    ...common,
    role: r['Area di interesse'] ?? null,
    linkedin_url: data.linkedin ?? null,
    message: [r['Esperienza'] ? `Esperienza: ${r['Esperienza']}` : '', data.message ?? ''].filter(Boolean).join(' — ') || null,
    cv_storage_path: ctx.document?.path ?? null,
  };
}

export type InsertOutcome =
  | { ok: true; row: RequestRow; duplicate: boolean }
  | { ok: false; reason: 'not_configured' | 'error' };

/** Stores the request once: the same idempotency key (double click, retry) returns the stored row as a duplicate. */
export async function insertRequest(data: CrmForm, ctx: { sourcePage?: string | null; document?: StoredDocument | null }): Promise<InsertOutcome> {
  const table: RequestTable = FORM_TABLE[data.form];
  const r = await insertRow<RequestRow>(table, buildRequestRow(data, ctx));
  if (r.ok && r.data[0]) return { ok: true, row: r.data[0], duplicate: false };
  if (!r.ok && r.code === 'not_configured') return { ok: false, reason: 'not_configured' };
  if (!r.ok && (r.status === 409 || r.code === '23505')) {
    const existing = await selectRows<RequestRow>(table, `idempotency_key=eq.${encodeURIComponent(data.idempotencyKey)}&select=*`);
    if (existing.ok && existing.data[0]) return { ok: true, row: existing.data[0], duplicate: true };
  }
  console.error('[pipeline] insert failed', table, r.ok ? 'empty' : `${r.status} ${r.code ?? ''}`);
  return { ok: false, reason: 'error' };
}
