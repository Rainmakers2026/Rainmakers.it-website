import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';

/**
 * The ONE SMTP service of the site (Brevo SMTP relay, 2026-12-01): internal notifications to the team inbox.
 *   site form → API route (Node.js runtime) → smtp-relay.brevo.com:587 (STARTTLS required) → INTERNAL_NOTIFICATION_EMAIL
 * Independent from the CRM pipeline (Supabase / Airtable / Brevo lists): no database, list or Brevo automation in between.
 *
 * Sender and recipient come from the environment only, never from the browser. Credentials are read here, server-side,
 * and never logged. Sends are awaited by the routes (never fire-and-forget in a serverless function), with short timeouts.
 * INTERNAL_NOTIFICATION_DRY_RUN=1: the message is built and logged by tag, but never handed to the SMTP server.
 */
export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  to: string;
}

export function smtpConfig(): SmtpConfig | null {
  const host = process.env.BREVO_SMTP_HOST;
  const user = process.env.BREVO_SMTP_USER;
  const pass = process.env.BREVO_SMTP_PASSWORD;
  const from = process.env.BREVO_SMTP_FROM;
  if (!host || !user || !pass || !from) return null;
  return {
    host,
    port: Number(process.env.BREVO_SMTP_PORT) || 587,
    user,
    pass,
    from,
    to: process.env.INTERNAL_NOTIFICATION_EMAIL || 'info@rainmakers.it',
  };
}

export const SENDER_NAME = 'Rainmakers Website';
export const smtpDryRun = () => process.env.INTERNAL_NOTIFICATION_DRY_RUN === '1' || process.env.INTERNAL_NOTIFICATION_DRY_RUN === 'true';

let cached: { key: string; transporter: Transporter } | null = null;
/** Tests replace the transport (no network). */
let testTransport: Pick<Transporter, 'sendMail' | 'verify'> | null = null;
export function setTestTransport(t: Pick<Transporter, 'sendMail' | 'verify'> | null) {
  testTransport = t;
}

function transporter(cfg: SmtpConfig): Pick<Transporter, 'sendMail' | 'verify'> {
  if (testTransport) return testTransport;
  const key = `${cfg.host}:${cfg.port}:${cfg.user}`;
  if (cached?.key === key) return cached.transporter;
  const t = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465, // 587: plain connection upgraded with STARTTLS…
    requireTLS: cfg.port !== 465, // …which is mandatory (no fallback to clear text)
    auth: { user: cfg.user, pass: cfg.pass },
    tls: { minVersion: 'TLSv1.2', servername: cfg.host },
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 10_000,
  });
  cached = { key, transporter: t };
  return t;
}

export type SmtpResult =
  | { ok: true; messageId: string; simulated?: boolean }
  | { ok: false; reason: 'not_configured' | 'rejected' | 'auth' | 'timeout' | 'error'; code?: string };

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

/** One message to the internal inbox. `tag` goes to Brevo (X-Mailin-Tag) to find it in the transactional logs. */
export async function sendInternal(msg: { subject: string; html: string; text: string; replyTo?: string | null; tag: string }): Promise<SmtpResult> {
  const cfg = smtpConfig();
  if (!cfg) {
    console.error('[smtp] not configured', msg.tag);
    return { ok: false, reason: 'not_configured' };
  }
  const replyTo = msg.replyTo && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(msg.replyTo) ? msg.replyTo : undefined;
  if (smtpDryRun()) {
    console.info('[smtp] simulated (INTERNAL_NOTIFICATION_DRY_RUN)', msg.tag);
    return { ok: true, messageId: `simulated:${msg.tag}`, simulated: true };
  }
  try {
    const info = await transporter(cfg).sendMail({
      from: { name: SENDER_NAME, address: cfg.from },
      to: cfg.to,
      ...(replyTo ? { replyTo } : {}),
      subject: oneLine(msg.subject),
      text: msg.text,
      html: msg.html,
      headers: { 'X-Mailin-Tag': oneLine(msg.tag) },
    });
    // Accepted by the SMTP server (not the same as delivered to the inbox)
    if (info.rejected?.length || !info.accepted?.length) {
      console.error('[smtp] recipient rejected', msg.tag);
      return { ok: false, reason: 'rejected' };
    }
    console.info('[smtp] accepted', msg.tag);
    return { ok: true, messageId: String(info.messageId ?? 'accepted') };
  } catch (err) {
    const e = err as { code?: string; responseCode?: number };
    const reason = e.code === 'EAUTH' ? 'auth' : e.code === 'ETIMEDOUT' || e.code === 'ESOCKET' || e.code === 'ECONNECTION' ? 'timeout' : e.responseCode && e.responseCode >= 500 ? 'rejected' : 'error';
    // code and SMTP status only: never the credentials or the message
    console.error('[smtp] send failed', msg.tag, e.code ?? '', e.responseCode ?? '');
    return { ok: false, reason, code: e.code };
  }
}

/** Connection + STARTTLS + authentication check, without sending anything. */
export async function verifySmtp(): Promise<{ ok: boolean; reason?: string }> {
  const cfg = smtpConfig();
  if (!cfg) return { ok: false, reason: 'not_configured' };
  try {
    await transporter(cfg).verify();
    return { ok: true };
  } catch (err) {
    const e = err as { code?: string; responseCode?: number };
    return { ok: false, reason: `${e.code ?? 'error'}${e.responseCode ? `_${e.responseCode}` : ''}` };
  }
}
