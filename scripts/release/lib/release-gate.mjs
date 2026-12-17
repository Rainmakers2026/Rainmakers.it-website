// Shared, side-effect-free logic of the Production release gate (incident 2026-12-17,
// docs/release/AUTO_DEPLOY_PROTOCOL.md → "Incidente 2026-12-17 e controllo bloccante").
// Used by deploy-production.mjs, promote-production.mjs, hooks/guard-vercel-prod.mjs and test-release-gate.mjs.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

export const PROJECT_ID = 'prj_5uJR8Lq9RhhNYf41lHJ5eDroe5lg';
export const SCOPE = 'rainmakers3';
/** A candidate older than this must be rebuilt (and re-preflighted) before promotion. */
export const GATE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------------------------------------------
// Hook decision: may an agent run this shell command?
// ---------------------------------------------------------------------------------------------------------------

const WRAPPER_RE =
  /^\s*(?:&\s*)?(?:node(?:\.exe)?\s+["']?(?:[^\s"';&|]*[\\/])?scripts[\\/]release[\\/](?:deploy|promote)-production\.mjs["']?(?:\s|$)|npm\s+run\s+(?:-s\s+|--silent\s+)?release:(?:prod|promote)(?:\s|$))/i;
const VERCEL_RE = /(?:^|[\s"'`(;&|/\\])(?:vercel|vc)(?:\.cmd|\.exe|\.ps1)?(?=[\s"'`)]|$)/i;
const PROD_FLAG_RE = /(?:^|\s)--prod(?:uction)?(?:[=\s"'`]|$)|--target[=\s]+["']?production\b/i;
const PROD_SUBCOMMAND_RE = /(?:^|[\s"'`])(?:promote|rollback|redeploy)(?=[\s"'`]|$)/i;
/** Read-only subcommands (`vercel ls --prod`, `vercel logs --environment production` …) are never blocked. */
const READONLY_RE = /(?:^|[\s"'`(/\\])(?:vercel|vc)(?:\.cmd|\.exe|\.ps1)?\s+(?:ls|list|inspect|logs|whoami|help)(?=[\s"'`)]|$)/i;
const ALIAS_PROD_DOMAIN_RE = /(?:^|[\s"'`])alias(?=[\s"'`])[^\n]*?(?:^|[\s"'`])(?:www\.)?rainmakers\.it(?=[\s"'`/]|$)/i;

/** Splits a shell command (bash or PowerShell) into segments. Deliberately naive: quotes are NOT honoured, so a
 *  `bash -c "a; vercel --prod"` still yields a segment containing `vercel --prod` (fail closed). */
export function splitSegments(command) {
  return String(command ?? '')
    .split(/\r?\n|;|&&|\|\||\||(?<![<>0-9])&(?![>0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * @returns {{ block: boolean, reason: string, segment?: string }}
 * Blocks any segment that would create, promote or roll back a Production deployment with the Vercel CLI directly
 * (`vercel … --prod`, `--target production`, `vercel promote|rollback|redeploy`, `vercel alias … rainmakers.it`).
 * Segments that invoke the release wrappers are allowed: they carry the technical gate themselves.
 */
export function decideCommand(command) {
  for (const segment of splitSegments(command)) {
    if (WRAPPER_RE.test(segment)) continue;
    if (!VERCEL_RE.test(segment) || READONLY_RE.test(segment)) continue;
    const prodFlag = PROD_FLAG_RE.test(segment);
    const prodSub = PROD_SUBCOMMAND_RE.test(segment);
    const prodAlias = ALIAS_PROD_DOMAIN_RE.test(segment);
    if (prodFlag || prodSub || prodAlias) {
      const what = prodFlag ? 'a Production deploy (--prod / --target production)' : prodSub ? 'vercel promote / rollback / redeploy' : 'an alias on the production domain';
      return {
        block: true,
        segment,
        reason:
          `Blocked by the Production release gate: "${segment.slice(0, 160)}" is ${what} run directly with the Vercel CLI. ` +
          'Use the wrappers (they run the preflight and refuse on failure): ' +
          '`node scripts/release/deploy-production.mjs --sha <sha>` (from a clean release worktree), ' +
          '`node scripts/release/promote-production.mjs --url <candidate-url>`, rollback: ' +
          '`node scripts/release/promote-production.mjs --rollback <previous-production-url>`. ' +
          'See docs/release/AUTO_DEPLOY_PROTOCOL.md. If the text only mentions these words (e.g. a commit message), put it in a file instead.',
      };
    }
  }
  return { block: false, reason: '' };
}

// ---------------------------------------------------------------------------------------------------------------
// Argument parsing (strict: any unknown argument is refused)
// ---------------------------------------------------------------------------------------------------------------

const SHA_RE = /^[0-9a-f]{7,40}$/;

export function parseDeployArgs(argv) {
  const out = { sha: '', dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') out.dryRun = true;
    else if (a === '--sha') out.sha = String(argv[++i] ?? '');
    else throw new Error(`unknown argument: ${a}`);
  }
  if (!SHA_RE.test(out.sha)) throw new Error('--sha <commit> is required (7–40 lowercase hex characters)');
  return out;
}

export function parsePromoteArgs(argv) {
  const out = { mode: '', url: '', dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') out.dryRun = true;
    else if (a === '--url' || a === '--rollback') {
      if (out.mode) throw new Error('use exactly one of --url <candidate> or --rollback <previous-production>');
      out.mode = a === '--url' ? 'promote' : 'rollback';
      out.url = normalizeDeploymentUrl(argv[++i]);
    } else throw new Error(`unknown argument: ${a}`);
  }
  if (!out.mode) throw new Error('--url <candidate-url> or --rollback <previous-production-url> is required');
  return out;
}

/** Accepts `https://x.vercel.app`, `x.vercel.app`, with or without a trailing path; returns `https://<host>`. */
export function normalizeDeploymentUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) throw new Error('missing deployment URL');
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new Error(`invalid deployment URL: ${raw}`);
  }
  if (!/^[a-z0-9-]+\.vercel\.app$/i.test(u.hostname)) {
    throw new Error(`not a Vercel deployment URL (*.vercel.app): ${u.hostname}`);
  }
  return `https://${u.hostname.toLowerCase()}`;
}

/** X-Rm-Build carries the first 12 characters of the built commit (next.config.ts). */
export function buildCommitMatches(header, sha) {
  const h = String(header ?? '').trim().toLowerCase();
  const s = String(sha ?? '').trim().toLowerCase();
  if (h.length < 7 || s.length < 7) return false;
  return s.startsWith(h) || h.startsWith(s);
}

/** Last https://*.vercel.app URL printed by `vercel deploy` on stdout. */
export function extractDeploymentUrl(stdout) {
  const all = String(stdout ?? '').match(/https:\/\/[a-z0-9-]+\.vercel\.app/gi) ?? [];
  return all.length ? all[all.length - 1].toLowerCase() : '';
}

// ---------------------------------------------------------------------------------------------------------------
// Gate record (.vercel/release-gate.json of the MAIN checkout: git-ignored, shared by every worktree)
// ---------------------------------------------------------------------------------------------------------------

export function gateRecordPath(cwd = process.cwd()) {
  const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('not inside a git repository');
  return path.join(path.dirname(r.stdout.trim()), '.vercel', 'release-gate.json');
}

/**
 * Pure check of the promotion preconditions that do not need the network.
 * @returns {string[]} failures (empty = ok)
 */
export function checkPromoteRecord(record, url, now = Date.now()) {
  const fails = [];
  const c = record?.candidate;
  if (!c) return ['no release-gate record: create the candidate with scripts/release/deploy-production.mjs'];
  if (!SHA_RE.test(c.sha ?? '')) fails.push('record without a valid sha');
  if (c.preflight !== 'PASS' || !c.preflightAt) fails.push(`preflight did not pass for ${c.sha ?? '?'}`);
  if (!c.url) fails.push('record without candidate URL (deploy did not complete)');
  else if (c.url !== url) fails.push(`${url} is not the gated candidate (${c.url})`);
  const t = Date.parse(c.deployedAt ?? '');
  if (!Number.isFinite(t)) fails.push('record without deployment time');
  else if (now - t > GATE_MAX_AGE_MS) fails.push('candidate older than 24 h: rebuild it with the wrapper');
  if (c.promotedAt) fails.push(`candidate already promoted at ${c.promotedAt}`);
  return fails;
}

/** Deployment metadata checks (from `vercel api /v13/deployments/<host>`). */
export function checkDeploymentMeta(dep, { sha, requireSha }) {
  const fails = [];
  if (!dep || typeof dep !== 'object') return ['deployment metadata unavailable'];
  if (dep.projectId !== PROJECT_ID) fails.push(`deployment belongs to another project (${dep.projectId ?? '?'})`);
  if (dep.readyState !== 'READY') fails.push(`deployment is ${dep.readyState ?? 'unknown'}, not READY`);
  if (dep.target !== 'production') fails.push(`deployment target is ${dep.target ?? 'preview'}, not production`);
  if (requireSha) {
    const metaSha = dep.meta?.gitCommitSha;
    if (metaSha && !buildCommitMatches(metaSha.slice(0, 12), sha)) fails.push(`deployment commit ${metaSha.slice(0, 12)} ≠ ${sha.slice(0, 12)}`);
  }
  return fails;
}

export const shellQuote = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `"${String(a).replace(/"/g, '\\"')}"`);
export const printable = (cmd, args) => [cmd, ...args].map(shellQuote).join(' ');
