/**
 * Reading the master document from Google Drive, READ-ONLY.
 *
 * Cloud (GitHub Actions): a dedicated Google service account that can see ONLY the master document (shared with it as
 * Viewer). Preferred: Workload Identity Federation — GitHub's OIDC token is exchanged for a 1-hour access token of the
 * service account (env COPY_SYNC_GOOGLE_ACCESS_TOKEN), no key exists anywhere. Fallback: a JSON key in the secret
 * COPY_SYNC_GOOGLE_SA_KEY. Scopes drive.readonly + documents.readonly; tokens are never printed. No user OAuth refresh
 * token leaves the local computer.
 * Local: the global reader ~/.rainmakers-google (account tecnico di lettura) exports the .docx; its token is never read here.
 */
import { createSign } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseDocx, type ParsedDoc } from './docx';
import { parseGoogleDoc, type GoogleDocJson } from './gdoc';

export interface RemoteMeta {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  md5Checksum: string | null;
  version: string | null;
}

export class RemoteError extends Error {
  constructor(
    message: string,
    readonly kind: 'auth' | 'permission' | 'not_found' | 'unreachable' | 'format',
  ) {
    super(message);
  }
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function serviceAccountToken(keyJson: string, fetchImpl: typeof fetch): Promise<string> {
  let key: { client_email: string; private_key: string; token_uri?: string };
  try {
    key = JSON.parse(keyJson);
  } catch {
    throw new RemoteError('COPY_SYNC_GOOGLE_SA_KEY non è un JSON valido', 'auth');
  }
  const now = Math.floor(Date.now() / 1000);
  const aud = key.token_uri ?? 'https://oauth2.googleapis.com/token';
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/documents.readonly', aud, iat: now, exp: now + 3600 }));
  const sig = b64url(createSign('RSA-SHA256').update(`${head}.${claims}`).sign(key.private_key));
  const res = await fetchImpl(aud, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${sig}` }),
  }).catch(() => {
    throw new RemoteError('Google OAuth non raggiungibile', 'unreachable');
  });
  if (!res.ok) throw new RemoteError(`autenticazione Google rifiutata (HTTP ${res.status}): chiave revocata o scaduta`, 'auth');
  return ((await res.json()) as { access_token: string }).access_token;
}

async function drive(url: string, token: string, fetchImpl: typeof fetch): Promise<Response> {
  const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {
    throw new RemoteError('Google Drive non raggiungibile', 'unreachable');
  });
  if (res.status === 401) throw new RemoteError('token Google non valido o scaduto', 'auth');
  if (res.status === 403) throw new RemoteError('il service account non ha accesso al documento', 'permission');
  if (res.status === 404) throw new RemoteError('documento non trovato o non condiviso con il service account', 'not_found');
  if (res.status >= 500 || res.status === 429) throw new RemoteError(`Google Drive temporaneamente non disponibile (HTTP ${res.status})`, 'unreachable');
  if (!res.ok) throw new RemoteError(`Google Drive HTTP ${res.status}`, 'unreachable');
  return res;
}

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export interface CloudAuth {
  /** Workload Identity Federation: access token of the service account (preferred, no persistent key) */
  accessToken?: string;
  /** fallback: JSON key of the service account */
  keyJson?: string;
}

export function cloudAuthFromEnv(): CloudAuth {
  const a = { accessToken: process.env.COPY_SYNC_GOOGLE_ACCESS_TOKEN || undefined, keyJson: process.env.COPY_SYNC_GOOGLE_SA_KEY || undefined };
  if (!a.accessToken && !a.keyJson) throw new RemoteError('credenziale cloud mancante (Workload Identity Federation o COPY_SYNC_GOOGLE_SA_KEY)', 'auth');
  return a;
}

/** Metadata first (cheap): the caller downloads only when md5 / modifiedTime differ from the snapshot. */
export async function remoteMeta(docId: string, auth: CloudAuth | string, fetchImpl: typeof fetch = fetch): Promise<{ meta: RemoteMeta; token: string }> {
  const a: CloudAuth = typeof auth === 'string' ? { keyJson: auth } : auth;
  const token = a.accessToken ?? (await serviceAccountToken(a.keyJson ?? '', fetchImpl));
  const res = await drive(`https://www.googleapis.com/drive/v3/files/${docId}?fields=id,name,mimeType,modifiedTime,md5Checksum,version&supportsAllDrives=true`, token, fetchImpl);
  const m = (await res.json()) as RemoteMeta;
  return { meta: { ...m, md5Checksum: m.md5Checksum ?? null, version: m.version ?? null }, token };
}

/** Reads the document: a native Google Doc through the Docs API (PREVIEW_WITHOUT_SUGGESTIONS for the text, SUGGESTIONS_INLINE
 *  only to report cells with pending suggestions), a .docx by download. */
export async function remoteRead(meta: RemoteMeta, token: string, fetchImpl: typeof fetch = fetch): Promise<ParsedDoc> {
  if (meta.mimeType === 'application/vnd.google-apps.document') {
    const get = async (mode: string) =>
      (await (await drive(`https://docs.googleapis.com/v1/documents/${meta.id}?includeTabsContent=true&suggestionsViewMode=${mode}`, token, fetchImpl)).json()) as GoogleDocJson;
    return parseGoogleDoc(await get('PREVIEW_WITHOUT_SUGGESTIONS'), await get('SUGGESTIONS_INLINE'));
  }
  return parseDocx(await remoteDownload(meta, token, fetchImpl));
}

export async function remoteDownload(meta: RemoteMeta, token: string, fetchImpl: typeof fetch = fetch): Promise<Buffer> {
  const url =
    meta.mimeType === 'application/vnd.google-apps.document'
      ? `https://www.googleapis.com/drive/v3/files/${meta.id}/export?mimeType=${encodeURIComponent(DOCX)}` // native Doc → .docx (suggestions kept as tracked changes)
      : meta.mimeType === DOCX
        ? `https://www.googleapis.com/drive/v3/files/${meta.id}?alt=media&supportsAllDrives=true`
        : null;
  if (!url) throw new RemoteError(`formato non supportato: ${meta.mimeType}`, 'format');
  const buf = Buffer.from(await (await drive(url, token, fetchImpl)).arrayBuffer());
  if (buf.length < 1000) throw new RemoteError('documento scaricato vuoto o incompleto', 'format');
  return buf;
}

/** Local: export through the global read-only reader (account tecnico di lettura) and parse what it saved. */
export function localExport(docId: string): { doc: ParsedDoc; meta: Partial<RemoteMeta> } {
  const reader = path.join(os.homedir(), '.rainmakers-google', 'google_docs_reader.py');
  if (!fs.existsSync(reader)) throw new RemoteError('lettore Google locale non installato (~/.rainmakers-google)', 'auth');
  let out: string;
  try {
    out = execFileSync('python', ['-I', reader, 'read', docId], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    const code = (e as { status?: number }).status;
    const kinds: Record<number, RemoteError['kind']> = { 3: 'auth', 4: 'permission', 5: 'not_found' };
    throw new RemoteError(`lettore locale: uscita ${code}`, kinds[code ?? 0] ?? 'unreachable');
  }
  const line = out.trim().split('\n').pop() ?? '{}';
  const { output_dir: dir } = JSON.parse(line) as { output_dir: string };
  const raw = (f: string) => path.join(dir, 'raw', f);
  const drv = JSON.parse(fs.readFileSync(raw('drive-file.json'), 'utf8')) as Partial<RemoteMeta>;
  if (fs.existsSync(raw('document.docx'))) return { doc: parseDocx(fs.readFileSync(raw('document.docx'))), meta: drv };
  const json = (f: string) => JSON.parse(fs.readFileSync(raw(f), 'utf8')) as GoogleDocJson;
  return { doc: parseGoogleDoc(json('docs-preview-without-suggestions.json'), json('docs-inline.json')), meta: drv };
}
