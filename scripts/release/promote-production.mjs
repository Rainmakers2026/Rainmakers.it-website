#!/usr/bin/env node
// The ONLY supported way to promote (or roll back) Production (incident 2026-12-17).
//
//   node scripts/release/promote-production.mjs --url <candidate-url> [--dry-run]
//     refuses unless <candidate-url> is the candidate recorded by deploy-production.mjs in
//     <main checkout>/.vercel/release-gate.json (preflight PASS, < 24 h, not yet promoted), the deployment is READY,
//     target production, project rainmakers.it, its git commit = the gated sha, and the candidate smoke check passes
//     (/it and /en 200 with X-Rm-Build = sha). Then: npx vercel promote <url> --scope rainmakers3 --yes
//
//   node scripts/release/promote-production.mjs --rollback <previous-production-url> [--dry-run]
//     fast path, no preflight: only requires a READY production deployment of the project.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import {
  SCOPE,
  buildCommitMatches,
  checkDeploymentMeta,
  checkPromoteRecord,
  gateRecordPath,
  parsePromoteArgs,
  printable,
} from './lib/release-gate.mjs';

const win = process.platform === 'win32';
const die = (msg, code = 1) => {
  console.error(`promote-production: ${msg}`);
  process.exit(code);
};

let opts;
try {
  opts = parsePromoteArgs(process.argv.slice(2));
} catch (e) {
  die(`${e.message}\nUsage: node scripts/release/promote-production.mjs --url <candidate-url> | --rollback <url> [--dry-run]`, 2);
}

const host = new URL(opts.url).hostname;
const promoteArgs = ['vercel', 'promote', opts.url, '--scope', SCOPE, '--yes'];
const recordPath = gateRecordPath();
const readRecord = () => {
  try {
    return JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  } catch {
    return null;
  }
};

function deploymentMeta() {
  // read-only GET; retried because the CLI occasionally reports "fetch failed"
  for (let i = 0; i < 3; i++) {
    const r = spawnSync('npx', ['vercel', 'api', `/v13/deployments/${host}`, '--scope', SCOPE], {
      encoding: 'utf8',
      shell: win,
      env: { ...process.env, MSYS_NO_PATHCONV: '1' },
    });
    const out = r.stdout ?? '';
    const start = out.indexOf('{');
    if (r.status === 0 && start >= 0) {
      try {
        return JSON.parse(out.slice(start));
      } catch {
        /* retry */
      }
    }
  }
  return null;
}

async function smoke(sha) {
  const fails = [];
  for (const p of ['/it', '/en']) {
    try {
      const res = await fetch(opts.url + p, { redirect: 'manual', headers: { 'user-agent': 'rainmakers-release-gate/1.0' } });
      const build = res.headers.get('x-rm-build');
      console.log(` ${res.status === 200 && buildCommitMatches(build, sha) ? 'ok  ' : 'FAIL'} ${p} → ${res.status}, X-Rm-Build ${build ?? '(none)'}`);
      if (res.status !== 200) fails.push(`${p} returned ${res.status}`);
      if (!buildCommitMatches(build, sha)) fails.push(`${p} X-Rm-Build ${build ?? '(none)'} ≠ ${sha.slice(0, 12)}`);
    } catch (e) {
      fails.push(`${p}: ${e.message}`);
    }
  }
  return fails;
}

if (opts.mode === 'rollback') {
  console.log(`== Rollback to ${opts.url} (no preflight) ==`);
  if (opts.dryRun) {
    console.log(`[dry-run] check: npx vercel api /v13/deployments/${host} → READY, target production, project rainmakers.it`);
    console.log(`[dry-run] run:   ${printable('npx', promoteArgs)}`);
    process.exit(0);
  }
  const fails = checkDeploymentMeta(deploymentMeta(), { requireSha: false });
  if (fails.length) die(`rollback refused:\n - ${fails.join('\n - ')}`);
} else {
  const record = readRecord();
  const fails = checkPromoteRecord(record, opts.url);
  if (fails.length) die(`promotion refused (gate record ${recordPath}):\n - ${fails.join('\n - ')}`);
  const sha = record.candidate.sha;
  console.log(`== Promote ${opts.url} (sha ${sha.slice(0, 12)}, preflight PASS ${record.candidate.preflightAt}) ==`);
  if (opts.dryRun) {
    console.log(`[dry-run] check: npx vercel api /v13/deployments/${host} → READY, production, commit ${sha.slice(0, 12)}`);
    console.log(`[dry-run] check: GET ${opts.url}/it and /en → 200, X-Rm-Build ${sha.slice(0, 12)}`);
    console.log(`[dry-run] run:   ${printable('npx', promoteArgs)}`);
    process.exit(0);
  }
  const metaFails = checkDeploymentMeta(deploymentMeta(), { sha, requireSha: true });
  const smokeFails = await smoke(sha);
  const all = [...metaFails, ...smokeFails];
  if (all.length) die(`promotion refused:\n - ${all.join('\n - ')}`);
}

const r = spawnSync('npx', promoteArgs, { stdio: 'inherit', shell: win });
if (r.status !== 0) die(`vercel promote failed (exit ${r.status})`);
const rec = readRecord() ?? { history: [] };
const entry = { action: opts.mode, url: opts.url, at: new Date().toISOString() };
if (opts.mode === 'promote' && rec.candidate) rec.candidate.promotedAt = entry.at;
rec.history = [...(rec.history ?? []), entry].slice(-50);
fs.writeFileSync(recordPath, `${JSON.stringify(rec, null, 2)}\n`);
console.log(`\n${opts.mode === 'rollback' ? 'Rolled back' : 'Promoted'}: ${opts.url}. Now smoke test https://www.rainmakers.it (X-Rm-Build).`);
