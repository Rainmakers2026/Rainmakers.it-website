import 'server-only';
import { authHeaders, supabaseConfig } from '@/lib/supabase/rest';
import type { PipelineTable } from './config';

/** Minimal PostgREST access with the service key (server only). Errors carry status + Postgres code, never data. */
export type StoreResult<T> = { ok: true; data: T } | { ok: false; status: number; code?: string };

async function call<T>(method: string, path: string, body?: unknown, prefer?: string): Promise<StoreResult<T>> {
  const cfg = supabaseConfig('service');
  if (!cfg) return { ok: false, status: 0, code: 'not_configured' };
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      method,
      headers: { ...authHeaders(cfg.key), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
    const text = await res.text();
    if (!res.ok) {
      let code: string | undefined;
      try {
        code = (JSON.parse(text) as { code?: string }).code;
      } catch {
        code = undefined;
      }
      return { ok: false, status: res.status, code };
    }
    return { ok: true, data: (text ? JSON.parse(text) : null) as T };
  } catch {
    return { ok: false, status: 0, code: 'network_error' };
  }
}

export const insertRow = <T>(table: PipelineTable, row: Record<string, unknown>) =>
  call<T[]>('POST', table, row, 'return=representation');

export const selectRows = <T>(table: PipelineTable, query: string) => call<T[]>('GET', `${table}?${query}`);

export async function getRow<T>(table: PipelineTable, id: string): Promise<T | null> {
  const r = await selectRows<T>(table, `id=eq.${encodeURIComponent(id)}&select=*`);
  return r.ok ? (r.data[0] ?? null) : null;
}

export const updateRow = <T>(table: PipelineTable, id: string, patch: Record<string, unknown>, extraFilter = '') =>
  call<T[]>('PATCH', `${table}?id=eq.${encodeURIComponent(id)}${extraFilter}`, patch, 'return=representation');

/** Delete one row, only within the given extra filter (e.g. `&is_test=eq.true`). Returns the deleted rows. */
export const deleteRow = <T>(table: PipelineTable, id: string, extraFilter = '') =>
  call<T[]>('DELETE', `${table}?id=eq.${encodeURIComponent(id)}${extraFilter}`, undefined, 'return=representation');
