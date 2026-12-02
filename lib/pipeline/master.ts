import 'server-only';
import { AIRTABLE_BASE, AIRTABLE_TABLE, airtableToken, isTestEnvironment, type RequestTable } from './config';
import { getRow, updateRow } from './store';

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
