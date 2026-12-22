import 'server-only';
import { AIRTABLE_BASE, AIRTABLE_FORBIDDEN, AIRTABLE_TABLE, AIRTABLE_USERS_OUT_TABLE, BREVO_LIST, airtableToken, brevoEnabled, isTestEnvironment, usersOutEnabled, type RequestTable } from './config';
import { removeFromList } from './brevo';
import { deleteRow, getRow, updateRow } from './store';
import { deleteJoinDocument } from '@/lib/supabase/storage';

/**
 * Flow C of the CRM overview: Airtable staging → manual review → authorised transfer to the master RAINMAKERS OS →
 * staging cleanup after ≥ 24 h. Only the three player tables (INNOVATE YOUR COMPANY, ACCELERATE YOUR STARTUP,
 * JOIN THE GIVEBACK); WORK WITH US (HR) and the newsletter never reach the master.
 *
 * This is the ONLY code path allowed to write to the master, and only for a staging record that a reviewer has
 * approved (APPROVAZIONE MANUALE ticked) with an explicit MASTER ACTION (CREATE or UPDATE):
 *   - CREATE is refused when the master already has a matching player (same website domain or same normalised name);
 *   - UPDATE needs exactly one matching player and writes only the non-empty master fields of the staging record;
 *   - ambiguous matches, missing data or unknown MAIN TYPE options stop with MASTER SYNC STATUS = ERROR.
 * Cleanup deletes a staging record only when it is approved, SYNCED, has no error, its master record really exists,
 * TRANSFERRED AT is ≥ 24 h old and the original Supabase row exists and carries the same master record id (the
 * persistent transfer registry). The Supabase row is never deleted, and staging_deleted_at stops any re-sync.
 *
 * Switches: CRM_MASTER_TRANSFER_ENABLED=1 (default off), CRM_STAGING_CLEANUP=off|dry-run|delete (default dry-run).
 * Outside Production the target must be an isolated table (CRM_MASTER_TARGET_TABLE_ID) unless the team has
 * authorised the real master for a test (CRM_MASTER_REAL_TARGET_APPROVED=1); "[TEST PREVIEW]" records never go to
 * the real master. The Airtable token is base-wide: these allowlists are what keeps the other tables untouched.
 */

export const MASTER_TABLE = 'tblrIdWOLLeGADUuP'; // RAINMAKERS OS
export type PlayerTable = Extract<RequestTable, 'corporate_innovation_requests' | 'startup_acceleration_requests' | 'giveback_requests'>;
export const PLAYER_TABLES: PlayerTable[] = ['corporate_innovation_requests', 'startup_acceleration_requests', 'giveback_requests'];

/** The 16 fields of the master, filled by the reviewer in the staging record */
export const MASTER_FIELDS = [
  'COMPANY NAME', 'WEBSITE', 'REFERENCE', 'SHORT DESCRIPTION', 'INFORMATION SOURCE', 'MAIN TYPE', 'SECONDARY TYPE', 'ADDRESS',
  'REGION', 'CITY', 'EMAIL', 'PHONE', 'INDUSTRY', 'STATUS', 'GOOGLE MAPS LINK', 'LOGO',
] as const;
/** Declared values used when the reviewer left the master field empty (never invented data) */
const FALLBACK: Partial<Record<(typeof MASTER_FIELDS)[number], string>> = { 'COMPANY NAME': 'ORGANIZZAZIONE DICHIARATA', WEBSITE: 'SITO WEB DICHIARATO' };

export const CLEANUP_DELAY_MS = 24 * 3600_000;
const MAX_PER_RUN = 20;

const on = (v: string | undefined) => v === '1' || v === 'true';
export const masterTransferEnabled = () => on(process.env.CRM_MASTER_TRANSFER_ENABLED) && !!airtableToken();
export const cleanupMode = (): 'off' | 'dry-run' | 'delete' => {
  const v = (process.env.CRM_STAGING_CLEANUP || 'dry-run').toLowerCase();
  return v === 'delete' ? 'delete' : v === 'off' ? 'off' : 'dry-run';
};

/** Master target after the allowlist: the real master or an isolated test table — never a staging / other table */
export function masterTarget(): { ok: true; tableId: string; real: boolean } | { ok: false; error: string } {
  const override = (process.env.CRM_MASTER_TARGET_TABLE_ID || '').trim();
  const stagingIds = new Set(Object.values(AIRTABLE_TABLE));
  if (override && override !== MASTER_TABLE) {
    if (!/^tbl[A-Za-z0-9]{14}$/.test(override) || stagingIds.has(override)) return { ok: false, error: 'target_not_allowed' };
    return { ok: true, tableId: override, real: false };
  }
  if (isTestEnvironment() && !on(process.env.CRM_MASTER_REAL_TARGET_APPROVED)) return { ok: false, error: 'real_master_not_authorised_outside_production' };
  return { ok: true, tableId: MASTER_TABLE, real: true };
}

// ── Airtable helpers (rate-limited: the base is shared, 5 req/s per base) ──
type AtRecord = { id: string; fields: Record<string, unknown> };
type AtField = { name: string; type: string; options?: { choices?: { name: string }[] } };
const pause = () => new Promise((r) => setTimeout(r, Number(process.env.CRM_AIRTABLE_PAUSE_MS ?? 250)));

async function at<T>(method: string, path: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  await pause();
  try {
    const res = await fetch(`https://api.airtable.com/v0/${path}`, {
      method,
      headers: { Authorization: `Bearer ${airtableToken()}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => null)) as (T & { error?: { type?: string } }) | null;
    if (res.ok && json) return { ok: true, data: json };
    return { ok: false, status: res.status, error: `http_${res.status}${json?.error?.type ? `_${json.error.type}` : ''}` };
  } catch {
    return { ok: false, status: 0, error: 'network_error' };
  }
}

async function listAll(tableId: string, formula: string, max = MAX_PER_RUN): Promise<AtRecord[] | null> {
  const out: AtRecord[] = [];
  let offset: string | undefined;
  do {
    const q = new URLSearchParams({ filterByFormula: formula, pageSize: '100' });
    if (offset) q.set('offset', offset);
    const r = await at<{ records: AtRecord[]; offset?: string }>('GET', `${AIRTABLE_BASE}/${tableId}?${q}`);
    if (!r.ok) return null;
    out.push(...r.data.records);
    offset = r.data.offset;
  } while (offset && out.length < max);
  return out.slice(0, max);
}

async function schema(): Promise<Map<string, Map<string, AtField>> | null> {
  const r = await at<{ tables: { id: string; fields: AtField[] }[] }>('GET', `meta/bases/${AIRTABLE_BASE}/tables`);
  if (!r.ok) return null;
  return new Map(r.data.tables.map((t) => [t.id, new Map(t.fields.map((f) => [f.name, f]))]));
}

/** Value for a field of a given type; undefined = do not write (unknown field, unknown select option, empty) */
function coerce(field: AtField | undefined, value: unknown): unknown {
  if (!field || value === undefined || value === null) return undefined;
  switch (field.type) {
    case 'checkbox':
      return value === true || value === 'true' || value === 'APPROVED';
    case 'singleSelect':
      return field.options?.choices?.some((c) => c.name === value) ? value : undefined;
    case 'dateTime':
    case 'date':
      return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined;
    case 'formula':
    case 'rollup':
    case 'lookup':
    case 'createdTime':
    case 'lastModifiedTime':
      return undefined;
    default:
      return String(value);
  }
}

const text = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v === undefined || v === null ? '' : String(v)).trim();
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

export function normDomain(url: string): string {
  const s = url.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '');
  return s.split(/[/?#]/)[0].replace(/:\d+$/, '');
}
export function normName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\b(s\.?\s?r\.?\s?l\.?s?|s\.?\s?p\.?\s?a\.?|s\.?\s?a\.?\s?s\.?|s\.?\s?n\.?\s?c\.?|ltd|inc|gmbh|srls)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '');
}

/** Master fields built from the staging record (only non-empty values; MAIN TYPE checked against the master options) */
export function buildMasterFields(staging: Record<string, unknown>, masterSchema: Map<string, AtField>): { ok: true; fields: Record<string, unknown> } | { ok: false; error: string } {
  const fields: Record<string, unknown> = {};
  for (const name of MASTER_FIELDS) {
    const raw = text(staging[name]) || (FALLBACK[name] ? text(staging[FALLBACK[name]!]) : '');
    if (!raw) continue;
    const f = masterSchema.get(name);
    if (!f) continue;
    if (f.type === 'multipleSelects') {
      const allowed = new Set((f.options?.choices ?? []).map((c) => c.name));
      const values = raw.split(/[,;|]/).map((v) => v.trim().toUpperCase()).filter(Boolean);
      const unknown = values.filter((v) => !allowed.has(v));
      if (unknown.length) return { ok: false, error: `${name}: opzione non presente nel master (${unknown.join(', ')})` };
      fields[name] = values;
    } else fields[name] = raw;
  }
  if (!fields['COMPANY NAME']) return { ok: false, error: 'COMPANY NAME mancante' };
  return { ok: true, fields };
}

/** Master players matching the website domain or the normalised company name */
async function findMatches(targetId: string, fields: Record<string, unknown>): Promise<AtRecord[] | null> {
  const name = text(fields['COMPANY NAME']);
  const domain = fields.WEBSITE ? normDomain(text(fields.WEBSITE)) : '';
  const clauses = [`LOWER(TRIM({COMPANY NAME}))="${esc(name.toLowerCase())}"`];
  if (domain) clauses.push(`FIND("${esc(domain)}", LOWER({WEBSITE}))`);
  // a broad first filter on the server (also catches near names by their first word), the exact match in code
  const first = normName(name).slice(0, 6);
  if (first.length >= 4) clauses.push(`FIND("${esc(first)}", SUBSTITUTE(SUBSTITUTE(LOWER({COMPANY NAME})," ",""),".",""))`);
  const candidates = await listAll(targetId, `OR(${clauses.join(',')})`, 200);
  if (!candidates) return null;
  return candidates.filter((c) => {
    const cd = c.fields.WEBSITE ? normDomain(text(c.fields.WEBSITE)) : '';
    return (domain && cd === domain) || normName(text(c.fields['COMPANY NAME'])) === normName(name);
  });
}

async function writeStaging(stagingId: string, recordId: string, stagingSchema: Map<string, AtField>, values: Record<string, unknown>) {
  const fields = Object.fromEntries(
    Object.entries(values)
      .map(([k, v]) => [k, coerce(stagingSchema.get(k), v)] as const)
      .filter(([, v]) => v !== undefined),
  );
  return at('PATCH', `${AIRTABLE_BASE}/${stagingId}/${recordId}`, { fields });
}

export interface TransferReport {
  record: string;
  outcome: string;
  master?: string;
}

/** Transfer of approved staging records to the master (CREATE / UPDATE as authorised by the reviewer) */
export async function runMasterTransfer(): Promise<{ enabled: boolean; target?: string; tables: Record<string, TransferReport[] | string> }> {
  if (!masterTransferEnabled()) return { enabled: false, tables: {} };
  const target = masterTarget();
  if (!target.ok) return { enabled: true, tables: { error: target.error } };
  const sch = await schema();
  const masterSchema = sch?.get(target.tableId);
  if (!sch || !masterSchema) return { enabled: true, target: target.tableId, tables: { error: 'schema_unavailable' } };
  const tables: Record<string, TransferReport[] | string> = {};
  for (const table of PLAYER_TABLES) {
    const stagingId = AIRTABLE_TABLE[table];
    const stagingSchema = sch.get(stagingId) ?? new Map();
    const pending = await listAll(stagingId, `AND({APPROVAZIONE MANUALE}, {MASTER RECORD ID}="")`);
    if (!pending) {
      tables[table] = 'list_error';
      continue;
    }
    const reports: TransferReport[] = [];
    for (const rec of pending) reports.push(await transferOne(table, stagingId, stagingSchema, masterSchema, target, rec));
    tables[table] = reports;
  }
  return { enabled: true, target: target.real ? 'master' : 'isolated', tables };
}

async function transferOne(
  table: PlayerTable,
  stagingId: string,
  stagingSchema: Map<string, AtField>,
  masterSchema: Map<string, AtField>,
  target: { tableId: string; real: boolean },
  rec: AtRecord,
): Promise<TransferReport> {
  const fail = async (outcome: string, status = 'ERROR') => {
    // write only when it changes, so a record waiting for the reviewer is not touched every hour
    if (text(rec.fields['MASTER SYNC STATUS']) !== status || text(rec.fields['MASTER SYNC ERROR']) !== outcome)
      await writeStaging(stagingId, rec.id, stagingSchema, { 'MASTER SYNC STATUS': status, 'MASTER SYNC ERROR': outcome });
    return { record: rec.id, outcome: `${status.toLowerCase()}:${outcome}` };
  };
  if (text(rec.fields['SUPABASE TABLE']) && text(rec.fields['SUPABASE TABLE']) !== table) return fail('SUPABASE TABLE non coerente con la tabella staging');
  if (target.real && text(rec.fields.FORM).startsWith('[TEST PREVIEW]')) return fail('record di test: solo verso una tabella isolata');
  const action = text(rec.fields['MASTER ACTION']).toUpperCase();
  // REJECT / DELETE are exits, handled by runUsersOut (never a master write)
  if (EXIT_ACTIONS.has(action)) return { record: rec.id, outcome: 'skip:exit_action' };
  if (action !== 'CREATE' && action !== 'UPDATE') return fail('MASTER ACTION deve essere CREATE o UPDATE', 'NOT READY');
  const built = buildMasterFields(rec.fields, masterSchema);
  if (!built.ok) return fail(built.error);
  const matches = await findMatches(target.tableId, built.fields);
  if (!matches) return fail('ricerca duplicati non riuscita');

  let masterId: string;
  if (action === 'CREATE') {
    if (matches.length) return fail(`possibile duplicato nel master: ${matches.map((m) => m.id).join(', ')} (usare UPDATE)`);
    const c = await at<{ id: string }>('POST', `${AIRTABLE_BASE}/${target.tableId}`, { fields: built.fields });
    if (!c.ok) return fail(`creazione non riuscita (${c.error})`);
    masterId = c.data.id;
  } else {
    if (matches.length !== 1) return fail(matches.length ? `corrispondenza ambigua: ${matches.map((m) => m.id).join(', ')}` : 'nessun player corrispondente nel master');
    const u = await at<{ id: string }>('PATCH', `${AIRTABLE_BASE}/${target.tableId}/${matches[0].id}`, { fields: built.fields });
    if (!u.ok) return fail(`aggiornamento non riuscito (${u.error})`);
    masterId = matches[0].id;
  }
  // verify the master record really exists before marking the staging record
  const check = await at<{ id: string }>('GET', `${AIRTABLE_BASE}/${target.tableId}/${masterId}`);
  if (!check.ok) return fail(`record master ${masterId} non verificabile (${check.error})`);

  const now = new Date().toISOString();
  const w = await writeStaging(stagingId, rec.id, stagingSchema, {
    'MASTER RECORD ID': masterId,
    'MASTER SYNC STATUS': 'SYNCED',
    'MASTER SYNC ERROR': '',
    'TRANSFERRED AT': now,
    'REVIEW STATUS': 'APPROVED',
  });
  // persistent registry on the original Supabase row (kept forever; stops re-syncs after the cleanup)
  const supabaseId = text(rec.fields['SUPABASE ID']);
  if (supabaseId) {
    const s = await updateRow(table, supabaseId, { master_record_id: masterId, master_transferred_at: now });
    if (!s.ok) console.error('[master] registry update failed', table, s.status, s.code);
  }
  if (!w.ok) console.error('[master] staging write-back failed', table, w.error);
  return { record: rec.id, outcome: `${action.toLowerCase()}d${w.ok ? '' : ' (write-back error)'}`, master: masterId };
}

/** Staging cleanup ≥ 24 h after a verified transfer (dry-run unless CRM_STAGING_CLEANUP=delete) */
export async function runStagingCleanup(now = Date.now()): Promise<{ mode: string; tables: Record<string, TransferReport[] | string> }> {
  const mode = cleanupMode();
  if (mode === 'off' || !airtableToken()) return { mode: 'off', tables: {} };
  const target = masterTarget();
  const targetId = target.ok ? target.tableId : MASTER_TABLE;
  const tables: Record<string, TransferReport[] | string> = {};
  for (const table of PLAYER_TABLES) {
    const stagingId = AIRTABLE_TABLE[table];
    const rows = await listAll(stagingId, `AND({APPROVAZIONE MANUALE}, {MASTER SYNC STATUS}="SYNCED", {MASTER RECORD ID}!="")`, 50);
    if (!rows) {
      tables[table] = 'list_error';
      continue;
    }
    const reports: TransferReport[] = [];
    for (const rec of rows) {
      const masterId = text(rec.fields['MASTER RECORD ID']);
      const r = (outcome: string) => reports.push({ record: rec.id, outcome, master: masterId });
      const t = Date.parse(text(rec.fields['TRANSFERRED AT']));
      if (Number.isNaN(t)) { r('skip:transferred_at_missing'); continue; }
      if (now - t < CLEANUP_DELAY_MS) { r('skip:too_early'); continue; }
      if (text(rec.fields['MASTER SYNC ERROR'])) { r('skip:error_pending'); continue; }
      const supabaseId = text(rec.fields['SUPABASE ID']);
      if (!supabaseId || (text(rec.fields['SUPABASE TABLE']) && text(rec.fields['SUPABASE TABLE']) !== table)) { r('skip:supabase_reference_missing'); continue; }
      const row = await getRow<{ id: string; master_record_id?: string | null; staging_deleted_at?: string | null }>(table, supabaseId);
      if (!row) { r('skip:supabase_row_missing'); continue; }
      if (row.master_record_id !== masterId) { r('skip:registry_mismatch'); continue; }
      const m = await at<{ id: string }>('GET', `${AIRTABLE_BASE}/${targetId}/${masterId}`);
      if (!m.ok) { r(`skip:master_record_not_found(${m.error})`); continue; }
      if (mode === 'dry-run') { r('would_delete'); continue; }
      const mark = await updateRow(table, supabaseId, { staging_deleted_at: new Date(now).toISOString() });
      if (!mark.ok) { r('skip:registry_write_failed'); continue; }
      const d = await at<{ deleted: boolean }>('DELETE', `${AIRTABLE_BASE}/${stagingId}/${rec.id}`);
      r(d.ok ? 'deleted' : `error:${d.error}`);
    }
    tables[table] = reports;
  }
  return { mode, tables };
}

// ── Exits: RM - USERS OUT (Charlotte, 2026-12-22) ──────────────────────────────────────────────────────────────────────
/**
 * A reviewer sets MASTER ACTION in one of the four request staging tables (and writes their name in REVIEWER):
 *   REJECT → request rejected: a record in RM - USERS OUT (MOTIVO RIFIUTATA, with organisation, email and the reviewer's
 *            notes), then the staging record is deleted. The Supabase row stays (it is the register of what arrived).
 *   DELETE → erasure on request (GDPR): a record in RM - USERS OUT WITHOUT personal data (MOTIVO CANCELLAZIONE, ids and
 *            dates only), then the contact is removed from that form's Brevo list (never deleted: the account is shared
 *            with Italian Rainforest), the private document is deleted, the Supabase row is deleted, the staging record
 *            is deleted. A Gocce subscription with the same address is NOT touched (separate consent, own unsubscribe).
 * Order is safe and idempotent: the OUT record is looked up by OUT KEY (table:id) before being created and read back
 * before anything is erased; any failure → MASTER SYNC STATUS = ERROR + reason, retried at the next run.
 * Each environment only handles its own records ("[TEST PREVIEW]" / is_test in Preview). Switch CRM_USERS_OUT_ENABLED.
 */
export const EXIT_ACTIONS = new Set(['REJECT', 'DELETE']);
export const EXIT_TABLES: RequestTable[] = ['corporate_innovation_requests', 'startup_acceleration_requests', 'giveback_requests', 'job_applications'];
const STAGING_NAME: Record<RequestTable, string> = {
  corporate_innovation_requests: 'INNOVATE YOUR COMPANY',
  startup_acceleration_requests: 'ACCELERATE YOUR STARTUP',
  giveback_requests: 'JOIN THE GIVEBACK',
  job_applications: 'WORK WITH US',
};

type ExitRow = { id: string; created_at?: string; email?: string; is_test?: boolean; company_name?: string | null; pitch_storage_path?: string | null; cv_storage_path?: string | null; staging_deleted_at?: string | null };

/** Fields of the RM - USERS OUT record. CANCELLAZIONE carries no personal data (ids, dates, reviewer only). */
export function usersOutFields(table: RequestTable, rec: AtRecord, action: 'REJECT' | 'DELETE', row: ExitRow | null, now: string): Record<string, unknown> {
  const supabaseId = text(rec.fields['SUPABASE ID']);
  const mark = text(rec.fields.FORM).startsWith('[TEST PREVIEW]') ? '[TEST PREVIEW] ' : '';
  const common = {
    'OUT KEY': `${table}:${supabaseId}`,
    'SOURCE TABLE': STAGING_NAME[table],
    'SUPABASE TABLE': table,
    'SUPABASE ID': supabaseId,
    'STAGING RECORD ID': rec.id,
    'DATA RICHIESTA': row?.created_at ?? null,
    'DATA USCITA': now,
    REVIEWER: text(rec.fields.REVIEWER),
  };
  if (action === 'DELETE') return { ...common, Name: `${mark}CANCELLAZIONE – ${STAGING_NAME[table]}`, MOTIVO: 'CANCELLAZIONE' };
  const org = text(rec.fields['ORGANIZZAZIONE DICHIARATA']) || text(row?.company_name);
  const email = text(rec.fields.EMAIL) || text(row?.email);
  return {
    ...common,
    Name: `${mark}RIFIUTATA – ${org || email || STAGING_NAME[table]}`,
    MOTIVO: 'RIFIUTATA',
    ORGANIZZAZIONE: org,
    EMAIL: email || null,
    'NOTE REVISORE': text(rec.fields['NOTE INTERNE']) || text(rec.fields['INTERNAL NOTES']),
  };
}

export async function runUsersOut(now = new Date()): Promise<{ enabled: boolean; tables: Record<string, TransferReport[] | string> }> {
  if (!usersOutEnabled()) return { enabled: false, tables: {} };
  if (AIRTABLE_FORBIDDEN.has(AIRTABLE_USERS_OUT_TABLE)) return { enabled: true, tables: { error: 'table_not_allowed' } };
  const sch = await schema();
  if (!sch) return { enabled: true, tables: { error: 'schema_unavailable' } };
  const tables: Record<string, TransferReport[] | string> = {};
  for (const table of EXIT_TABLES) {
    const stagingId = AIRTABLE_TABLE[table];
    const pending = await listAll(stagingId, `OR(UPPER(TRIM({MASTER ACTION}))="REJECT", UPPER(TRIM({MASTER ACTION}))="DELETE")`);
    if (!pending) {
      tables[table] = 'list_error';
      continue;
    }
    const reports: TransferReport[] = [];
    for (const rec of pending) reports.push(await exitOne(table, stagingId, sch.get(stagingId) ?? new Map(), rec, now.toISOString()));
    tables[table] = reports;
  }
  return { enabled: true, tables };
}

async function exitOne(table: RequestTable, stagingId: string, stagingSchema: Map<string, AtField>, rec: AtRecord, now: string): Promise<TransferReport> {
  const fail = async (outcome: string, status = 'ERROR') => {
    if (text(rec.fields['MASTER SYNC STATUS']) !== status || text(rec.fields['MASTER SYNC ERROR']) !== outcome)
      await writeStaging(stagingId, rec.id, stagingSchema, { 'MASTER SYNC STATUS': status, 'MASTER SYNC ERROR': outcome });
    return { record: rec.id, outcome: `${status.toLowerCase()}:${outcome}` };
  };
  const action = text(rec.fields['MASTER ACTION']).toUpperCase() as 'REJECT' | 'DELETE';
  const isTestRecord = text(rec.fields.FORM).startsWith('[TEST PREVIEW]');
  // each environment handles only its own records (Preview: test records only; Production: never test records)
  if (isTestRecord !== isTestEnvironment()) return { record: rec.id, outcome: 'skip:other_environment' };
  const supabaseId = text(rec.fields['SUPABASE ID']);
  if (!supabaseId) return fail('SUPABASE ID mancante');
  if (text(rec.fields['SUPABASE TABLE']) && text(rec.fields['SUPABASE TABLE']) !== table) return fail('SUPABASE TABLE non coerente con la tabella staging');
  if (!text(rec.fields.REVIEWER)) return fail('REVIEWER mancante: chi rifiuta o cancella deve firmare', 'NOT READY');
  const row = await getRow<ExitRow>(table, supabaseId);
  if (row && row.is_test !== isTestEnvironment()) return fail('riga Supabase di un altro ambiente');

  // 1. the OUT record (looked up first: a retry never duplicates it and keeps the first exit date)
  const key = `${table}:${supabaseId}`;
  const existing = await listAll(AIRTABLE_USERS_OUT_TABLE, `{OUT KEY}="${esc(key)}"`, 5);
  if (!existing) return fail('lettura RM - USERS OUT non riuscita');
  let outId = existing[0]?.id;
  if (!outId) {
    const fields = Object.fromEntries(Object.entries(usersOutFields(table, rec, action, row, now)).filter(([, v]) => v !== null && v !== undefined && v !== ''));
    const c = await at<{ records: { id: string }[] }>('POST', `${AIRTABLE_BASE}/${AIRTABLE_USERS_OUT_TABLE}`, { records: [{ fields }], typecast: true });
    if (!c.ok || !c.data.records?.[0]?.id) return fail(`creazione in RM - USERS OUT non riuscita (${c.ok ? 'no_id' : c.error})`);
    outId = c.data.records[0].id;
  }
  const check = await at<{ id: string }>('GET', `${AIRTABLE_BASE}/${AIRTABLE_USERS_OUT_TABLE}/${outId}`);
  if (!check.ok) return fail(`record ${outId} in RM - USERS OUT non verificabile (${check.error})`);

  if (action === 'DELETE') {
    // 2. Brevo: out of this form's list only (the contact and its other lists stay: shared account)
    const email = text(row?.email) || text(rec.fields.EMAIL);
    if (email && brevoEnabled()) {
      const b = await removeFromList(email, BREVO_LIST[table]);
      if (!b.ok) return fail(`rimozione dalla lista Brevo ${BREVO_LIST[table]} non riuscita (${b.error})`);
    }
    // 3. private document, 4. Supabase row (only this environment's)
    if (row) {
      const doc = row.pitch_storage_path || row.cv_storage_path;
      if (doc && !(await deleteJoinDocument(doc))) return fail('cancellazione del documento non riuscita');
      const d = await deleteRow(table, supabaseId, `&is_test=eq.${isTestEnvironment()}`);
      if (!d.ok) return fail(`cancellazione della riga Supabase non riuscita (${d.status})`);
    }
  } else if (row && 'staging_deleted_at' in row) {
    // REJECT: the Supabase row stays; mark it so the sync never recreates the staging record (player tables)
    const m = await updateRow(table, supabaseId, { staging_deleted_at: now });
    if (!m.ok) return fail(`registro Supabase non aggiornato (${m.status})`);
  }

  // 5. staging record last (it carries the action and the error state until everything else is done)
  const del = await at<{ deleted: boolean }>('DELETE', `${AIRTABLE_BASE}/${stagingId}/${rec.id}`);
  if (!del.ok && del.status !== 404) return fail(`cancellazione del record staging non riuscita (${del.error})`);
  return { record: rec.id, outcome: action === 'DELETE' ? 'deleted(cancellazione)' : 'moved(rifiutata)', master: outId };
}
