import 'server-only';
import { createHash } from 'node:crypto';
import type { CrmForm } from '@/lib/crm/schema';
import { readableFields } from '@/lib/crm/readable';
import { sendInternal, type SmtpResult } from './smtp';

/**
 * The five internal email triggers (team request 2026-12-01), always in Italian, to INTERNAL_NOTIFICATION_EMAIL:
 *   1 Innova la tua azienda (and "Investi con noi", same CRM table) · 2 Accelera la tua startup · 3 Unisciti al Giveback
 *   4 Lavora con noi · 5 Gocce di Innovazione (request to subscribe: the double opt-in is still to be confirmed)
 * Only for requests that passed validation and the anti-spam checks; never for duplicates. No attachment, no CV or
 * pitch deck, no link to them. Every value from the form is escaped (HTML) and kept on one line where it matters.
 */
export type TriggerKey = 'innovate' | 'accelerate' | 'giveback' | 'job' | 'newsletter';

export const TRIGGERS: Record<TriggerKey, { subject: string; title: string; intro: string }> = {
  innovate: {
    subject: '[RAINMAKERS] Nuova richiesta – Innova la tua azienda',
    title: 'Innova la tua azienda',
    intro: 'È stata ricevuta una nuova richiesta di innovazione aziendale attraverso il sito Rainmakers.it.',
  },
  accelerate: {
    subject: '[RAINMAKERS] Nuova richiesta – Accelera la tua startup',
    title: 'Accelera la tua startup',
    intro: 'È stata ricevuta una nuova richiesta di accelerazione startup attraverso il sito Rainmakers.it.',
  },
  giveback: {
    subject: '[RAINMAKERS] Nuova richiesta – Unisciti al Giveback',
    title: 'Unisciti al Giveback',
    intro: 'Un nuovo contatto ha manifestato interesse a contribuire alle iniziative Giveback di Rainmakers.',
  },
  job: {
    subject: '[RAINMAKERS] Nuova candidatura – Lavora con noi',
    title: 'Lavora con noi',
    intro: 'È stata ricevuta una nuova candidatura attraverso il sito Rainmakers.it.',
  },
  // Double opt-in: the person has asked to subscribe and must still confirm by email — never called "iscritto" here
  newsletter: {
    subject: '[RAINMAKERS] Nuova richiesta di iscrizione – Gocce di Innovazione',
    title: 'Gocce di Innovazione – richiesta di iscrizione',
    intro:
      'Un nuovo utente ha richiesto l’iscrizione alla newsletter Gocce di Innovazione attraverso il sito Rainmakers.it. L’iscrizione diventa effettiva solo dopo la conferma tramite il link ricevuto via email (double opt-in).',
  },
};

/** Name of the form as shown on the site ("Investi con noi" shares trigger 1 with "Innova la tua azienda") */
const FORM_NAME: Record<CrmForm['form'], string> = {
  company: 'Innova la tua azienda',
  invest: 'Investi con noi',
  startup: 'Accelera la tua startup',
  giveback: 'Unisciti al Giveback',
  job: 'Lavora con noi',
};

export const FORM_TRIGGER: Record<CrmForm['form'], TriggerKey> = {
  company: 'innovate',
  invest: 'innovate',
  startup: 'accelerate',
  giveback: 'giveback',
  job: 'job',
};

// ── environment, time ──
export function environmentLabel(): string {
  const env = process.env.VERCEL_ENV;
  return env === 'production' ? 'Production' : env === 'preview' ? 'Preview' : 'Locale (sviluppo)';
}
const isTest = () => process.env.VERCEL_ENV !== 'production';
export const romeTime = (d = new Date()) =>
  `${new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'full', timeStyle: 'medium' }).format(d)} (Europe/Rome)`;

// ── duplicate guard (no database): same request within the window → one email per server instance ──
const WINDOW_MS = 15 * 60_000;
const seen = new Map<string, number>();
/** true the first time a key is seen in the window. Exported for tests. */
export function firstTime(key: string, now = Date.now()): boolean {
  for (const [k, t] of seen) if (now - t > WINDOW_MS) seen.delete(k);
  if (seen.has(key)) return false;
  seen.set(key, now);
  return true;
}
/** Releases a key when the send failed, so that a retry of the same request can notify. */
const release = (key: string) => seen.delete(key);
export const resetDuplicateGuard = () => seen.clear();

// ── rendering ──
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

export interface InternalEmail {
  subject: string;
  html: string;
  text: string;
}

export function renderInternal(trigger: TriggerKey, rows: [string, string][], message: string | null): InternalEmail {
  const t = TRIGGERS[trigger];
  const subject = `${isTest() ? '[TEST PREVIEW] ' : ''}${t.subject}`;
  const clean = rows.map(([k, v]) => [k, clip(String(v).replace(/\s+/g, ' ').trim(), 500)] as [string, string]).filter(([, v]) => v);
  const msg = message ? clip(message.trim(), 5000) : '';

  const text = [
    t.title.toUpperCase(),
    '',
    t.intro,
    '',
    ...clean.map(([k, v]) => `${k}: ${v}`),
    ...(msg ? ['', 'Messaggio:', msg] : []),
    '',
    '—',
    'Notifica automatica interna del sito Rainmakers.it. Rispondendo a questa email si scrive direttamente al richiedente.',
  ].join('\n');

  const rowHtml = clean
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;color:#5b6b85;font-size:13px;white-space:nowrap;vertical-align:top;border-bottom:1px solid #e6ebf5">${esc(k)}</td><td style="padding:8px 0;color:#0b1a2c;font-size:14px;vertical-align:top;border-bottom:1px solid #e6ebf5;word-break:break-word">${esc(v)}</td></tr>`,
    )
    .join('');
  const msgHtml = msg
    ? `<p style="margin:24px 0 8px;color:#5b6b85;font-size:13px">Messaggio</p><div style="margin:0;padding:14px 16px;background:#f3f6fc;border-left:3px solid #4b61d1;color:#0b1a2c;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(msg)}</div>`
    : '';
  const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef2f9;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0b1a2c;padding:20px 24px">
<span style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff">rainmakers</span><span style="font-size:12px;color:#9fe4f7;letter-spacing:0.12em;text-transform:uppercase;padding-left:10px">Notifica interna</span>
</td></tr>
<tr><td style="padding:28px 24px 8px">
${isTest() ? '<p style="margin:0 0 12px;display:inline-block;padding:3px 8px;border-radius:4px;background:#fff4d6;color:#7a5600;font-size:12px;font-weight:700">TEST PREVIEW</p>' : ''}
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#0b1a2c">${esc(t.title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#24324a">${esc(t.intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowHtml}</table>
${msgHtml}
</td></tr>
<tr><td style="padding:20px 24px 24px;font-size:12px;line-height:1.5;color:#7a879c">Notifica automatica interna del sito Rainmakers.it. Rispondendo a questa email si scrive direttamente al richiedente.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text };
}

// ── the triggers ──
export type NotifyOutcome = SmtpResult | { ok: false; reason: 'duplicate' };

/** Triggers 1–4: a request form that passed validation. `stored` = outcome of the CRM save (the trigger never needs it). */
export async function notifyRequest(form: CrmForm, ctx: { stored: boolean; document: 'file' | 'link' | null }): Promise<NotifyOutcome> {
  const key = `req:${form.idempotencyKey}`;
  if (!firstTime(key)) return { ok: false, reason: 'duplicate' };
  const trigger = FORM_TRIGGER[form.form];
  const fields = readableFields(form);
  // never a link to the pitch deck / CV, never the file
  delete fields['Link al documento'];
  delete fields.Lingua;
  const { Nome, Cognome, Email, Organizzazione, ...rest } = fields;
  const rows: [string, string][] = [
    ['Data e ora', romeTime()],
    ['Form', FORM_NAME[form.form]],
    ['Nome e cognome', [Nome, Cognome].filter(Boolean).join(' ')],
    ['Email', Email ?? form.email],
    ['Organizzazione', Organizzazione ?? ''],
    ...Object.entries(rest),
    ['Documento', ctx.document === 'file' ? 'PDF caricato (non allegato: archivio privato del CRM)' : ctx.document === 'link' ? 'Link fornito (non riportato: vedi il CRM)' : ''],
    ['Lingua del sito', form.locale === 'en' ? 'Inglese (EN)' : 'Italiano (IT)'],
    ['Ambiente', environmentLabel()],
    ['Registrazione nel CRM', ctx.stored ? 'Salvata' : 'NON salvata (errore tecnico: al richiedente è stato mostrato un errore)'],
  ];
  const mail = renderInternal(trigger, rows, form.message ?? null);
  const sent = await sendInternal({ ...mail, replyTo: form.email, tag: `rm-internal-${trigger}` });
  if (!sent.ok) release(key);
  return sent;
}

/** Trigger 5: a new request to subscribe to Gocce di Innovazione (pending double opt-in). */
export async function notifyNewsletterRequest(s: { email: string; firstName?: string | null; lastName?: string | null; locale: string; source?: string | null; stored: boolean }): Promise<NotifyOutcome> {
  const key = `nl:${createHash('sha256').update(s.email.trim().toLowerCase()).digest('hex')}`;
  if (!firstTime(key)) return { ok: false, reason: 'duplicate' };
  const rows: [string, string][] = [
    ['Data e ora', romeTime()],
    ['Form', 'Iscrizione alla newsletter Gocce di Innovazione'],
    ['Nome e cognome', [s.firstName, s.lastName].filter(Boolean).join(' ')],
    ['Email', s.email],
    ['Stato', 'In attesa di conferma (double opt-in)'],
    ['Punto del sito', s.source ? { footer: 'Footer', final: 'Invito finale', news: 'Pagina News', popup: 'Popup' }[s.source] ?? s.source : ''],
    ['Lingua del sito', s.locale === 'en' ? 'Inglese (EN)' : 'Italiano (IT)'],
    ['Ambiente', environmentLabel()],
    ['Registrazione nel CRM', s.stored ? 'Salvata' : 'NON salvata (errore tecnico: al richiedente è stato mostrato un errore)'],
  ];
  const mail = renderInternal('newsletter', rows, null);
  const sent = await sendInternal({ ...mail, replyTo: s.email, tag: 'rm-internal-newsletter' });
  if (!sent.ok) release(key);
  return sent;
}
