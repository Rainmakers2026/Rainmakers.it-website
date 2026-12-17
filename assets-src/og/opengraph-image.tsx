import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Rainmakers — Innovation is a state of mind';

/**
 * 2026-12-17 (team request): the cover now carries the claim "Il bene, fatto bene, che paga bene" (three lines, "bene"
 * in the hero blue, 78 px) instead of the hero title, with the first lead sentence only (eyebrow and the three short lead
 * lines hidden so nothing touches the umbrellas). Same capture method as below: the real home hero at 1200×630 in
 * headless Chrome, title text replaced in the DOM before the capture, JPEG quality 82 (mozjpeg).
 * Since 2026-12-17 there is one cover per locale, served as public/og/rainmakers-share-{it,en}-v2.jpg and declared with
 * absolute URLs by lib/seo.ts shareImage (Open Graph + Twitter); EN uses the English motto "Doing good, done well, that
 * pays well." (content/en/what.ts) with "good"/"well" in the hero blue. The file-convention .jpg under app/[locale] are
 * gone (they were shared by both locales); bump -vN when an image changes.
 *
 * 2026-12-05 (team request): the served preview (app/[locale]/opengraph-image.jpg = twitter-image.jpg) is now a capture
 * of the real home hero (globe + Italy, Italian copy) at 1200×630 in headless Chrome, with the nav links, CTAs and
 * scroll hint hidden, converted to JPEG (sharp, quality 82, ~63 KB). To refresh it, repeat that capture. The design
 * below is the previous preview (rainforest photo), kept for reference only.
 *
 * SOURCE of the link preview (Open Graph / Twitter, PRD §50), redrawn on 2026-11-27 (team request): the same scene as
 * the top of the home page — the rainforest photo of the hero (public/brand/og-hero.jpg: hero-rainforest.webp at
 * 1200×630 with the left shade baked in, since the OG renderer reads neither WebP nor gradients reliably) with its
 * rain — and "Innovation is a state of mind" on the left. Link previews are still images: the rain is frozen streaks.
 *
 * The site serves the rendered result as a static JPEG (app/[locale]/opengraph-image.jpg and twitter-image.jpg, ~60 KB:
 * the PNG of this route is ~600 KB, too heavy for WhatsApp previews). To change it: copy this file to
 * app/[locale]/opengraph-image.tsx (removing the two .jpg), `npm run build && npx next start`, save
 * /it/opengraph-image, convert it to JPEG (sharp, quality 82), put the .jpg files back and delete the .tsx again.
 */

// Deterministic rain streaks (same angle as the site drizzle), denser on the right where the photo is lighter
const drops = Array.from({ length: 150 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  const c = Math.sin(i * 39.425) * 24634.6345;
  const x = (a - Math.floor(a)) * 1260 - 30;
  const y = (b - Math.floor(b)) * 660 - 30;
  const len = 18 + (c - Math.floor(c)) * 34;
  const o = 0.14 + ((c - Math.floor(c)) * 0.3) * (x / 1200);
  return { x, y, len, o };
});

export default async function OpengraphImage() {
  const photo = await readFile(join(process.cwd(), 'public', 'brand', 'og-hero.jpg'));
  const src = `data:image/jpeg;base64,${photo.toString('base64')}`;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#0a1828', fontFamily: 'sans-serif' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse only renders plain <img> */}
        <img src={src} width={1200} height={630} alt="" style={{ position: 'absolute', inset: 0, width: 1200, height: 630, objectFit: 'cover' }} />
        <svg width="1200" height="630" style={{ position: 'absolute', inset: 0 }}>
          {drops.map((d, i) => (
            <line key={i} x1={d.x} y1={d.y} x2={d.x - d.len * 0.18} y2={d.y + d.len} stroke={`rgba(214,228,255,${d.o.toFixed(3)})`} strokeWidth="1.6" strokeLinecap="round" />
          ))}
        </svg>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 76px', width: 700, color: '#ffffff' }}>
          <div style={{ fontSize: 24, letterSpacing: 7, textTransform: 'uppercase', color: '#a9b8f2', fontWeight: 700 }}>Rainmakers</div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26, fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -1.5 }}>
            <span>Innovation</span>
            <span>is a state</span>
            <span style={{ display: 'flex' }}>
              <span>of</span>
              <span style={{ color: '#7f95f0', marginLeft: 20 }}>mind</span>
            </span>
          </div>
          <div style={{ width: 96, height: 6, borderRadius: 3, marginTop: 34, background: 'linear-gradient(90deg, #4b61d1, #2596be)' }} />
        </div>
      </div>
    ),
    size,
  );
}
