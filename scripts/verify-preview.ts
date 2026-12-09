/**
 * Checks the permanent Preview URL as an anonymous visitor (no cookies, no Vercel login, no bypass header).
 *
 *   npm run -s preview:verify                                   # permanent URL (content/shared.ts → PREVIEW_URL)
 *   npm run -s preview:verify -- --commit <sha> --expect "new text"   # after a deploy: right version, change online
 *   npm run -s preview:verify -- --all --commit <sha>           # permanent URL AND legacy alias: same deployment
 *   npm run -s preview:verify -- --url <url>                    # any other URL
 *
 * Checks: deployment READY and serving that host (Vercel CLI, if logged in), expected commit (X-Rm-Build header),
 * HTTPS 200 on /it and /en without authentication, / → /it only, no redirect to a login, noindex (header, meta,
 * robots.txt), reserved endpoints still closed (401/405), optional text present on the page; with --all, both URLs
 * must serve the same deployment. Exit code 0 only if every check passes. Read-only: GET requests only.
 */
import { spawnSync } from 'node:child_process';
import { PREVIEW_LEGACY_URL, PREVIEW_URL } from '../content/shared';

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const clean = (u: string) => u.replace(/\/+$/, '').replace(/\/(it|en)$/, '');
const bases = args.includes('--all')
  ? [PREVIEW_URL, PREVIEW_LEGACY_URL].map(clean)
  : [clean(opt('url') ?? process.env.PREVIEW_URL ?? PREVIEW_URL)];
const expectCommit = opt('commit');
const expectText = opt('expect');

type Row = { check: string; ok: boolean | null; detail: string };

function vercelInspect(host: string): { status?: string; id?: string; target?: string } | null {
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  const scope = (process.env.VERCEL_SCOPE ?? 'rainmakers3').replace(/[^a-z0-9_-]/gi, '');
  // the CLI prints the details on stderr; a fixed, validated command line (vercel is a .cmd shim on Windows)
  const r = spawnSync(`vercel inspect ${host} --scope ${scope}`, { encoding: 'utf8', shell: true, timeout: 60_000 });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const id = out.match(/\b(dpl_\w+)/)?.[1];
  if (r.status !== 0 || !id) return null;
  return { id, status: out.match(/status\s+●?\s*(\w+)/i)?.[1], target: out.match(/target\s+(\w+)/i)?.[1] };
}

async function checkOne(base: string): Promise<{ failed: number; deployment: string | null }> {
  const rows: Row[] = [];
  const add = (check: string, ok: boolean | null, detail = '') => rows.push({ check, ok, detail });
  const get = async (path: string) => {
    const res = await fetch(base + path, { redirect: 'manual', headers: { 'user-agent': 'rainmakers-preview-verify/1.0' }, cache: 'no-store' });
    const body = res.status === 200 ? await res.text() : '';
    return { res, body };
  };

  add('HTTPS', base.startsWith('https://'), base);
  const ins = args.includes('--no-vercel') ? null : vercelInspect(new URL(base).host);
  if (!ins) add('deployment READY (Vercel CLI)', null, 'skipped: CLI not available / not logged in');
  else add('deployment READY (Vercel CLI)', /ready/i.test(ins.status ?? ''), `${ins.id} ${ins.status ?? '?'} (${ins.target ?? '?'})`);

  const root = await get('/');
  const loc = root.res.headers.get('location') ?? '';
  add('/ → /it (no other redirect)', [307, 308].includes(root.res.status) && /^(\/it|\/en)$|\/(it|en)$/.test(loc) && !/vercel\.com|sso|login/i.test(loc), `${root.res.status} ${loc}`);

  let pageIt = '';
  for (const locale of ['it', 'en'] as const) {
    const { res, body } = await get(`/${locale}`);
    if (locale === 'it') pageIt = body;
    const cookie = res.headers.get('set-cookie') ?? '';
    add(`/${locale} 200 without authentication`, res.status === 200 && !/_vercel_(jwt|sso)/.test(cookie), `${res.status}${res.headers.get('location') ? ' → ' + res.headers.get('location') : ''}`);
    add(`/${locale} language`, new RegExp(`<html[^>]*lang="${locale}"`).test(body), '');
    add(`/${locale} noindex (X-Robots-Tag)`, /noindex/i.test(res.headers.get('x-robots-tag') ?? ''), res.headers.get('x-robots-tag') ?? 'missing');
    add(`/${locale} noindex (meta robots)`, /<meta name="robots" content="[^"]*noindex/.test(body), body.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? 'missing');
    if (locale === 'it') {
      const build = res.headers.get('x-rm-build');
      if (expectCommit) add('expected commit', !!build && (build.startsWith(expectCommit.slice(0, 12)) || expectCommit.startsWith(build)), `served ${build ?? 'unknown'}, expected ${expectCommit.slice(0, 12)}`);
      else add('served commit', null, build ?? 'unknown (no X-Rm-Build header)');
    }
  }

  const robots = await get('/robots.txt');
  add('robots.txt Disallow: /', robots.res.status === 200 && /Disallow:\s*\/\s*$/m.test(robots.body), robots.body.split('\n').filter(Boolean).slice(0, 2).join(' | '));

  for (const p of ['/api/cron/crm-sync', '/api/cron/crm-master', '/api/kpi/refresh', '/api/notify/health']) {
    const { res } = await get(p);
    add(`${p} closed`, [401, 403, 405].includes(res.status), String(res.status));
  }

  if (expectText) add(`text online: "${expectText.slice(0, 40)}"`, pageIt.includes(expectText), '');

  const w = Math.max(...rows.map((r) => r.check.length));
  console.log(`\n== ${base}`);
  for (const r of rows) console.log(`${r.ok === null ? ' -- ' : r.ok ? ' ok ' : 'FAIL'}  ${r.check.padEnd(w)}  ${r.detail}`);
  return { failed: rows.filter((r) => r.ok === false).length, deployment: ins?.id ?? null };
}

async function main() {
  let failed = 0;
  const deployments: (string | null)[] = [];
  for (const base of bases) {
    const r = await checkOne(base);
    failed += r.failed;
    deployments.push(r.deployment);
  }
  if (bases.length > 1) {
    const same = deployments.every((d) => d && d === deployments[0]);
    console.log(`\n${same ? ' ok ' : 'FAIL'}  same deployment on every URL  ${deployments.join(' / ')}`);
    if (!same) failed++;
  }
  console.log(failed ? `\n${failed} check(s) failed — PREVIEW NON VERIFICATA` : `\nPREVIEW RAINMAKERS: ${bases[0]}/it`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error('verify-preview:', e instanceof Error ? e.message : e);
  process.exit(1);
});
