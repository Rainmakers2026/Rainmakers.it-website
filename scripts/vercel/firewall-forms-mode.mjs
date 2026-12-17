#!/usr/bin/env node
// Switches ONLY the Rainmakers public-forms rate-limit rule of the Vercel Firewall between LOG and 429 (rate_limit).
// Other rules, the managed rulesets and the conditions are never changed. Dry run by default.
//
//   node scripts/vercel/firewall-forms-mode.mjs --mode 429                                   (dry run: shows the change)
//   node scripts/vercel/firewall-forms-mode.mjs --mode 429 --apply --i-approve-firewall-change
//   node scripts/vercel/firewall-forms-mode.mjs --mode log --apply --i-approve-firewall-change  (rollback)
//
// Needs a logged-in Vercel CLI with access to the team. Doc: docs/release/PRODUCTION_RELEASE_PLAN_2026-12-16.md §2.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PROJECT = 'prj_5uJR8Lq9RhhNYf41lHJ5eDroe5lg';
const SCOPE = ['--scope', 'rainmakers3'];
const RULE_PREFIX = 'rule_rm_public_forms_post_rate_limit';
const EXPECTED_PATHS = ['/api/newsletter', '/api/newsletter/confirm', '/api/newsletter/unsubscribe', '/api/join', '/api/review', '/api/lead', '/api/community'];

const args = process.argv.slice(2);
const mode = args[args.indexOf('--mode') + 1];
const apply = args.includes('--apply');
if (!args.includes('--mode') || !['log', '429'].includes(mode)) {
  console.error('Usage: --mode log|429 [--apply --i-approve-firewall-change]');
  process.exit(2);
}
if (apply && !args.includes('--i-approve-firewall-change')) {
  console.error('--apply needs --i-approve-firewall-change (explicit approval of the change).');
  process.exit(2);
}

const win = process.platform === 'win32';
const npx = win ? 'npx.cmd' : 'npx';
function api(p, extra = []) {
  const r = spawnSync(npx, ['vercel', 'api', p, ...extra, ...SCOPE], { encoding: 'utf8', shell: win, env: { ...process.env, MSYS_NO_PATHCONV: '1' } });
  if (r.status !== 0) throw new Error(`vercel api failed (${r.status}): ${(r.stderr || '').slice(0, 300)}`);
  return JSON.parse(r.stdout);
}

const q = `projectId=${PROJECT}`;
const before = api(`/v1/security/firewall/config/active?${q}`);
const rule = (before.rules || []).find((r) => r.id.startsWith(RULE_PREFIX));
if (!rule) {
  console.error('Forms rule not found: nothing changed.');
  process.exit(1);
}
const cond = rule.conditionGroup?.[0]?.conditions ?? [];
const pathCond = cond.find((c) => c.type === 'path');
const sameScope = cond.some((c) => c.type === 'method' && c.value === 'POST')
  && JSON.stringify([...(pathCond?.value ?? [])].sort()) === JSON.stringify([...EXPECTED_PATHS].sort());
if (!sameScope) {
  console.error('The rule conditions are not the expected forms-only POST scope: review it in the dashboard. Nothing changed.');
  process.exit(1);
}
const rl = rule.action.mitigate.rateLimit;
const target = mode === '429' ? 'rate_limit' : 'log';
console.log(`rule ${rule.id}\n  scope: POST ${pathCond.value.join(', ')}\n  limit: ${rl.limit} / ${rl.window}s per ${rl.keys.join('+')} (${rl.algo})`);
console.log(`  over the limit: ${rl.action} → ${target}${target === 'rate_limit' ? ' (HTTP 429)' : ' (log only)'}`);
console.log(`  other rules: ${before.rules.length - 1} (untouched) · config version ${before.version}`);
if (rl.action === target) {
  console.log('\nAlready in this mode: nothing to do.');
  process.exit(0);
}
if (!apply) {
  console.log('\nDry run only. Add --apply --i-approve-firewall-change to change this rule.');
  process.exit(0);
}

const value = {
  name: mode === '429' ? 'RM public forms POST - rate limit 10/60s per IP (429)' : 'RM public forms POST - rate limit 10/60s per IP (LOG)',
  description: rule.description ?? undefined,
  active: true,
  conditionGroup: rule.conditionGroup,
  action: { mitigate: { ...rule.action.mitigate, rateLimit: { ...rl, action: target } } },
};
const file = path.join(os.tmpdir(), `rm-fw-${Date.now()}.json`);
fs.writeFileSync(file, JSON.stringify({ action: 'rules.update', id: rule.id, value }));
try {
  api(`/v1/security/firewall/config?${q}`, ['-X', 'PATCH', '--input', file]);
} finally {
  fs.rmSync(file, { force: true });
}
const after = api(`/v1/security/firewall/config/active?${q}`);
const now = after.rules.find((r) => r.id === rule.id);
const others = (rs) => JSON.stringify(rs.filter((r) => r.id !== rule.id));
const ok = now?.action?.mitigate?.rateLimit?.action === target && now.active && now.valid !== false && others(after.rules) === others(before.rules);
console.log(`\n${ok ? 'Done' : 'CHECK IN THE DASHBOARD'}: rule now ${now?.action?.mitigate?.rateLimit?.action}, version ${after.version}, other rules ${others(after.rules) === others(before.rules) ? 'unchanged' : 'CHANGED?'}.`);
process.exit(ok ? 0 : 1);
