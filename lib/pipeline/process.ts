import 'server-only';
import {
  BREVO_LIST,
  BREVO_TEMPLATE,
  MAX_ATTEMPTS,
  WELCOME_SUBJECT,
  airtableEnabled,
  brevoEnabled,
  isTestEnvironment,
  mayEmail,
  nextRetry,
  rmAttributesEnabled,
  unsubMoveEnabled,
  welcomeEnabled,
  type PipelineTable,
} from './config';
import { moveUnsubscribed, upsertAirtable } from './airtable';
import { findSentByTag, removeFromList, sendTemplate, upsertContactInList } from './brevo';
import { getRow, selectRows, updateRow } from './store';
import type { RequestRow } from './requests';
import type { SubscriberRow } from './newsletter';

/**
 * The outbox: each row of the five tables carries its own state for every destination (airtable_sync_*,
 * brevo_sync_*, welcome_*). processRow() runs the steps that are due, right after the submission (in the background
 * of the request) and again from the retry job (/api/cron/crm-sync) for whatever failed — state is persisted in
 * Supabase, so nothing is lost when a serverless function stops. Airtable and Brevo are independent: one failing never
 * blocks the other. The welcome email waits for the Brevo contact (list membership), is claimed atomically and is never
 * re-sent blindly: a send whose answer was lost is looked up in Brevo by its tag.
 */
type Row = RequestRow | SubscriberRow;
const isNewsletter = (t: PipelineTable) => t === 'newsletter_subscribers';
const STALE_SENDING_MS = 15 * 60_000;

export interface StepReport {
  airtable?: string;
  brevo?: string;
  welcome?: string;
  skipped?: string;
}

async function airtableStep(table: PipelineTable, row: Row): Promise<string> {
  if (!airtableEnabled()) return 'disabled';
  if (!['PENDING', 'ERROR'].includes(row.airtable_sync_status) || row.airtable_sync_attempts >= MAX_ATTEMPTS) return 'done';
  // transferred to the master and removed from staging (lib/pipeline/master.ts): never recreate the staging record
  if ((row as { staging_deleted_at?: string | null }).staging_deleted_at) return 'done(transferred)';
  let move = false;
  if (isNewsletter(table)) {
    const s = row as SubscriberRow;
    // a confirmed subscriber who unsubscribes: moved to NEWSLETTER RM UNSUBSCRIBED USERS (switch), else the record in
    // SUBSCRIBED is updated (STATUS 2 = UNSUBSCRIBED)
    move = s.subscription_status === 'UNSUBSCRIBED' && (!!s.airtable_record_id || s.double_opt_in_confirmed === true) && unsubMoveEnabled();
    // only confirmed subscribers go to Airtable; an unsubscribe updates (or moves) the record already there
    if (!move && s.subscription_status !== 'SUBSCRIBED' && !(s.subscription_status === 'UNSUBSCRIBED' && s.airtable_record_id)) return 'waiting';
  }
  const r = move ? await moveUnsubscribed(row as SubscriberRow) : await upsertAirtable(table, row);
  const attempts = row.airtable_sync_attempts + 1;
  await updateRow(table, row.id, r.ok
    ? // after a move the subscriber has no record left in SUBSCRIBED: a later re-subscribe creates a new one
      { airtable_sync_status: 'SYNCED', airtable_record_id: move ? null : r.recordId, airtable_synced_at: new Date().toISOString(), airtable_sync_error: null, airtable_sync_attempts: attempts }
    : { airtable_sync_status: 'ERROR', airtable_sync_error: r.error.slice(0, 200), airtable_sync_attempts: r.retryable ? attempts : MAX_ATTEMPTS, next_retry_at: nextRetry(attempts) });
  if (!r.ok) console.error('[pipeline] airtable', table, r.error);
  return r.ok ? (move ? 'moved' : 'synced') : `error:${r.error}`;
}

/** Rainmakers-only Brevo attributes (never Italian Rainforest's SUPABASE_ID / SOURCE_FORM). A form request is not a
 *  newsletter consent: RM_NEWSLETTER_CONSENT is set only from a confirmed Gocce subscription. */
function rmAttributes(table: PipelineTable, row: Row): Record<string, string | boolean | null> | undefined {
  if (!rmAttributesEnabled()) return undefined;
  const r = row as RequestRow;
  return {
    RM_SUPABASE_ID: `${table}:${row.id}`,
    RM_FORM: isNewsletter(table) ? 'Gocce di Innovazione' : String(r.form_payload?.form_label ?? ''),
    RM_SOURCE: String((row as { source?: string }).source ?? ''),
    RM_LANGUAGE: row.locale ?? null,
    RM_ORGANIZATION: (r.company_name as string | null | undefined) ?? null,
    ...(isNewsletter(table) ? { RM_NEWSLETTER_CONSENT: (row as SubscriberRow).subscription_status === 'SUBSCRIBED' } : {}),
  };
}

async function brevoStep(table: PipelineTable, row: Row): Promise<{ status: string; row: Row }> {
  if (!brevoEnabled()) return { status: 'disabled', row };
  if (!['PENDING', 'ERROR'].includes(row.brevo_sync_status) || row.brevo_sync_attempts >= MAX_ATTEMPTS) return { status: 'done', row };
  const listId = BREVO_LIST[table];
  let r: Awaited<ReturnType<typeof upsertContactInList>> | Awaited<ReturnType<typeof removeFromList>>;
  if (isNewsletter(table) && (row as SubscriberRow).subscription_status === 'UNSUBSCRIBED') r = await removeFromList(row.email, listId);
  else if (isNewsletter(table) && (row as SubscriberRow).subscription_status !== 'SUBSCRIBED') return { status: 'waiting', row };
  else r = await upsertContactInList({ email: row.email, firstName: row.first_name, lastName: row.last_name, listId, extra: rmAttributes(table, row) });
  const attempts = row.brevo_sync_attempts + 1;
  const contactId = r.ok && 'contactId' in r ? r.contactId : row.brevo_contact_id;
  const patch = r.ok
    ? { brevo_sync_status: 'SYNCED', brevo_contact_id: contactId ?? null, brevo_synced_at: new Date().toISOString(), brevo_sync_error: null, brevo_sync_attempts: attempts }
    : { brevo_sync_status: 'ERROR', brevo_sync_error: r.error.slice(0, 200), brevo_sync_attempts: r.retryable ? attempts : MAX_ATTEMPTS, next_retry_at: nextRetry(attempts) };
  await updateRow(table, row.id, patch);
  if (!r.ok) console.error('[pipeline] brevo', table, r.error);
  return { status: r.ok ? 'synced' : `error:${r.error}`, row: { ...row, ...patch } as Row };
}

async function welcomeStep(table: PipelineTable, row: Row): Promise<string> {
  if (!welcomeEnabled()) return 'disabled';
  if (isNewsletter(table) && (row as SubscriberRow).subscription_status !== 'SUBSCRIBED') return 'waiting';
  const tag = `rm-welcome-${table}-${row.id}`;
  // a send whose answer was lost: look it up instead of sending again
  if (row.welcome_status === 'SENDING') {
    if (!row.welcome_claimed_at || Date.now() - Date.parse(row.welcome_claimed_at) < STALE_SENDING_MS) return 'in_progress';
    const found = await findSentByTag(tag);
    if (!found.known) return 'unknown';
    await updateRow(table, row.id, found.messageId
      ? { welcome_status: 'SENT', welcome_message_id: found.messageId, welcome_sent_at: new Date().toISOString() }
      : { welcome_status: 'ERROR', welcome_error: 'answer_lost_not_sent', next_retry_at: nextRetry(row.welcome_attempts) });
    return found.messageId ? 'sent(recovered)' : 'error:answer_lost_not_sent';
  }
  if (!['PENDING', 'ERROR'].includes(row.welcome_status) || row.welcome_attempts >= MAX_ATTEMPTS) return 'done';
  if (row.brevo_sync_status !== 'SYNCED') return 'waiting_brevo';
  if (!mayEmail(row.email)) {
    await updateRow(table, row.id, { welcome_status: 'BLOCKED', welcome_error: 'preview_allowlist' });
    return 'blocked(preview allowlist)';
  }
  const templateId = BREVO_TEMPLATE[table];
  // atomic claim: only one process sends
  const claim = await updateRow<Row>(
    table,
    row.id,
    { welcome_status: 'SENDING', welcome_claimed_at: new Date().toISOString(), welcome_attempts: row.welcome_attempts + 1, welcome_template_id: templateId },
    '&welcome_status=in.(PENDING,ERROR)',
  );
  if (!claim.ok || !claim.data[0]) return 'claimed_elsewhere';
  const name = [row.first_name, row.last_name].filter(Boolean).join(' ') || null;
  const s = await sendTemplate({ templateId, email: row.email, name, subject: WELCOME_SUBJECT[table], tag, params: { FIRSTNAME: row.first_name ?? '', LASTNAME: row.last_name ?? '' } });
  // A timeout / 5xx may hide an accepted email: the row stays SENDING and, once stale, is looked up by its tag before
  // any new attempt (never a blind re-send). A 4xx is a real refusal: ERROR (retried with backoff, then given up).
  await updateRow(table, row.id, s.ok
    ? { welcome_status: s.simulated ? 'SIMULATED' : 'SENT', welcome_message_id: s.messageId, welcome_sent_at: new Date().toISOString(), welcome_error: null }
    : s.retryable
      ? { welcome_error: s.error.slice(0, 200), next_retry_at: new Date(Date.now() + STALE_SENDING_MS).toISOString() }
      : { welcome_status: 'ERROR', welcome_error: s.error.slice(0, 200), welcome_attempts: MAX_ATTEMPTS });
  if (!s.ok) console.error('[pipeline] welcome', table, s.error);
  return s.ok ? (s.simulated ? 'simulated' : 'sent') : s.retryable ? `unknown:${s.error}` : `error:${s.error}`;
}

/** Runs every due step for one row. Never throws. */
export async function processRow(table: PipelineTable, id: string): Promise<StepReport> {
  try {
    const row = await getRow<Row>(table, id);
    if (!row) return {};
    // Preview and Production share one Supabase project: each environment only ever touches its own rows
    // (is_test = Preview). Otherwise a Preview job would sync real people to Brevo / Airtable and block their welcome.
    if (row.is_test !== isTestEnvironment()) return { skipped: 'other_environment' };
    const [airtable, brevo] = await Promise.all([airtableStep(table, row), brevoStep(table, row)]);
    const welcome = await welcomeStep(table, brevo.row);
    return { airtable, brevo: brevo.status, welcome };
  } catch (err) {
    console.error('[pipeline] processRow failed', table, err instanceof Error ? err.message : 'error');
    return {};
  }
}

const TABLES: PipelineTable[] = ['corporate_innovation_requests', 'startup_acceleration_requests', 'giveback_requests', 'job_applications', 'newsletter_subscribers'];

/** Retry / reconciliation job: rows with a step still due (and whose backoff has passed), oldest first. */
export async function runPending(limitPerTable = 25) {
  const now = new Date().toISOString();
  const out: Record<string, { processed: number; reports: StepReport[] }> = {};
  for (const table of TABLES) {
    const due = `or=(airtable_sync_status.in.(PENDING,ERROR),brevo_sync_status.in.(PENDING,ERROR),welcome_status.in.(PENDING,ERROR,SENDING))`;
    const backoff = `and=(or(next_retry_at.is.null,next_retry_at.lte.${now}))`;
    const nl = isNewsletter(table) ? '&subscription_status=in.(SUBSCRIBED,UNSUBSCRIBED)' : '';
    const env = `&is_test=eq.${isTestEnvironment()}`;
    const r = await selectRows<{ id: string }>(table, `${due}&${backoff}${nl}${env}&select=id&order=created_at.asc&limit=${limitPerTable}`);
    if (!r.ok) {
      out[table] = { processed: 0, reports: [] };
      continue;
    }
    const reports: StepReport[] = [];
    for (const { id } of r.data) reports.push(await processRow(table, id));
    out[table] = { processed: r.data.length, reports };
  }
  return out;
}
