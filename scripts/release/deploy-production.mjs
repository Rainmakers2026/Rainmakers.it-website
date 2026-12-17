#!/usr/bin/env node
// The ONLY supported way to create a Production candidate (incident 2026-12-17: a `preflight ; vercel deploy --prod`
// chain built a candidate although the preflight had failed). The deploy is technically tied to a passing preflight:
//
//   cd <fresh release worktree of <sha>>      (git worktree add --detach C:/Users/charl/rm-release-<sha> <sha>)
//   node scripts/release/deploy-production.mjs --sha <sha> [--dry-run]
//
// 1. refuses unless HEAD == <sha> and the worktree is clean (no modified or untracked file; ignored files allowed)
// 2. runs scripts/release/production-preflight.mjs --sha <sha>; any FAIL (non-zero exit) aborts with exit 1
// 3. records the PASS, then runs `npx vercel deploy --prod --skip-domain --build-env RM_BUILD_COMMIT=<sha> --scope
//    rainmakers3 --yes`, captures the candidate URL and records it in <main checkout>/.vercel/release-gate.json
// It never promotes: that is scripts/release/promote-production.mjs. --dry-run checks the worktree and prints the
// commands without running the preflight or the deploy.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCOPE, extractDeploymentUrl, gateRecordPath, parseDeployArgs, printable } from './lib/release-gate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const win = process.platform === 'win32';
const die = (msg, code = 1) => {
  console.error(`deploy-production: ${msg}`);
  process.exit(code);
};

let opts;
try {
  opts = parseDeployArgs(process.argv.slice(2));
} catch (e) {
  die(`${e.message}\nUsage: node scripts/release/deploy-production.mjs --sha <sha> [--dry-run]`, 2);
}

const git = (a) => spawnSync('git', a, { encoding: 'utf8' });
const head = git(['rev-parse', 'HEAD']).stdout.trim();
if (!head) die('not inside a git worktree');
if (!head.startsWith(opts.sha)) die(`HEAD is ${head.slice(0, 12)}, not ${opts.sha}: deploy only from a worktree checked out at the release commit`);
const status = git(['status', '--porcelain', '--untracked-files=all']);
if (status.status !== 0) die('git status failed');
if (status.stdout.trim()) die(`worktree not clean (modified or untracked files):\n${status.stdout}`);

const sha = head; // full sha
const preflight = [process.execPath, [path.join(here, 'production-preflight.mjs'), '--sha', sha]];
const deployArgs = ['vercel', 'deploy', '--prod', '--skip-domain', '--build-env', `RM_BUILD_COMMIT=${sha}`, '--scope', SCOPE, '--yes'];
const recordPath = gateRecordPath();

if (opts.dryRun) {
  console.log(`[dry-run] worktree ok: HEAD ${sha.slice(0, 12)}, clean`);
  console.log(`[dry-run] 1. node scripts/release/production-preflight.mjs --sha ${sha}   (abort on any FAIL)`);
  console.log(`[dry-run] 2. ${printable('npx', deployArgs)}`);
  console.log(`[dry-run] 3. record candidate in ${recordPath}`);
  process.exit(0);
}

const readRecord = () => {
  try {
    return JSON.parse(fs.readFileSync(recordPath, 'utf8'));
  } catch {
    return { history: [] };
  }
};
const writeRecord = (candidate) => {
  const rec = readRecord();
  rec.candidate = candidate;
  rec.history = [...(rec.history ?? []), { ...candidate, at: new Date().toISOString() }].slice(-50);
  fs.mkdirSync(path.dirname(recordPath), { recursive: true });
  fs.writeFileSync(recordPath, `${JSON.stringify(rec, null, 2)}\n`);
};

console.log(`== Preflight ${sha.slice(0, 12)} ==`);
const pf = spawnSync(preflight[0], preflight[1], { stdio: 'inherit' });
if (pf.status !== 0) {
  writeRecord({ sha, preflight: 'FAIL', preflightAt: new Date().toISOString() });
  die(`preflight FAILED (exit ${pf.status ?? pf.signal}): no Production candidate created.`);
}
const preflightAt = new Date().toISOString();
writeRecord({ sha, preflight: 'PASS', preflightAt });

console.log(`\n== Production candidate (not promoted): ${printable('npx', deployArgs)} ==`);
const dep = spawnSync('npx', deployArgs, { encoding: 'utf8', shell: win, stdio: ['inherit', 'pipe', 'inherit'] });
process.stdout.write(dep.stdout ?? '');
const url = extractDeploymentUrl(dep.stdout);
if (dep.status !== 0 || !url) {
  writeRecord({ sha, preflight: 'PASS', preflightAt, deploy: 'FAIL' });
  die(`vercel deploy failed (exit ${dep.status}${url ? '' : ', no deployment URL'})`);
}
writeRecord({ sha, preflight: 'PASS', preflightAt, url, deployedAt: new Date().toISOString() });
console.log(`\nCandidate: ${url}\nGate record: ${recordPath}`);
console.log(`Next (after the candidate smoke test): node scripts/release/promote-production.mjs --url ${url}`);
