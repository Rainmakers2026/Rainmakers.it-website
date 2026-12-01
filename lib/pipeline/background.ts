import 'server-only';
import { after } from 'next/server';

/**
 * Work that runs after the answer is sent (Vercel keeps the function alive for it via waitUntil). Outside a request
 * scope (scripts, tests) it simply starts at once. Either way the state lives in Supabase: whatever does not finish
 * here is picked up by the retry job.
 */
export function runAfter(task: () => Promise<unknown>): void {
  try {
    after(task);
  } catch {
    void task().catch(() => {});
  }
}
