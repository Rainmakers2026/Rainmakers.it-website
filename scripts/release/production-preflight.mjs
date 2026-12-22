#!/usr/bin/env node
// Read-only pre-flight of the first Production release (docs/release/PRODUCTION_RELEASE_PLAN_2026-12-16.md §8).
// NEVER deploys, promotes or changes anything: it checks and prints the commands to run after approval.
//
//   cd <fresh worktree of the release commit>          (git worktree add --detach ../rm-release <sha>)
//   node scripts/release/production-preflight.mjs --sha <sha>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const PROJECT = 'prj_5uJR8Lq9RhhNYf41lHJ5eDroe5lg';
const args = process.argv.slice(2);
const sha = args[args.indexOf('--sha') + 1];
if (!args.includes('--sha') || !/^[0-9a-f]{7,40}$/.test(sha ?? '')) {
  console.error('Usage: node scripts/release/production-preflight.mjs --sha <commit>');
  process.exit(2);
}
const win = process.platform === 'win32';
const run = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8', shell: win && cmd === 'npx' });
let failures = 0;
const check = (ok, label, hint = '') => {
  console.log(` ${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && hint ? ` — ${hint}` : ''}`);
  if (!ok) failures++;
};

console.log('Worktree');
const head = run('git', ['rev-parse', 'HEAD']).stdout.trim();
check(head.startsWith(sha), `HEAD is ${sha}`, `HEAD is ${head.slice(0, 12)}`);
check(run('git', ['status', '--porcelain']).stdout.trim() === '', 'no local change (exact commit)');
const envFiles = fs.readdirSync('.').filter((f) => /^\.env/.test(f) && f !== '.env.example');
check(envFiles.length === 0, 'no .env* file in the folder (nothing secret can be uploaded)', envFiles.join(', '));
check(!fs.existsSync('node_modules') && !fs.existsSync('.next'), 'fresh checkout (no node_modules / .next to upload)', 'use a fresh worktree');
const link = fs.existsSync('.vercel/project.json') ? JSON.parse(fs.readFileSync('.vercel/project.json', 'utf8')) : null;
check(link?.projectId === PROJECT, 'linked to Vercel project rainmakers.it', 'copy .vercel/project.json from the main checkout (do not run vercel link --yes: it may pull env files)');

console.log('\nVercel Production variables (names only)');
const ls = run('npx', ['vercel', 'env', 'ls', 'production', '--scope', 'rainmakers3']);
const names = new Set((ls.stdout || '').split(/\r?\n/).map((l) => l.trim().split(/\s+/)[0]).filter((n) => /^[A-Z][A-Z0-9_]+$/.test(n)));
check(ls.status === 0 && names.size > 0, 'variables listed', 'vercel CLI not logged in?');
const REQUIRED = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'BREVO_API_KEY', 'BREVO_FROM_EMAIL', 'NEWSLETTER_LINK_SECRET', 'CRON_SECRET', 'NEXT_PUBLIC_SITE_URL', 'BREVO_SMTP_HOST', 'BREVO_SMTP_USER', 'BREVO_SMTP_PASSWORD', 'BREVO_SMTP_FROM'];
for (const n of REQUIRED) check(names.has(n), `${n} set`);
// switched off until their own approval, or never in Production
const ABSENT = ['CRM_SYNC_BREVO_ENABLED', 'CRM_WELCOME_ENABLED', 'CRM_SYNC_AIRTABLE_ENABLED', 'CRM_MASTER_TRANSFER_ENABLED', 'CRM_USERS_OUT_ENABLED', 'CRM_NEWSLETTER_UNSUB_MOVE_ENABLED', 'BREVO_WEBHOOK_SECRET', 'BREVO_DOI_TEMPLATE_ID', 'NEXT_PUBLIC_RAINFOREST_EMBED', 'NEXT_PUBLIC_REVIEWS_FORM', 'LEGACY_FORMS_ENABLED', 'LEADS_MOCK', 'CRM_EMAIL_DRY_RUN', 'INTERNAL_NOTIFICATION_DRY_RUN', 'CRM_TEST_RECIPIENTS', 'CRM_MASTER_TARGET_TABLE_ID',
  // gated until their own approval (lib/feature-switches.ts: off in Production by default): forms (B2 + E2E), privacy/cookie
  // draft (legal validation + owner approval). The WordPress archive is on by default since 2026-12-21 (approved); its
  // NEXT_PUBLIC_WP_ARCHIVE is no longer checked here, so it can be set to "off" in an emergency.
  'NEXT_PUBLIC_FORMS', 'NEXT_PUBLIC_LEGAL_DRAFT'];
for (const n of ABSENT) check(!names.has(n), `${n} not set (feature off / not for Production)`);

// exit code is the contract with deploy-production.mjs: non-zero on ANY failed check
console.log(`\n${failures ? `${failures} check(s) failed: do not deploy (exit 1).` : 'All checks passed.'}`);
console.log(`
Also required (separately): npm run -s supabase:verify → PASS (main checkout) · E2E plan PASS · explicit approval.

Never chain this script with a raw \`vercel deploy --prod\` (incident 2026-12-17). Use the gated wrappers, which run
this preflight themselves and refuse on any FAIL (from this folder):
  node scripts/release/deploy-production.mjs --sha ${sha}
  # smoke test the printed deployment URL (plan §8 step 3), then:
  node scripts/release/promote-production.mjs --url <deployment-url>
`);
process.exit(failures ? 1 : 0);
