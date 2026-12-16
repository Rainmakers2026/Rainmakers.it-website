/**
 * Italian Rainforest: which site the Rainmakers links point to and whether its map is embedded (B3, 2026-12-16).
 *
 * Pure function, shared by next.config.ts (CSP frame-src + build-time values inlined into server AND client code) and
 * content/shared.ts. Settings (Vercel → Environment Variables, read at build time: a change needs a redeploy):
 *
 * - NEXT_PUBLIC_RAINFOREST_URL   origin of the Italian Rainforest site (https). Default: the official domain in
 *                                Production, the Italian Rainforest Preview elsewhere. In Production a *.vercel.app
 *                                origin is refused (never a Preview / deployment URL on the public site).
 * - NEXT_PUBLIC_RAINFOREST_EMBED `on` | `off`. Default: OFF in Production (until the authorised Italian Rainforest
 *                                go-live), ON elsewhere. In Production it can only be on with a non-vercel.app origin.
 *
 * With the embed off the map section is not rendered at all (no empty block, no iframe) and the CSP frames nothing
 * from Italian Rainforest; the links to the Italian Rainforest site stay.
 */
export const RAINFOREST_PREVIEW_URL = 'https://italianrainforest-preview.vercel.app';
export const RAINFOREST_OFFICIAL_URL = 'https://www.italianrainforest.org';

export interface RainforestSettings {
  /** NEXT_PUBLIC_RAINFOREST_URL */
  url?: string;
  /** NEXT_PUBLIC_RAINFOREST_EMBED */
  embed?: string;
  /** VERCEL_ENV: production | preview | development (undefined locally) */
  vercelEnv?: string;
}

export interface RainforestConfig {
  origin: string;
  embed: boolean;
  /** Why the embed is on/off or why a setting was ignored (build log, tests) */
  notes: string[];
}

const isPreviewHost = (origin: string) => new URL(origin).hostname.endsWith('.vercel.app');

export function resolveRainforest(s: RainforestSettings): RainforestConfig {
  const production = s.vercelEnv === 'production';
  const notes: string[] = [];
  const fallback = production ? RAINFOREST_OFFICIAL_URL : RAINFOREST_PREVIEW_URL;

  let origin = fallback;
  const raw = (s.url ?? '').trim();
  if (raw) {
    try {
      const u = new URL(raw);
      if (u.protocol !== 'https:') notes.push(`NEXT_PUBLIC_RAINFOREST_URL ignored: not https (${u.protocol})`);
      else if (production && isPreviewHost(u.origin)) notes.push('NEXT_PUBLIC_RAINFOREST_URL ignored in Production: a vercel.app URL is not allowed');
      else origin = u.origin;
    } catch {
      notes.push('NEXT_PUBLIC_RAINFOREST_URL ignored: not a valid URL');
    }
  }

  const flag = (s.embed ?? '').trim().toLowerCase();
  let embed = !production;
  if (['on', 'true', '1', 'yes'].includes(flag)) embed = true;
  else if (['off', 'false', '0', 'no'].includes(flag)) embed = false;
  else if (flag) notes.push(`NEXT_PUBLIC_RAINFOREST_EMBED ignored: "${flag}" is not on/off`);
  if (embed && production && isPreviewHost(origin)) {
    embed = false;
    notes.push('embed off: Production never frames a vercel.app URL');
  }
  return { origin, embed, notes };
}
