import 'server-only';
import { brevoConfig, brevoPost } from '@/lib/brevo/client';
import { dbRecordSync } from './db';
import { restSelect } from '@/lib/supabase/rest';

/**
 * Syncs Supabase → Brevo / Airtable (prepared 2026-11-11, OFF until switched on; Airtable gated by 0012 on 2026-11-26;
 * Brevo list sync wired to confirm / unsubscribe / daily job on 2026-11-27).
 *
 * Supabase is the source of truth. Every change queues a row in external_sync_status (sync_status 'pending'), written
 * by the database functions themselves (0010_crm.sql → crm_queue_sync). Nothing leaves the server until BOTH:
 *   • the switch is on: CRM_SYNC_BREVO_ENABLED=1 / CRM_SYNC_AIRTABLE_ENABLED=1, and
 *   • the credentials are set (BREVO_API_KEY + BREVO_GDI_LIST_ID; AIRTABLE_API_KEY + AIRTABLE_BASE_ID).
 * Until then each function returns 'disabled' without any network call and the queue simply waits.
 *
 * When enabling (docs/crm/README.md → "Attivare le sincronizzazioni"): a worker (Supabase Edge Function on a database
 * webhook, or a Vercel cron) reads the pending rows, loads the record (view crm_brevo_contacts for Brevo), calls the
 * function below and records the outcome with crm_record_sync. Retries: failed rows stay 'failed' with attempts + 1.
 */
export type SyncOutcome = 'disabled' | 'synced' | 'skipped' | 'failed';

export const brevoSyncEnabled = () => process.env.CRM_SYNC_BREVO_ENABLED === '1' && !!brevoConfig() && !!process.env.BREVO_GDI_LIST_ID;
export const airtableSyncEnabled = () =>
  process.env.CRM_SYNC_AIRTABLE_ENABLED === '1' && !!process.env.AIRTABLE_API_KEY && !!process.env.AIRTABLE_BASE_ID;

// ─────────────────────────────────────────────────────────────
// Brevo
// ─────────────────────────────────────────────────────────────

/** One row of the view public.crm_brevo_contacts */
export interface BrevoContactRow {
  supabase_contact_id: string;
  email: string;
  firstname: string | null;
  lastname: string | null;
  player_type: string | null;
  industry: string | null;
  country: string | null;
  interest_giveback: boolean;
  interest_ovb: boolean;
  interest_advisory: boolean;
  source_form: string;
  source_brand: string;
  newsletter_status: 'pending_confirmation' | 'subscribed' | 'unsubscribed' | null;
  in_newsletter_list: boolean;
}

/**
 * Brevo contact attributes (docs/crm/brevo-mapping.csv). Empty values are left out, never sent as blanks.
 * Account discovery 2026-11-27: SUPABASE_ID, FIRSTNAME, LASTNAME, INTEREST_*, SOURCE_FORM already exist and are reused;
 * PLAYER_TYPE, INDUSTRY, COUNTRY must be created (text) before CRM_SYNC_BREVO_ENABLED=1. Brand attribution is the list
 * itself (#6 "Lista iscritti Gocce di Innovazione", folder "Rainmakers"); the Brevo account is shared with Italian
 * Rainforest, so no brand-wide attribute is overwritten here.
 */
export function toBrevoAttributes(row: BrevoContactRow): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean | null> = {
    SUPABASE_ID: row.supabase_contact_id,
    FIRSTNAME: row.firstname,
    LASTNAME: row.lastname,
    PLAYER_TYPE: row.player_type,
    INDUSTRY: row.industry,
    COUNTRY: row.country,
    INTEREST_GIVEBACK: row.interest_giveback,
    INTEREST_OVB: row.interest_ovb,
    INTEREST_ADVISORY: row.interest_advisory,
    SOURCE_FORM: row.source_form,
  };
  return Object.fromEntries(Object.entries(attrs).filter(([, v]) => v !== null && v !== '')) as Record<string, string | boolean>;
}

/**
 * Projects the contact to Brevo. Only confirmed subscribers are ever created or added to the "Gocce di Innovazione"
 * list; an unsubscribed contact is removed from that list (POST /contacts/lists/{id}/contacts/remove), never deleted
 * (Brevo keeps its own blocklist). A contact who never confirmed is skipped.
 */
export async function syncContactToBrevo(row: BrevoContactRow): Promise<SyncOutcome> {
  if (!brevoSyncEnabled()) return 'disabled';
  const cfg = brevoConfig()!;
  const listId = Number(process.env.BREVO_GDI_LIST_ID);
  if (row.newsletter_status !== 'subscribed' && row.newsletter_status !== 'unsubscribed') {
    await dbRecordSync('contact', row.supabase_contact_id, 'brevo', 'skipped', null, 'not_confirmed');
    return 'skipped';
  }
  let ok: boolean;
  let reason: string | null = null;
  if (row.newsletter_status === 'subscribed') {
    const res = await brevoPost('/contacts', { email: row.email, attributes: toBrevoAttributes(row), listIds: [listId], updateEnabled: true }, cfg);
    // an existing contact is an update (updateEnabled); Brevo answers duplicate_parameter in some cases
    ok = res.ok || res.code === 'duplicate_parameter';
    if (!res.ok && !ok) reason = res.reason;
  } else {
    const res = await brevoPost(`/contacts/lists/${listId}/contacts/remove`, { emails: [row.email] }, cfg);
    // not in the list / unknown contact: nothing to remove
    ok = res.ok || res.code === 'invalid_parameter' || res.code === 'document_not_found';
    if (!res.ok && !ok) reason = res.reason;
  }
  await dbRecordSync('contact', row.supabase_contact_id, 'brevo', ok ? 'synced' : 'failed', null, reason);
  return ok ? 'synced' : 'failed';
}

/** Loads one contact from the view crm_brevo_contacts and projects it (best effort, right after confirm/unsubscribe). */
export async function syncBrevoContactById(contactId: string): Promise<SyncOutcome> {
  if (!brevoSyncEnabled()) return 'disabled';
  const r = await restSelect<BrevoContactRow>(`crm_brevo_contacts?supabase_contact_id=eq.${encodeURIComponent(contactId)}&select=*`);
  if (!r.ok || !r.data[0]) return 'failed'; // stays queued: the daily job retries
  return syncContactToBrevo(r.data[0]);
}

/** Brevo worker (daily job /api/cron/brevo-retry): pending/failed contacts of the Brevo queue, max 5 attempts each. */
export async function runBrevoSync(limit = 100) {
  if (!brevoSyncEnabled()) return { ok: true as const, disabled: true as const };
  const q = await restSelect<{ record_id: string }>(
    `external_sync_status?destination=eq.brevo&record_type=eq.contact&sync_status=in.(pending,failed)&attempts=lt.5&select=record_id&order=updated_at.asc&limit=${limit}`,
  );
  if (!q.ok) return { ok: false as const, error: 'queue_unavailable' };
  const counts = { synced: 0, skipped: 0, failed: 0 };
  for (const row of q.data) {
    const o = await syncBrevoContactById(row.record_id);
    if (o === 'synced' || o === 'skipped' || o === 'failed') counts[o]++;
  }
  return { ok: true as const, processed: q.data.length, ...counts };
}

/**
 * Brevo → Supabase unsubscribes (webhook "unsubscribed", to be configured in Brevo → Transactional/Marketing →
 * Webhooks). Prepared: app/api/webhooks/brevo/route.ts calls this only when the Brevo sync is enabled and the
 * request carries BREVO_WEBHOOK_SECRET. Returns the email to unsubscribe, or null if the event is not one.
 */
export function brevoUnsubscribeEmail(event: unknown): string | null {
  const e = event as { event?: unknown; email?: unknown };
  if (e?.event !== 'unsubscribed' || typeof e.email !== 'string') return null;
  const email = e.email.trim().toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length <= 254 ? email : null;
}

// ─────────────────────────────────────────────────────────────
// Airtable ("Rainmakers OS | CRM": an operational interface, not a second master database)
//
// Only two kinds of data ever reach Airtable (0012_airtable_gate.sql):
//   • public metrics: aggregates without personal fields (view crm_public_metrics → table "Public Metrics");
//   • contacts a team member approved by hand (crm_airtable_approve) and their primary organisation
//     (views crm_airtable_contacts / crm_airtable_organizations). No phone, message, form answers, documents, UTM or
//     newsletter consent data. Revoking an approval removes the Airtable record.
// Every record carries `supabase_id` (metrics: `metric_key`), the upsert key.
// ─────────────────────────────────────────────────────────────

/** Table names in the Airtable base (docs/crm/airtable-mapping.csv) */
export const AIRTABLE_TABLES = {
  contact: 'Contacts',
  organization: 'Organizations',
  metrics: 'Public Metrics',
} as const;
type AirtableRecordType = 'contact' | 'organization';

const airtableUrl = (table: string) =>
  `https://api.airtable.com/v0/${encodeURIComponent(process.env.AIRTABLE_BASE_ID!)}/${encodeURIComponent(table)}`;
const airtableHeaders = () => ({ Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}`, 'Content-Type': 'application/json' });

/** Upsert on supabase_id: a second form from the same person updates, never duplicates */
async function upsertAirtable(type: AirtableRecordType, supabaseId: string, fields: Record<string, unknown>): Promise<SyncOutcome> {
  if (!airtableSyncEnabled()) return 'disabled';
  try {
    const res = await fetch(airtableUrl(AIRTABLE_TABLES[type]), {
      method: 'PATCH',
      headers: airtableHeaders(),
      body: JSON.stringify({ records: [{ fields: { supabase_id: supabaseId, ...fields } }], performUpsert: { fieldsToMergeOn: ['supabase_id'] }, typecast: true }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => null)) as { records?: { id: string }[] } | null;
    const externalId = json?.records?.[0]?.id ?? null;
    await dbRecordSync(type, supabaseId, 'airtable', res.ok ? 'synced' : 'failed', externalId, res.ok ? null : `http_${res.status}`);
    return res.ok ? 'synced' : 'failed';
  } catch {
    await dbRecordSync(type, supabaseId, 'airtable', 'failed', null, 'network_error');
    return 'failed';
  }
}

/** Removes a record that is no longer allowed (approval revoked). Nothing to remove → 'skipped'. */
export async function removeFromAirtable(type: AirtableRecordType, supabaseId: string, externalId: string | null): Promise<SyncOutcome> {
  if (!airtableSyncEnabled()) return 'disabled';
  if (!externalId) {
    await dbRecordSync(type, supabaseId, 'airtable', 'skipped', null, 'not_approved');
    return 'skipped';
  }
  try {
    const res = await fetch(`${airtableUrl(AIRTABLE_TABLES[type])}/${encodeURIComponent(externalId)}`, {
      method: 'DELETE',
      headers: airtableHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    const gone = res.ok || res.status === 404;
    await dbRecordSync(type, supabaseId, 'airtable', gone ? 'skipped' : 'failed', gone ? null : externalId, gone ? 'removed' : `http_${res.status}`);
    return gone ? 'skipped' : 'failed';
  } catch {
    await dbRecordSync(type, supabaseId, 'airtable', 'failed', externalId, 'network_error');
    return 'failed';
  }
}

/** One row of the view public.crm_airtable_contacts (approved contacts only) */
export interface AirtableContact {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  language: string;
  player_type: string | null;
  organization_id: string | null;
  first_form_id: string;
  created_at: string;
  approved_at: string;
}
export const syncContactToAirtable = (c: AirtableContact) =>
  upsertAirtable('contact', c.id, {
    Email: c.email,
    'First name': c.first_name,
    'Last name': c.last_name,
    'Job title': c.job_title,
    Language: c.language,
    'Player type': c.player_type,
    'Organization supabase_id': c.organization_id,
    'First source form': c.first_form_id,
    'Created at': c.created_at,
    'Approved at': c.approved_at,
  });

/** One row of the view public.crm_airtable_organizations (primary organisation of an approved contact) */
export interface AirtableOrganization {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  country: string | null;
  city: string | null;
  player_types: string[];
}
export const syncOrganizationToAirtable = (o: AirtableOrganization) =>
  upsertAirtable('organization', o.id, {
    Name: o.name,
    Website: o.website,
    Industry: o.industry,
    Country: o.country,
    City: o.city,
    'Player types': o.player_types,
  });

/** One row of the view public.crm_public_metrics (aggregates, no personal field) */
export interface PublicMetric {
  metric_key: string;
  metric: 'form_submissions' | 'newsletter_subscribed';
  month: string;
  form_type: string | null;
  area: string | null;
  player_type: string | null;
  industry: string | null;
  country: string | null;
  language: string | null;
  submissions: number;
  contacts: number;
  organizations: number;
}

/** Upserts every metric row on metric_key, 10 records per request (Airtable limit). */
export async function syncPublicMetricsToAirtable(rows: PublicMetric[]): Promise<{ outcome: SyncOutcome; sent: number }> {
  if (!airtableSyncEnabled()) return { outcome: 'disabled', sent: 0 };
  let sent = 0;
  for (let i = 0; i < rows.length; i += 10) {
    const records = rows.slice(i, i + 10).map((m) => ({
      fields: {
        metric_key: m.metric_key,
        Metric: m.metric,
        Month: m.month,
        'Form type': m.form_type,
        Area: m.area,
        'Player type': m.player_type,
        Industry: m.industry,
        Country: m.country,
        Language: m.language,
        Submissions: m.submissions,
        Contacts: m.contacts,
        Organizations: m.organizations,
      },
    }));
    try {
      const res = await fetch(airtableUrl(AIRTABLE_TABLES.metrics), {
        method: 'PATCH',
        headers: airtableHeaders(),
        body: JSON.stringify({ records, performUpsert: { fieldsToMergeOn: ['metric_key'] }, typecast: true }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) return { outcome: 'failed', sent };
    } catch {
      return { outcome: 'failed', sent };
    }
    sent += records.length;
  }
  return { outcome: 'synced', sent };
}

interface QueueRow {
  record_type: string;
  record_id: string;
  external_id: string | null;
}

/**
 * Airtable worker (app/api/cron/airtable-sync). Off until CRM_SYNC_AIRTABLE_ENABLED=1 + credentials.
 * Reads the Airtable queue; for each row loads the record from the GATED views only, so a contact that is not (or no
 * longer) approved is removed, never sent. Rows of any other type are skipped. Then refreshes the public metrics.
 */
export async function runAirtableSync(limit = 50) {
  if (!airtableSyncEnabled()) return { ok: true as const, disabled: true as const };
  const q = await restSelect<QueueRow>(
    `external_sync_status?destination=eq.airtable&sync_status=in.(pending,failed)&attempts=lt.5&select=record_type,record_id,external_id&order=updated_at.asc&limit=${limit}`,
  );
  if (!q.ok) return { ok: false as const, error: 'queue_unavailable' };
  const counts = { synced: 0, skipped: 0, failed: 0 };
  const add = (o: SyncOutcome) => {
    if (o === 'synced' || o === 'skipped' || o === 'failed') counts[o]++;
  };
  for (const row of q.data) {
    if (row.record_type === 'contact') {
      const r = await restSelect<AirtableContact>(`crm_airtable_contacts?id=eq.${encodeURIComponent(row.record_id)}&select=*`);
      if (!r.ok) { counts.failed++; continue; }
      add(r.data[0] ? await syncContactToAirtable(r.data[0]) : await removeFromAirtable('contact', row.record_id, row.external_id));
    } else if (row.record_type === 'organization') {
      const r = await restSelect<AirtableOrganization>(`crm_airtable_organizations?id=eq.${encodeURIComponent(row.record_id)}&select=*`);
      if (!r.ok) { counts.failed++; continue; }
      add(r.data[0] ? await syncOrganizationToAirtable(r.data[0]) : await removeFromAirtable('organization', row.record_id, row.external_id));
    } else {
      // form_submission, newsletter_subscription, contact_organization: never sent to Airtable
      await dbRecordSync(row.record_type as Parameters<typeof dbRecordSync>[0], row.record_id, 'airtable', 'skipped', null, 'not_allowed');
      counts.skipped++;
    }
  }
  const m = await restSelect<PublicMetric>('crm_public_metrics?select=*');
  const metrics = m.ok ? await syncPublicMetricsToAirtable(m.data) : { outcome: 'failed' as const, sent: 0 };
  return { ok: true as const, processed: q.data.length, ...counts, metrics: metrics.sent, metricsOutcome: metrics.outcome };
}
