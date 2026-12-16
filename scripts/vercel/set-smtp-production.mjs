#!/usr/bin/env node
// B4 — copies the 4 Rainmakers SMTP variables from .env.local to Vercel PRODUCTION without ever printing a value.
//
//   node scripts/vercel/set-smtp-production.mjs --i-confirm-rainmakers-smtp-key            # dry run: checks only
//   node scripts/vercel/set-smtp-production.mjs --i-confirm-rainmakers-smtp-key --apply    # writes to Vercel
//
// The flag states that BREVO_SMTP_PASSWORD in .env.local is the Rainmakers key ("RAINMAKERS WEBSITE SMTP", or a new
// Rainmakers Production key) — never an Italian Rainforest key. Values go to `vercel env add` through stdin only.
// HOST / FROM are stored as Config, USER / PASSWORD as Sensitive. An existing Production variable is NOT overwritten.
// Needs a redeploy to take effect (no deploy here).
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
if (!args.has('--i-confirm-rainmakers-smtp-key')) {
  console.error('Refused: add --i-confirm-rainmakers-smtp-key once Charlotte confirmed the key is the Rainmakers one.');
  process.exit(2);
}
const apply = args.has('--apply');
const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_0-9]+=/.test(l))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, '')];
    }),
);
const VARS = [
  { name: 'BREVO_SMTP_HOST', sensitive: false, check: (v) => v === 'smtp-relay.brevo.com' },
  { name: 'BREVO_SMTP_USER', sensitive: true, check: (v) => /@smtp-brevo\.com$/.test(v) },
  { name: 'BREVO_SMTP_PASSWORD', sensitive: true, check: (v) => v.length >= 20 },
  { name: 'BREVO_SMTP_FROM', sensitive: false, check: (v) => /@rainmakers\.it>?$/.test(v) },
];
const scope = ['--scope', 'rainmakers3'];
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

// what Production already has (names only)
const ls = spawnSync(npx, ['vercel', 'env', 'ls', 'production', ...scope], { encoding: 'utf8', shell: process.platform === 'win32' });
const existing = new Set((ls.stdout || '').split(/\r?\n/).map((l) => l.trim().split(/\s+/)[0]).filter(Boolean));

let bad = 0;
for (const v of VARS) {
  const value = env[v.name] ?? '';
  const ok = value !== '' && v.check(value);
  const state = existing.has(v.name) ? 'already in Production (left unchanged)' : ok ? 'ready' : 'INVALID in .env.local';
  console.log(`${v.name.padEnd(22)} ${v.sensitive ? 'Sensitive' : 'Config   '} ${state}`);
  if (!ok && !existing.has(v.name)) bad++;
}
if (bad) process.exit(1);
if (!apply) {
  console.log('\nDry run only. Re-run with --apply to write the missing variables to Production.');
  process.exit(0);
}
for (const v of VARS) {
  if (existing.has(v.name)) continue;
  const r = spawnSync(
    npx,
    ['vercel', 'env', 'add', v.name, 'production', v.sensitive ? '--sensitive' : '--no-sensitive', '--yes', ...scope],
    { input: env[v.name], encoding: 'utf8', shell: process.platform === 'win32' },
  );
  console.log(`${v.name.padEnd(22)} ${r.status === 0 ? 'added' : `FAILED (exit ${r.status})`}`);
  if (r.status !== 0) process.exitCode = 1;
}
console.log('\nDone. Values were never printed. A Production redeploy is needed for them to take effect.');
