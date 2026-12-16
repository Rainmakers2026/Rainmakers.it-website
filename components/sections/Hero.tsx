import Image from 'next/image';
import type { Dictionary } from '@/content/types';
import { SECTION_IDS } from '@/content/types';
import { visuals } from '@/content/shared';
import { Cta } from '../ui';
import { HERO_ART, HERO_MAP_ART, RainArt } from '../visuals/RainArt';
import { Drizzle } from '../visuals/Drizzle';

/**
 * 01 — Hero: what Rainmakers does and the next step (PRD §5.3–5.4). CTAs stay on-site.
 * Visual: the rainforest landscape (content/shared.ts → visuals.heroBackground, Figma review 2026-10-15) on the
 * right of the copy on desktop, above it on phones so the title never sits on the image; without it, the
 * illustration of a cloud raining opportunities on entrepreneurs with umbrellas turned inside out.
 */
/** Wraps each highlighted word of the title in its own shade of blue (hero__hl--1 … --5, by position in the list). */
function highlight(text: string, words: string[]) {
  if (!words.length) return text;
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`\\b(${esc.join('|')})\\b`, 'u')).map((part, i) => {
    const n = words.indexOf(part);
    return n >= 0 ? (
      <span key={i} className={`hero__hl hero__hl--${n + 1}`}>
        {part}
      </span>
    ) : (
      part
    );
  });
}

export function Hero({ dict }: { dict: Dictionary }) {
  const h = dict.hero;
  // 2026-12-01: Italy at night seen from space, lit by rainmakers (team banner); 2026-12-04: real coastlines on the curved
  // globe, which rolls a little while the page scrolls (CSS). The photo / orbit options stay available
  const map = visuals.heroMap;
  const copy = (
    <div className="container hero__inner">
      {/* The purpose is the title (2026-10-27): the header "Perché" lands on the claim above it */}
      <p id={SECTION_IDS.purpose} className="hero__eyebrow intro-anim" style={{ animationDelay: '40ms' }}>
        {h.eyebrow}
      </p>
      {/* "\n" in the copy = a line break (rhymes Nazione / generazione / innovazione, copy review 2026-11-22).
          2026-12-16: "half funnel" — each line smaller (size and width) than the one above, down to the first
          sentence of the lead on one line; sized by ClientEffects ([data-fit="ladder"]); without JavaScript every
          line has the CSS size */}
      <h1 id="hero-title" className="hero__title intro-anim" style={{ animationDelay: '80ms' }} data-fit={map ? 'ladder' : undefined}>
        <span className="hero__line">
          <span className="hero__title-plain">{highlight(h.title, h.titleHighlights)}</span>{' '}
          <span className="hero__accent">{h.titleAccent}</span>
        </span>
        {h.titleTail.split('\n').map((line, i) => (
          <span key={i}>
            <br />
            <span className="hero__line">
              <span className="hero__title-plain">{highlight(line, h.titleHighlights)}</span>
            </span>
          </span>
        ))}
      </h1>
      {/* "\n" in the lead = a line break (2026-12-08: "…in Italia. / Tutti insieme. / In Italia. / Ora.") */}
      <p className="hero__lead intro-anim" style={{ animationDelay: '180ms' }}>
        {h.lead.split('\n').map((line, i) => (
          <span key={i} className={i === 0 ? 'hero__lead-line' : undefined}>
            {i > 0 ? <br /> : null}
            {line}
          </span>
        ))}
      </p>
      <div className="hero__ctas intro-anim" style={{ animationDelay: '280ms' }}>
        <Cta href={`#${SECTION_IDS.connect}`} track="hero_cta_click" location="hero_primary">
          {h.primaryCta}
        </Cta>
      </div>
    </div>
  );
  return (
    <section id="top" className={`hero${map ? ' hero--map' : visuals.heroBackground ? ' hero--photo' : ''}`} aria-labelledby="hero-title">
      {map ? null : visuals.heroBackground ? (
        <div className="hero__photo" aria-hidden>
          {/* served as is: re-encoding would soften the photo further */}
          <Image src={visuals.heroBackground} alt="" fill priority unoptimized sizes="(max-width: 900px) 100vw, 60vw" className="hero__photo-img" />
        </div>
      ) : (
        <RainArt {...HERO_ART} alt={h.visualLabel} className="hero__art" priority />
      )}
      <div className="hero__glow" aria-hidden />
      {/* light drizzle over the hero, a little denser than the page-wide one (components/visuals/Drizzle.tsx) */}
      <Drizzle variant="hero" />
      {copy}
      {map ? (
        // the planet at night across the bottom of the hero (behind the copy on desktop, below it on phones)
        <div className="hero__planet intro-anim" style={{ animationDelay: '200ms' }}>
          <RainArt {...HERO_MAP_ART} alt={h.visualLabel} className="hero__planet-art" priority />
        </div>
      ) : null}
      <a href={`#${SECTION_IDS.why}`} className="hero__scroll" aria-label={h.scrollLabel}>
        <span aria-hidden />
      </a>
    </section>
  );
}
