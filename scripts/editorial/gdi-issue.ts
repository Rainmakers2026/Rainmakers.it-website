/**
 * Editorial workflow "Gocce di Innovazione" → NEWS + Brevo (run by hand from VS Code / Claude Code; never scheduled).
 *
 *   npx tsx scripts/editorial/gdi-issue.ts prepare  --id gdi-2026-12 --doc <Google Doc URL or id> [--category "Articoli"] [--date 2026-12-15]
 *   npx tsx scripts/editorial/gdi-issue.ts campaign --id gdi-2026-12          # Brevo campaign DRAFT on list 6 (created or updated)
 *   npx tsx scripts/editorial/gdi-issue.ts publish  --id gdi-2026-12          # article visible on /news after commit + deploy
 *   npx tsx scripts/editorial/gdi-issue.ts test-send --id gdi-2026-12 --to a@b.it[,c@d.it] --i-approve-test-send   # test email to named addresses
 *   npx tsx scripts/editorial/gdi-issue.ts send     --id gdi-2026-12 --i-approve-sending-to-the-list
 *   npx tsx scripts/editorial/gdi-issue.ts status   --id gdi-2026-12
 *
 * The Google Doc is read READ-ONLY with the global reader (~/.rainmakers-google, account tecnico di lettura). Document
 * convention: first tab (or a tab named "IT") = Italian, optional tab "EN"; the Title / first heading is the title, the
 * first normal paragraph the summary, the rest the body (sub-headings kept). Pending suggestions stop the import: they
 * must be accepted or rejected in the Doc first (or pass --use-original-text).
 * State lives in content/news/articles.json (one entry per editorial id): re-running a step updates, never duplicates;
 * a campaign already sent is never sent again. Credentials come from .env.local and are never printed.
 *
 * Brevo key: ONLY the dedicated editorial key BREVO_GDI_API_KEY ("RAINMAKERS - GOCCE DI INNOVAZIONE": Email campaigns
 * All, Contacts Read, Account Read), kept apart from the website key BREVO_API_KEY (transactional + contacts, no
 * campaigns). Used only locally from .env.local, never on Vercel. Campaigns go ONLY to list 6 (checked when the draft
 * is written and again on Brevo right before sending); every real send — test or list — needs an explicit flag.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NewsArticle, NewsArticleText } from '../../lib/news';

const ROOT = join(__dirname, '..', '..');
const STORE = join(ROOT, 'content', 'news', 'articles.json');
const READER = join(homedir(), '.rainmakers-google', 'google_docs_reader.py');
export const GDI_LIST_ID = 6; // "Lista nuovi iscritti a Gocce di Innovazione" — the only list Rainmakers campaigns may target
export const GDI_KEY_ENV = 'BREVO_GDI_API_KEY';

/** Campaign list: always 6. Any other value of BREVO_GDI_LIST_ID (Rainforest Radar 7, 14, the request lists 9–12…) is refused. */
export function gdiListId(configured: string | undefined): number {
  const id = configured === undefined || configured.trim() === '' ? GDI_LIST_ID : Number(configured);
  if (id !== GDI_LIST_ID) throw new Error(`list ${configured} not allowed: Gocce di Innovazione campaigns go only to list ${GDI_LIST_ID}`);
  return GDI_LIST_ID;
}

/** The campaign as Brevo has it right now must target list 6 only (no other list, no segment) before any send. */
export function assertGdiRecipients(campaign: Record<string, unknown>): void {
  const r = (campaign.recipients ?? {}) as { lists?: unknown; listIds?: unknown; segments?: unknown; segmentIds?: unknown };
  const lists = (Array.isArray(r.lists) ? r.lists : Array.isArray(r.listIds) ? r.listIds : []).map(Number);
  const segments = [r.segments, r.segmentIds].filter((x) => Array.isArray(x) && x.length);
  if (lists.length !== 1 || lists[0] !== GDI_LIST_ID || segments.length) {
    throw new Error(`refused: the campaign targets lists [${lists.join(', ')}]${segments.length ? ' and segments' : ''}, not only list ${GDI_LIST_ID}`);
  }
}

/** The only sender of the campaigns: the authenticated info@rainmakers.it (not any address of the domain). */
export const GDI_SENDER_EMAIL = 'info@rainmakers.it';
export function gdiSender(email: string | undefined, name: string | undefined): { name: string; email: string } {
  const address = (email ?? '').trim().toLowerCase();
  if (address !== GDI_SENDER_EMAIL) throw new Error(`campaign sender must be ${GDI_SENDER_EMAIL}`);
  return { name: name || 'Il team di Rainmakers', email: GDI_SENDER_EMAIL };
}

/** The editorial key only: refused if missing or identical to the website key (no shared key). */
export function gdiKey(read: (name: string) => string | undefined): string {
  const key = read(GDI_KEY_ENV);
  if (!key) throw new Error(`${GDI_KEY_ENV} missing in .env.local (dedicated key "RAINMAKERS - GOCCE DI INNOVAZIONE")`);
  if (key === read('BREVO_API_KEY')) throw new Error(`${GDI_KEY_ENV} must be the dedicated editorial key, not the website key BREVO_API_KEY`);
  return key;
}

// ── document → article (pure, unit-tested) ──
interface Para { style?: string; heading_level?: number | null; original_text: string; suggested_text?: string; has_suggestions?: boolean }
interface Tab { title?: string; paragraphs: Para[] }
interface DocExport { metadata?: { title?: string }; tabs: Tab[]; suggestions?: unknown[] }

export function tabToText(tab: Tab): NewsArticleText {
  const paras = tab.paragraphs.map((p) => ({ ...p, t: (p.original_text ?? '').trim() })).filter((p) => p.t);
  const isHeading = (p: Para) => p.style === 'Title' || (typeof p.heading_level === 'number' && p.heading_level >= 0 && p.style !== 'Normal');
  const titleIdx = Math.max(0, paras.findIndex(isHeading));
  const title = paras[titleIdx]?.t ?? '';
  const rest = paras.slice(titleIdx + 1);
  const summaryIdx = rest.findIndex((p) => !isHeading(p));
  const summary = summaryIdx >= 0 ? rest[summaryIdx].t : '';
  const body = rest.filter((_, i) => i !== summaryIdx).map((p) => (isHeading(p) ? `## ${p.t}` : p.t));
  return { title, summary, body };
}

export function docToTexts(doc: DocExport): { it: NewsArticleText; en?: NewsArticleText; pendingSuggestions: number } {
  const byTitle = (name: string) => doc.tabs.find((t) => (t.title ?? '').trim().toUpperCase() === name);
  const itTab = byTitle('IT') ?? doc.tabs[0];
  const enTab = byTitle('EN');
  const pending = doc.tabs.flatMap((t) => t.paragraphs).filter((p) => p.has_suggestions).length;
  return { it: tabToText(itTab), ...(enTab && enTab !== itTab ? { en: tabToText(enTab) } : {}), pendingSuggestions: pending };
}

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function campaignHtml(a: NewsArticle, siteUrl: string): string {
  const block = (t: NewsArticleText, url: string, more: string) =>
    `<h1 style="font-size:24px;line-height:1.25;color:#0b1a2c;margin:0 0 12px">${esc(t.title)}</h1>` +
    `<p style="font-size:16px;line-height:1.55;color:#24324a;margin:0 0 16px"><strong>${esc(t.summary)}</strong></p>` +
    t.body.map((p) => (p.startsWith('## ') ? `<h2 style="font-size:18px;color:#0b1a2c;margin:24px 0 8px">${esc(p.slice(3))}</h2>` : `<p style="font-size:15px;line-height:1.6;color:#24324a;margin:0 0 12px">${esc(p)}</p>`)).join('') +
    `<p style="margin:20px 0 0"><a href="${esc(url)}" style="color:#4b61d1;font-weight:700">${more}</a></p>`;
  const it = block(a.it, `${siteUrl}/it/news/${a.slug}`, 'Leggi sul sito →');
  const en = a.en ? `<hr style="border:0;border-top:1px solid #e6ebf5;margin:32px 0">${block(a.en, `${siteUrl}/en/news/${a.slug}`, 'Read on the website →')}` : '';
  return `<!doctype html><html><body style="margin:0;background:#eef2f9;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff;border-radius:12px">
<tr><td style="background:#0b1a2c;padding:20px 28px;border-radius:12px 12px 0 0"><span style="font-size:20px;font-weight:800;color:#fff">rainmakers</span><span style="font-size:12px;color:#9fe4f7;letter-spacing:.12em;text-transform:uppercase;padding-left:10px">Gocce di Innovazione</span></td></tr>
<tr><td style="padding:28px">${it}${en}</td></tr>
<tr><td style="padding:0 28px 28px;font-size:12px;color:#7a879c">Ricevi questa email perché ti sei iscritto a Gocce di Innovazione · You receive this email because you subscribed to Gocce di Innovazione. <a href="{{ unsubscribe }}" style="color:#7a879c">Disiscriviti / Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
}

// ── store, env, Brevo ──
const load = (): NewsArticle[] => JSON.parse(readFileSync(STORE, 'utf8')) as NewsArticle[];
const save = (all: NewsArticle[]) => writeFileSync(STORE, `${JSON.stringify(all, null, 2)}\n`);
function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const file = join(ROOT, '.env.local');
  if (!existsSync(file)) return undefined;
  const m = readFileSync(file, 'utf8').match(new RegExp(`^${name}=(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^"|"$/g, '') : undefined;
}
async function brevo(method: string, path: string, body?: unknown) {
  const key = gdiKey(env);
  const res = await fetch(`https://api.brevo.com/v3${path}`, {
    method,
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) throw new Error(`Brevo ${method} ${path.replace(/\d+/g, ':id')} → ${res.status} ${String(json.code ?? '')} ${String(json.message ?? '')}`.trim());
  return json;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);
function need(all: NewsArticle[], id: string): NewsArticle {
  const a = all.find((x) => x.id === id);
  if (!a) throw new Error(`no article "${id}": run prepare first`);
  return a;
}

async function main() {
  const cmd = process.argv[2];
  const id = arg('id');
  if (!cmd || !id || !/^[a-z0-9-]{3,60}$/.test(id)) throw new Error('usage: gdi-issue.ts <prepare|campaign|publish|test-send|send|status> --id gdi-YYYY-MM …');
  const all = load();

  if (cmd === 'prepare') {
    const doc = arg('doc');
    if (!doc) throw new Error('--doc <Google Doc URL or id> required');
    const out = mkdtempSync(join(tmpdir(), 'gdi-')); // outside the repository
    execFileSync('python', [READER, 'read', doc, '--out', out, '--no-raw'], { stdio: ['ignore', 'pipe', 'inherit'] });
    const jsonFile = readdirSync(out).find((f) => f.endsWith('.json'));
    if (!jsonFile) throw new Error('the reader produced no export');
    const exp = JSON.parse(readFileSync(join(out, jsonFile), 'utf8')) as DocExport & { metadata?: { id?: string; documentId?: string } };
    const texts = docToTexts(exp);
    if (texts.pendingSuggestions && !flag('use-original-text'))
      throw new Error(`${texts.pendingSuggestions} paragraph(s) with pending suggestions: accept/reject them in the Doc first (or --use-original-text)`);
    if (!texts.it.title || !texts.it.body.length) throw new Error('could not find a title and a body in the document');
    const existing = all.find((x) => x.id === id);
    if (existing?.status === 'published' && !flag('update-published')) throw new Error(`"${id}" is already published: pass --update-published to replace its text`);
    const article: NewsArticle = {
      id,
      slug: existing?.slug ?? `${slugify(texts.it.title)}`,
      date: arg('date') ?? existing?.date ?? new Date().toISOString().slice(0, 10),
      category: arg('category') ?? existing?.category ?? 'Articoli',
      status: existing?.status ?? 'draft',
      it: texts.it,
      ...(texts.en ? { en: texts.en } : {}),
      source: { googleDocId: String(exp.metadata?.documentId ?? exp.metadata?.id ?? doc), importedAt: new Date().toISOString() },
      ...(existing?.newsletter ? { newsletter: existing.newsletter } : {}),
      ...(existing?.publishedAt ? { publishedAt: existing.publishedAt } : {}),
    };
    if (all.some((x) => x.slug === article.slug && x.id !== id)) article.slug = `${article.slug}-${id}`;
    save(existing ? all.map((x) => (x.id === id ? article : x)) : [...all, article]);
    console.log(`prepared "${id}" (${article.status}): ${article.it.title} — ${article.en ? 'IT + EN' : 'IT only'}; review content/news/articles.json`);
    return;
  }

  const a = need(all, id);
  const update = (patch: Partial<NewsArticle>) => save(all.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  if (cmd === 'campaign') {
    if (a.newsletter?.status === 'sent') throw new Error('the campaign of this issue was already sent: nothing to change');
    const site = (env('NEWS_PUBLIC_SITE_URL') ?? env('NEXT_PUBLIC_SITE_URL') ?? 'https://rainmakers.it').replace(/\/$/, '');
    const listId = gdiListId(env('BREVO_GDI_LIST_ID'));
    const payload = {
      name: `Gocce di Innovazione – ${id}`,
      subject: a.it.title,
      previewText: a.it.summary.slice(0, 140),
      sender: gdiSender(env('BREVO_NEWSLETTER_SENDER_EMAIL') ?? env('BREVO_FROM_EMAIL'), env('BREVO_NEWSLETTER_SENDER_NAME')),
      htmlContent: campaignHtml(a, site),
      recipients: { listIds: [listId] },
      tag: `rm-gdi-${id}`,
    };
    if (a.newsletter?.brevoCampaignId) {
      const current = await brevo('GET', `/emailCampaigns/${a.newsletter.brevoCampaignId}`);
      if (current.status !== 'draft') throw new Error(`campaign is "${String(current.status)}", not a draft: not changed`);
      await brevo('PUT', `/emailCampaigns/${a.newsletter.brevoCampaignId}`, payload);
      console.log(`campaign draft ${a.newsletter.brevoCampaignId} updated (list ${listId}); nothing sent`);
    } else {
      const created = await brevo('POST', '/emailCampaigns', payload); // no scheduledAt → stays a draft
      update({ newsletter: { brevoCampaignId: Number(created.id), status: 'draft' } });
      console.log(`campaign draft ${String(created.id)} created on list ${listId}; nothing sent`);
    }
    return;
  }

  if (cmd === 'publish') {
    update({ status: 'published', publishedAt: a.publishedAt ?? new Date().toISOString() });
    console.log(`"${id}" marked published: commit content/news/articles.json and deploy to show it on /news`);
    return;
  }

  if (cmd === 'test-send') {
    const to = (arg('to') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!to.length || !a.newsletter?.brevoCampaignId) throw new Error('--to a@b.it required, and a campaign draft (run campaign first)');
    if (!flag('i-approve-test-send')) throw new Error('refused: a test email is a real email — add --i-approve-test-send after approval');
    await brevo('POST', `/emailCampaigns/${a.newsletter.brevoCampaignId}/sendTest`, { emailTo: to });
    console.log(`test email of campaign ${a.newsletter.brevoCampaignId} sent to ${to.length} named address(es)`);
    return;
  }

  if (cmd === 'send') {
    if (!flag('i-approve-sending-to-the-list')) throw new Error('refused: sending to the whole list needs --i-approve-sending-to-the-list');
    if (a.status !== 'published') throw new Error('publish the article (and deploy it) before sending the newsletter');
    if (!a.newsletter?.brevoCampaignId) throw new Error('no campaign draft: run campaign first');
    if (a.newsletter.status === 'sent') throw new Error('already sent: never twice');
    const current = await brevo('GET', `/emailCampaigns/${a.newsletter.brevoCampaignId}`);
    if (current.status !== 'draft') {
      update({ newsletter: { ...a.newsletter, status: 'sent' } });
      throw new Error(`campaign is "${String(current.status)}": not sent again (state recorded)`);
    }
    assertGdiRecipients(current); // edited by hand in Brevo? never to another list or segment
    await brevo('POST', `/emailCampaigns/${a.newsletter.brevoCampaignId}/sendNow`);
    update({ newsletter: { ...a.newsletter, status: 'sent', sentAt: new Date().toISOString() } });
    console.log(`campaign ${a.newsletter.brevoCampaignId} sent to the Gocce di Innovazione list`);
    return;
  }

  if (cmd === 'status') {
    const camp = a.newsletter?.brevoCampaignId ? await brevo('GET', `/emailCampaigns/${a.newsletter.brevoCampaignId}`).catch(() => null) : null;
    console.log(JSON.stringify({ id: a.id, slug: a.slug, status: a.status, date: a.date, languages: a.en ? 'it+en' : 'it', campaign: a.newsletter ?? null, brevoStatus: camp?.status ?? null }, null, 1));
    return;
  }
  throw new Error(`unknown command "${cmd}"`);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}
