import { randomUUID } from 'node:crypto';
import { runAfter } from '@/lib/pipeline/background';
import { crmFieldErrors, crmFormSchema, type CrmErrorCode, type CrmForm } from '@/lib/crm/schema';
import { FORMS } from '@/lib/crm/forms';
import { checkUploadMeta, isPdfSignature, maxUploadBytes, safeFileName, storagePath, MAX_UPLOAD_BYTES } from '@/lib/uploads';
import { deleteJoinDocument, uploadJoinDocument } from '@/lib/supabase/storage';
import { supabaseConfig } from '@/lib/supabase/rest';
import { notifyRequest } from '@/lib/notify/internal';
import { publicBaseUrl } from '@/lib/brevo/workflows';
import { FORM_TABLE, welcomeEnabled } from '@/lib/pipeline/config';
import { insertRequest } from '@/lib/pipeline/requests';
import { processRow } from '@/lib/pipeline/process';
import { subscribe } from '@/lib/pipeline/newsletter';
import { guard, isBot, json } from '@/lib/api/guard';
import { FORMS_FALLBACK_EMAIL, formsEnabled } from '@/lib/feature-switches';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** File (≤ 4 MB) + form fields; anything bigger is refused before parsing. */
const MAX_REQUEST_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;
const devMock = () => process.env.NODE_ENV !== 'production' || process.env.LEADS_MOCK === '1';

const invalid = (fields: Record<string, CrmErrorCode>) => json({ ok: false, error: 'validation', fields }, 422);

/** Page the request came from: the same-origin Referer path, else what the form says (validated), else none. */
function sourcePage(req: Request, fromForm: string | undefined): string | undefined {
  try {
    const ref = new URL(req.headers.get('referer') ?? '');
    if (ref.host === new URL(req.url).host && /^\/[A-Za-z0-9/_.-]*$/.test(ref.pathname)) return ref.pathname.slice(0, 300);
  } catch {
    // no or malformed Referer
  }
  return fromForm;
}

/**
 * "Come vuoi iniziare?" (2026-11-11): company, startup, investor, Giveback and job forms → the CRM "Rainmakers OS"
 * (supabase/migrations/0010_crm.sql → crm_submit). multipart/form-data: `payload` (JSON, lib/crm/schema.ts) + optional
 * `file` (PDF; pitch deck and CV only).
 * Order: validate → upload to the private bucket → the form's own Supabase table (lib/pipeline) → on failure delete
 * the upload → internal SMTP notification to info@rainmakers.it (lib/notify, no attachment) → Airtable staging, Brevo
 * list and welcome email in the background → newsletter confirmation email, only if the separate box was ticked.
 * Technical fields (form id and type, area, brand, privacy version) come from lib/crm/forms.ts, never from the browser.
 */
export async function POST(req: Request) {
  // forms switched off (urgent go-live before the Supabase realign): honest 503 with the e-mail contact
  if (!formsEnabled()) return json({ ok: false, error: 'forms_unavailable', contact: FORMS_FALLBACK_EMAIL }, 503);
  const blocked = guard(req, 'join');
  if (blocked) return blocked;

  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > MAX_REQUEST_BYTES) return json({ ok: false, error: 'too_large', fields: { file: 'fileTooLarge' } }, 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  let body: unknown;
  try {
    body = JSON.parse(String(form.get('payload') ?? ''));
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }
  const b = body as { company_website_hp?: unknown; elapsedMs?: unknown };
  if (isBot(b?.company_website_hp, b?.elapsedMs)) return json({ ok: true });

  const parsed = crmFormSchema.safeParse(body);
  if (!parsed.success) return invalid(crmFieldErrors(parsed.error));
  const data: CrmForm = parsed.data;
  const def = FORMS[data.form];

  // File checks: declared metadata, size limit, then the real content signature (pitch deck and CV only)
  const entry = form.get('file');
  const file = def.document && entry instanceof File && entry.size > 0 ? entry : null;
  let bytes: Uint8Array | null = null;
  if (file) {
    const metaError = checkUploadMeta(file, maxUploadBytes());
    if (metaError) return invalid({ file: metaError });
    bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength > maxUploadBytes()) return invalid({ file: 'fileTooLarge' });
    if (!isPdfSignature(bytes)) return invalid({ file: 'fileType' });
  }
  if (def.document && !file && !data.documentLink) return invalid({ file: 'fileOrLink' });

  const configured = !!supabaseConfig('service');
  let stored: { path: string; name: string; size: number } | null = null;
  if (file && bytes && configured) {
    const path = storagePath(def.document === 'pitch' ? 'pitch' : 'cv', randomUUID());
    const upload = await uploadJoinDocument(path, bytes);
    if (!upload.ok) return json({ ok: false, error: upload.reason }, 500);
    stored = { path, name: safeFileName(file.name), size: bytes.byteLength };
  }

  // 2026-12-01: one table per form (lib/pipeline), then Airtable + Brevo + welcome email in the background (outbox)
  const result = configured
    ? await insertRequest(data, { sourcePage: sourcePage(req, data.sourcePage) ?? null, document: stored })
    : ({ ok: false, reason: 'not_configured' } as const);

  // Internal SMTP notification (triggers 1–4, lib/notify): the request is valid; it does not depend on the CRM save,
  // whose outcome it reports. Awaited (never cut short by the serverless runtime); a failure never changes the answer.
  const document = file ? 'file' : data.documentLink ? 'link' : null;

  if (!result.ok) {
    if (stored) await deleteJoinDocument(stored.path);
    await notifyRequest(data, { stored: false, document });
    if (result.reason === 'error') return json({ ok: false, error: 'error' }, 500);
    // Not configured: development accepts and logs; production reaches the team by email only, never pretends
    // to have stored the request
    if (devMock()) {
      console.info('[join] Supabase not configured — mock mode, nothing stored');
      return json({ ok: true, duplicate: false, stored: false });
    }
    return json({ ok: false, error: 'not_configured' }, 500);
  }

  if (result.duplicate) {
    // Same request already recorded (double click / retry): drop the extra copy of the file, don't notify twice
    if (stored) await deleteJoinDocument(stored.path);
    return json({ ok: true, duplicate: true });
  }

  const baseUrl = publicBaseUrl(req);
  // Airtable staging, Brevo list and the welcome email: after the answer, state kept in Supabase (retried by the job)
  const table = FORM_TABLE[data.form];
  const rowId = result.row.id;
  runAfter(() => processRow(table, rowId));
  await notifyRequest(data, { stored: true, document });

  // Newsletter: double opt-in email only when the separate box was ticked (never subscribed automatically)
  const newsletter = data.newsletterOptIn
    ? await subscribe({ email: data.email, firstName: data.firstName, lastName: data.lastName, locale: data.locale, baseUrl })
    : null;
  // welcomeEmail: the page mentions a confirmation email only when the welcome emails are on (never a false promise)
  return json({ ok: true, duplicate: false, newsletter, welcomeEmail: welcomeEnabled() });
}

export function GET() {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
}
