import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';
const buildCommit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.RM_BUILD_COMMIT || '';

// Italian Rainforest map embed (content/shared.ts → rainforest.embedUrl): only its Preview, its official domain and the
// origin set in NEXT_PUBLIC_RAINFOREST_URL may be framed.
const rainforestFrames = new Set(['https://italianrainforest-preview.vercel.app', 'https://www.italianrainforest.org']);
try {
  const u = new URL(process.env.NEXT_PUBLIC_RAINFOREST_URL ?? '');
  if (u.protocol === 'https:') rainforestFrames.add(u.origin);
} catch {
  // not set: the defaults above
}

// Inline scripts are limited to JSON-LD, the reveal bootstrap and Next's own runtime.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://vitals.vercel-insights.com",
  // YouTube player is loaded only after a click, in privacy-enhanced mode (components/YouTubeFacade.tsx)
  // Italian Rainforest map: loaded only when its popup is opened (components/visuals/RainforestMap.tsx)
  `frame-src https://www.youtube-nocookie.com ${[...rainforestFrames].join(' ')}`,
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
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    // Video thumbnail, served through /_next/image so the CSP img-src stays 'self'
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
