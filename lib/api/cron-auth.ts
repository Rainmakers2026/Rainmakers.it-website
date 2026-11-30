import 'server-only';
import { timingSafeEqual } from 'node:crypto';

/** Constant-time comparison of the Authorization header with "Bearer <CRON_SECRET>" (Vercel Cron). */
export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
