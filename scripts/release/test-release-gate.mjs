#!/usr/bin/env node
// Tests of the Production release gate: hook decision, wrapper argument parsing and guards (dry-run only; nothing
// here calls Vercel). Run: node scripts/release/test-release-gate.mjs (part of npm test).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCommitMatches,
  checkDeploymentMeta,
  checkPromoteRecord,
  decideCommand,
  extractDeploymentUrl,
  normalizeDeploymentUrl,
  parseDeployArgs,
  parsePromoteArgs,
  PROJECT_ID,
} from './lib/release-gate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let failed = 0;
let passed = 0;
const t = (name, ok) => {
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}`);
  }
};
const throws = (fn) => {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
};

// --- hook decision ----------------------------------------------------------------------------------------------
const BLOCK = [
  'npx vercel deploy --prod --skip-domain --build-env RM_BUILD_COMMIT=abc1234 --scope rainmakers3 --yes',
  'node scripts/release/production-preflight.mjs --sha abc1234 ; npx vercel deploy --prod --skip-domain --scope rainmakers3',
  'node scripts/release/production-preflight.mjs --sha abc1234 && npx vercel deploy --prod',
  'node scripts/release/production-preflight.mjs --sha abc1234; if ($?) { npx vercel --prod --yes }',
  'node scripts/release/deploy-production.mjs --sha abc1234 ; npx vercel deploy --prod',
  'vercel --prod',
  'vercel.cmd deploy --prod',
  'npx vercel deploy --target production',
  'npx vercel deploy --target=production',
  'npx vercel promote https://rainmakers-abc-rainmakers3.vercel.app --scope rainmakers3 --yes',
  'npx vercel rollback https://rainmakers-abc-rainmakers3.vercel.app',
  'npx vercel redeploy https://rainmakers-abc-rainmakers3.vercel.app',
  'npx vercel alias set rainmakers-abc-rainmakers3.vercel.app www.rainmakers.it',
  'cd C:/Users/charl/rm-release-abc && npx vercel deploy --prod',
  'bash -c "npm test; npx vercel --prod"',
  'echo ok\nnpx vercel promote x.vercel.app',
  '& npx vercel deploy --prod',
  'npx vercel deploy --prod | tee out.log',
  'npx vercel deploy --prod 2>&1',
];
const ALLOW = [
  'npx vercel ls --scope rainmakers3',
  'npx vercel inspect https://rainmakers-abc-rainmakers3.vercel.app --scope rainmakers3',
  'npx vercel env ls production --scope rainmakers3',
  'npx vercel logs --environment production --since 2d --json --scope rainmakers3',
  'npx vercel ls --prod --scope rainmakers3 | head',
  'npx vercel deploy --scope rainmakers3',
  'npx vercel alias set rainmakers-abc-rainmakers3.vercel.app rainmakers-preview-rainmakers3.vercel.app --scope rainmakers3',
  'git push origin preview/rainmakers',
  'node scripts/release/production-preflight.mjs --sha abc1234',
  'node scripts/release/deploy-production.mjs --sha abc1234',
  'node scripts/release/deploy-production.mjs --sha abc1234 --dry-run',
  'cd C:/Users/charl/rm-release-abc && node scripts/release/deploy-production.mjs --sha abc1234',
  'node C:/Users/charl/rm-release-abc/scripts/release/deploy-production.mjs --sha abc1234',
  'node scripts/release/promote-production.mjs --url https://rainmakers-abc-rainmakers3.vercel.app',
  'node scripts/release/promote-production.mjs --rollback rainmakers-old-rainmakers3.vercel.app',
  'npm run -s release:prod -- --sha abc1234',
  'npm run release:promote -- --url https://x-rainmakers3.vercel.app',
  'npm run build && npm test',
  'git log --oneline -5',
];
for (const c of BLOCK) t(`block: ${c}`, decideCommand(c).block === true);
for (const c of ALLOW) t(`allow: ${c}`, decideCommand(c).block === false);

// the hook script itself (stdin JSON → exit code)
const hook = path.join(here, 'hooks', 'guard-vercel-prod.mjs');
const runHook = (input) => spawnSync(process.execPath, [hook], { input, encoding: 'utf8' });
for (const [tool, cmd, code] of [
  ['Bash', BLOCK[1], 2],
  ['PowerShell', BLOCK[3], 2],
  ['Bash', ALLOW[7], 0],
  ['PowerShell', ALLOW[0], 0],
]) {
  const r = runHook(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command: cmd } }));
  t(`hook ${tool} exit ${code}: ${cmd}`, r.status === code && (code === 0 || /release gate/.test(r.stderr)));
}
t('hook: non-shell input passes', runHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'x' } })).status === 0);
t('hook: unreadable input decided on raw text', runHook('garbage vercel --prod').status === 2);

// --- arguments and pure checks ----------------------------------------------------------------------------------
t('deploy args ok', parseDeployArgs(['--sha', 'abc1234', '--dry-run']).dryRun === true);
t('deploy args: sha required', throws(() => parseDeployArgs([])));
t('deploy args: bad sha', throws(() => parseDeployArgs(['--sha', 'HEAD'])));
t('deploy args: unknown arg refused', throws(() => parseDeployArgs(['--sha', 'abc1234', '--force'])));
t('promote args: url', parsePromoteArgs(['--url', 'x-rainmakers3.vercel.app/it']).url === 'https://x-rainmakers3.vercel.app');
t('promote args: rollback', parsePromoteArgs(['--rollback', 'https://y.vercel.app']).mode === 'rollback');
t('promote args: both refused', throws(() => parsePromoteArgs(['--url', 'a.vercel.app', '--rollback', 'b.vercel.app'])));
t('promote args: none refused', throws(() => parsePromoteArgs(['--dry-run'])));
t('promote args: custom domain refused', throws(() => normalizeDeploymentUrl('https://www.rainmakers.it')));
t('X-Rm-Build match', buildCommitMatches('c625cf8a1b2c', 'c625cf8a1b2c3d4e5f60718293a4b5c6d7e8f901'));
t('X-Rm-Build mismatch', !buildCommitMatches('b76c00f00000', 'c625cf8a1b2c3d4e'));
t('X-Rm-Build missing', !buildCommitMatches(null, 'c625cf8'));
t('deploy URL extracted', extractDeploymentUrl('Inspect: https://vercel.com/x\nhttps://rainmakers-q1w2-rainmakers3.vercel.app\n') === 'https://rainmakers-q1w2-rainmakers3.vercel.app');

const now = Date.parse('2026-12-17T12:00:00Z');
const cand = { sha: 'c625cf8a1b2c3d4e', preflight: 'PASS', preflightAt: '2026-12-17T11:00:00Z', url: 'https://c-rainmakers3.vercel.app', deployedAt: '2026-12-17T11:05:00Z' };
t('record ok', checkPromoteRecord({ candidate: cand }, cand.url, now).length === 0);
t('record missing', checkPromoteRecord(null, cand.url, now).length > 0);
t('record preflight FAIL', checkPromoteRecord({ candidate: { ...cand, preflight: 'FAIL' } }, cand.url, now).length > 0);
t('record other url', checkPromoteRecord({ candidate: cand }, 'https://other.vercel.app', now).length > 0);
t('record stale', checkPromoteRecord({ candidate: cand }, cand.url, now + 2 * 86400e3).length > 0);
t('record already promoted', checkPromoteRecord({ candidate: { ...cand, promotedAt: 'x' } }, cand.url, now).length > 0);
const dep = { projectId: PROJECT_ID, readyState: 'READY', target: 'production', meta: { gitCommitSha: cand.sha } };
t('meta ok', checkDeploymentMeta(dep, { sha: cand.sha, requireSha: true }).length === 0);
t('meta preview refused', checkDeploymentMeta({ ...dep, target: null }, { requireSha: false }).length > 0);
t('meta not ready refused', checkDeploymentMeta({ ...dep, readyState: 'ERROR' }, { requireSha: false }).length > 0);
t('meta other commit refused', checkDeploymentMeta({ ...dep, meta: { gitCommitSha: 'b76c00f0000' } }, { sha: cand.sha, requireSha: true }).length > 0);
t('meta unavailable refused', checkDeploymentMeta(null, { requireSha: false }).length > 0);

// --- wrappers end to end, dry-run, in a throw-away git repository ------------------------------------------------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rm-gate-'));
try {
  const git = (...a) => spawnSync('git', a, { cwd: tmp, encoding: 'utf8' });
  git('init', '-q');
  fs.mkdirSync(path.join(tmp, 'scripts', 'release'), { recursive: true });
  fs.cpSync(here, path.join(tmp, 'scripts', 'release'), { recursive: true });
  fs.writeFileSync(path.join(tmp, '.gitignore'), '.vercel\n');
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'init');
  const sha = git('rev-parse', 'HEAD').stdout.trim();
  const node = (script, ...a) => spawnSync(process.execPath, [path.join('scripts', 'release', script), ...a], { cwd: tmp, encoding: 'utf8' });

  let r = node('deploy-production.mjs', '--sha', sha.slice(0, 7), '--dry-run');
  t('deploy dry-run on clean HEAD', r.status === 0 && /vercel deploy --prod --skip-domain/.test(r.stdout) && /production-preflight/.test(r.stdout));
  r = node('deploy-production.mjs', '--sha', 'deadbee', '--dry-run');
  t('deploy refuses another sha', r.status === 1 && /HEAD is/.test(r.stderr));
  r = node('deploy-production.mjs', '--dry-run');
  t('deploy refuses missing sha', r.status === 2);
  fs.writeFileSync(path.join(tmp, 'stray.txt'), 'x');
  r = node('deploy-production.mjs', '--sha', sha, '--dry-run');
  t('deploy refuses untracked file', r.status === 1 && /not clean/.test(r.stderr));
  fs.rmSync(path.join(tmp, 'stray.txt'));
  fs.mkdirSync(path.join(tmp, '.vercel'));
  fs.writeFileSync(path.join(tmp, '.vercel', 'project.json'), '{}');
  r = node('deploy-production.mjs', '--sha', sha, '--dry-run');
  t('deploy allows ignored files (.vercel)', r.status === 0);

  const url = 'https://rainmakers-cand-rainmakers3.vercel.app';
  r = node('promote-production.mjs', '--url', url, '--dry-run');
  t('promote refused without record', r.status === 1 && /no release-gate record/.test(r.stderr));
  const fresh = new Date().toISOString();
  fs.writeFileSync(path.join(tmp, '.vercel', 'release-gate.json'), JSON.stringify({ candidate: { sha, preflight: 'FAIL', preflightAt: fresh } }));
  r = node('promote-production.mjs', '--url', url, '--dry-run');
  t('promote refused after failed preflight', r.status === 1 && /preflight did not pass/.test(r.stderr));
  fs.writeFileSync(path.join(tmp, '.vercel', 'release-gate.json'), JSON.stringify({ candidate: { sha, preflight: 'PASS', preflightAt: fresh, url, deployedAt: fresh } }));
  r = node('promote-production.mjs', '--url', 'https://other-rainmakers3.vercel.app', '--dry-run');
  t('promote refused for another URL', r.status === 1);
  r = node('promote-production.mjs', '--url', url, '--dry-run');
  t('promote dry-run with PASS record', r.status === 0 && /vercel promote/.test(r.stdout) && /X-Rm-Build/.test(r.stdout));
  r = node('promote-production.mjs', '--rollback', 'rainmakers-old-rainmakers3.vercel.app', '--dry-run');
  t('rollback dry-run (no record needed)', r.status === 0 && /no preflight/.test(r.stdout));
  r = node('promote-production.mjs', '--url', url, '--extra');
  t('promote refuses unknown args', r.status === 2);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`release gate: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
