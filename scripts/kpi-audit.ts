/**
 * Read-only check of the ecosystem figures and of the taxonomy of RAINMAKERS OS (the master database).
 *
 *   npm run -s kpi:audit            # report (text)
 *   npm run -s kpi:audit -- --json  # the same, as JSON (for the KPI before / after comparison)
 *
 * Reads with the KPI token (AIRTABLE_MASTER_PAT_RAINMAKERS or AIRTABLE_MASTER_PAT, from the environment or .env.local;
 * never printed): the table schema (MAIN TYPE and STATUS choices) and the 4 fields of the view the site counts. GET
 * requests only. Reports:
 *   • the figures computed with the publication rules (lib/kpi/taxonomy.ts = Italian Rainforest rules);
 *   • MAIN TYPE choices or values these rules do not know (a new category of the owner → update both projects);
 *   • public types without any organisation, STATUS values that are neither active nor inactive;
 *   • REGION values read neither as an Italian region nor as a country.
 * Exit code 1 when something needs the team's attention (unknown type / status / region), 0 otherwise.
 */
import { existsSync, readFileSync } from 'node:fs';
import { FIELDS, computeKpi } from '../lib/kpi/rainmakers-os';
import { KNOWN_TYPE_VALUES, PLAYER_TYPES, placeOf, typeKey } from '../lib/kpi/taxonomy';

if (existsSync('.env.local')) {
  const env = readFileSync('.env.local', 'utf8');
  for (const n of ['AIRTABLE_MASTER_PAT_RAINMAKERS', 'AIRTABLE_MASTER_PAT']) {
    const m = env.match(new RegExp(`^${n}=(.*)$`, 'm'));
    if (m && !process.env[n]) process.env[n] = m[1].trim().replace(/^"|"$/g, '');
  }
}
const token = process.env.AIRTABLE_MASTER_PAT_RAINMAKERS || process.env.AIRTABLE_MASTER_PAT;
if (!token) {
  console.error('kpi:audit: no Airtable token (AIRTABLE_MASTER_PAT_RAINMAKERS / AIRTABLE_MASTER_PAT)');
  process.exit(2);
}
const BASE = process.env.AIRTABLE_KPI_BASE_ID || 'appvqTL4nbC6uzOQ6';
const TABLE = process.env.AIRTABLE_KPI_TABLE_ID || 'tblrIdWOLLeGADUuP';
const VIEW = process.env.AIRTABLE_KPI_VIEW_ID || 'viw9zAfFf5a1L1UzB';
const get = async (url: string) => {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`airtable_${r.status}`);
  return r.json();
};

async function main() {
  const json = process.argv.includes('--json');
  // 1. schema: the choices of MAIN TYPE and STATUS (null when the token cannot read the schema)
  let choices: { mainType: string[]; status: string[] } | null = null;
  try {
    const meta = (await get(`https://api.airtable.com/v0/meta/bases/${BASE}/tables`)) as { tables: { id: string; fields: { id: string; options?: { choices?: { name: string }[] } }[] }[] };
    const t = meta.tables.find((x) => x.id === TABLE);
    const ch = (id: string) => t?.fields.find((f) => f.id === id)?.options?.choices?.map((c) => c.name) ?? [];
    choices = { mainType: ch(FIELDS.mainType), status: ch(FIELDS.status) };
  } catch {
    choices = null;
  }
  // 2. data: the 4 fields of the view
  const rows: { id: string; fields: Record<string, unknown> }[] = [];
  let offset: string | undefined;
  do {
    const q = new URLSearchParams({ view: VIEW, pageSize: '100', returnFieldsByFieldId: 'true' });
    for (const f of Object.values(FIELDS)) q.append('fields[]', f);
    if (offset) q.set('offset', offset);
    const body = (await get(`https://api.airtable.com/v0/${BASE}/${TABLE}?${q}`)) as { records: typeof rows; offset?: string };
    rows.push(...body.records);
    offset = body.offset;
    if (offset) await new Promise((r) => setTimeout(r, 220));
  } while (offset);

  const kpi = computeKpi(rows);
  const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim();
  const unknownChoices = (choices?.mainType ?? []).filter((c) => !KNOWN_TYPE_VALUES.has(typeKey(c)));
  const emptyTypes = PLAYER_TYPES.filter((t) => !kpi.categories.some((c) => c.key === t.key)).map((t) => t.label);
  const unknownStatusChoices = (choices?.status ?? []).filter((s) => !/^(ACTIVE|ATTIVO|INACTIVE|INATTIVO|NON ATTIVO|CLOSED)$/i.test(s));
  const regionValues = new Map<string, number>();
  for (const r of rows) {
    const v = str(r.fields[FIELDS.region]);
    if (v && placeOf(v).kind === 'unknown') regionValues.set(v, (regionValues.get(v) ?? 0) + 1);
  }
  const report = {
    asOf: kpi.asOf,
    recordsRead: kpi.recordsRead,
    figures: { publishable: kpi.activeOrganisations, italy: kpi.italy, international: kpi.international, unlocated: kpi.unlocated },
    excluded: kpi.excluded,
    categories: kpi.categories.map((c) => ({ type: PLAYER_TYPES.find((t) => t.key === c.key)?.label ?? c.key, key: c.key, count: c.count })),
    regions: kpi.regions,
    countries: kpi.countries,
    checks: {
      schemaRead: choices !== null,
      unknownMainTypeChoices: unknownChoices,
      unknownMainTypeValues: kpi.unmappedTypes ?? [],
      publicTypesWithoutOrganisations: emptyTypes,
      unknownStatusChoices,
      unknownStatusValues: kpi.unknownStatus ?? [],
      unrecognisedRegionValues: [...regionValues.entries()].map(([value, rows]) => ({ value, rows })),
    },
  };
  const attention = unknownChoices.length + (kpi.unmappedTypes?.length ?? 0) + unknownStatusChoices.length + (kpi.unknownStatus?.length ?? 0) + regionValues.size;
  if (json) console.log(JSON.stringify(report, null, 1));
  else {
    const f = report.figures;
    console.log(`RAINMAKERS OS — ${report.recordsRead} rows read (${report.asOf})`);
    console.log(`publishable ${f.publishable} · Italy ${f.italy} · international ${f.international} · without location ${f.unlocated}`);
    console.log(`left out: ${JSON.stringify(report.excluded)}`);
    for (const c of report.categories) console.log(`  ${String(c.count).padStart(4)}  ${c.type}`);
    console.log(`countries: ${(report.countries ?? []).map((c) => `${c.key} ${c.count}`).join(', ') || '-'}`);
    for (const [k, v] of Object.entries(report.checks)) console.log(`${Array.isArray(v) && v.length ? 'CHECK' : ' ok  '}  ${k}: ${JSON.stringify(v)}`);
  }
  process.exit(attention ? 1 : 0);
}

main().catch((e) => {
  console.error('kpi:audit:', e instanceof Error ? e.message : e);
  process.exit(2);
});
