import type { NextConfig } from 'next';
import { resolveRainforest } from './lib/rainforest-config';
import { resolveForms, resolveLegalDraft, resolveReviewsForm, resolveWpArchive } from './lib/feature-switches';
import { legacyRedirects } from './lib/legacy-redirects';

const isDev = process.env.NODE_ENV !== 'production';
const buildCommit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.RM_BUILD_COMMIT || '';

// Italian Rainforest (lib/rainforest-config.ts): site origin + map embed switch, resolved once at build time and inlined
// (env below) so server and client code agree. Only the embedded origin may be framed; nothing when the embed is off
// (default in Production until the Italian Rainforest go-live: NEXT_PUBLIC_RAINFOREST_EMBED=on turns it on).
const rainforest = resolveRainforest({
  url: process.env.NEXT_PUBLIC_RAINFOREST_URL,
  embed: process.env.NEXT_PUBLIC_RAINFOREST_EMBED,
  vercelEnv: process.env.VERCEL_ENV,
});
for (const note of rainforest.notes) console.warn(`[rainforest] ${note}`);
const rainforestFrames = rainforest.embed ? [rainforest.origin] : [];
// WordPress archive pages + their 301s (lib/feature-switches.ts): resolved once, used by env and redirects() below
const wpArchive = resolveWpArchive(process.env.NEXT_PUBLIC_WP_ARCHIVE, process.env.VERCEL_ENV);

// Inline scripts are limited to JSON-LD, the reveal bootstrap and Next's own runtime.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://vitals.vercel-insights.com",
  // YouTube player is loaded only after a click, in privacy-enhanced mode (components/YouTubeFacade.tsx)
  // Italian Rainforest map: loaded only when its popup is opened (components/visuals/RainforestMap.tsx), if enabled
  `frame-src ${['https://www.youtube-nocookie.com', ...rainforestFrames].join(' ')}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  // Preview / development: never indexed (lib/seo.ts isIndexable)
  ...(process.env.VERCEL_ENV === 'production' ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
  // built commit (Git builds: VERCEL_GIT_COMMIT_SHA; CLI deploys: --build-env RM_BUILD_COMMIT=<sha>), so
  // scripts/verify-preview.ts can check that the preview serves the expected version. Public repo: not a secret.
  ...(buildCommit ? [{ key: 'X-Rm-Build', value: buildCommit.slice(0, 12) }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // build-time values read by content/shared.ts (rainforest.url / rainforest.embedEnabled), identical on server and client
  env: {
    RM_RAINFOREST_ORIGIN: rainforest.origin,
    RM_RAINFOREST_EMBED: rainforest.embed ? '1' : '0',
    // review form switch (lib/feature-switches.ts): off unless NEXT_PUBLIC_REVIEWS_FORM=on
    RM_REVIEWS_FORM: resolveReviewsForm(process.env.NEXT_PUBLIC_REVIEWS_FORM) ? '1' : '0',
    // request forms + Gocce signup (lib/feature-switches.ts): off in Production unless NEXT_PUBLIC_FORMS=on
    RM_FORMS: resolveForms(process.env.NEXT_PUBLIC_FORMS, process.env.VERCEL_ENV) ? '1' : '0',
    // WordPress archive /it/news/archivio (lib/feature-switches.ts): off in Production unless NEXT_PUBLIC_WP_ARCHIVE=on
    RM_WP_ARCHIVE: wpArchive ? '1' : '0',
    // privacy / cookie text (lib/feature-switches.ts): draft under legal review outside Production, frozen published text in
    // Production unless NEXT_PUBLIC_LEGAL_DRAFT=on (after the legal validation + owner approval)
    RM_LEGAL_DRAFT: resolveLegalDraft(process.env.NEXT_PUBLIC_LEGAL_DRAFT, process.env.VERCEL_ENV) ? '1' : '0',
  },
  poweredByHeader: false,
  // trailing slashes are removed by middleware.ts (one 308), so the old WordPress URLs (/privacy-policy/) reach their
  // 301 in lib/legacy-redirects.ts directly: one permanent hop instead of 308 → 301
  skipTrailingSlashRedirect: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    // Video thumbnail, served through /_next/image so the CSP img-src stays 'self'
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // old WordPress URLs (before the 2026-12-17 go-live) → new pages, 301 (lib/legacy-redirects.ts); with the archive
  // switch on, the republished posts get their own 301 to /it/news/archivio/<slug> before the generic rules
  async redirects() {
    return legacyRedirects(wpArchive);
  },
};

export default nextConfig;
