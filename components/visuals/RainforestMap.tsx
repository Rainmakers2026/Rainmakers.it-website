'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight } from '../icons';

export interface RainforestEmbed {
  /** content/shared.ts → rainforest.embedUrl(locale); rendered only if rainforest.embedEnabled (lib/rainforest-config.ts) */
  src: string;
  /** Accessible name of the frame ("Mappa Italian Rainforest") */
  title: string;
  heading: string;
  /** Link to the full map on the Italian Rainforest site (new tab), also the fallback when frames are blocked */
  openLabel: string;
  openHref: string;
  externalLabel: string;
  /** Shown above the link when the frame has not loaded within RAINFOREST_LOAD_TIMEOUT_MS */
  unavailableLabel: string;
}

/**
 * Time allowed to the map before the "not responding" notice (outage, network hang, blocked frame). Measured
 * 2026-12-17 on the Preview: the embed loads in 1.2–2.5 s, so 12 s only catches real failures.
 */
export const RAINFOREST_LOAD_TIMEOUT_MS = 12000;

/**
 * Italian Rainforest map embedded with the official code (iframe, lazy, clipboard-write + fullscreen only, no other
 * permission): 640 px high on desktop, min(620px, 70dvh) on phones (redesigned embed live on www since 2026-12-18; was 760 px for the old toolbar).
 * Rendered only inside the Italian Rainforest popup, so nothing is loaded from Italian Rainforest until a visitor opens it.
 *
 * Outage fallback (2026-12-17), always outside the frame — the map itself is never restyled or rebuilt here: the
 * "open the full map" link is always shown, and if the frame has not fired `load` after the timeout a status line
 * points to it. A cross-origin error page (refused connection, 5xx) still fires `load` and cannot be detected from
 * here without a postMessage from the embed: the visible link covers that case.
 */
export function RainforestMap({ embed }: { embed: RainforestEmbed }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'slow'>('loading');

  useEffect(() => {
    setState('loading');
    const timer = window.setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), RAINFOREST_LOAD_TIMEOUT_MS);
    // The redesigned embed posts {type:'irf-embed-ready'} once running (agreed with Italian Rainforest, 2026-12-17).
    // Optional: the embed live on www may not send it yet, so the iframe `load` event still counts as loaded.
    let origin = '';
    try {
      origin = new URL(embed.src).origin;
    } catch {
      /* relative or invalid src: no message accepted */
    }
    const onMessage = (event: MessageEvent) => {
      if (origin && event.origin === origin && (event.data as { type?: unknown } | null)?.type === 'irf-embed-ready') setState('loaded');
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [embed.src]);

  return (
    <section className="rf-map" aria-labelledby="rf-map-title">
      <h4 id="rf-map-title" className="rf-map__title">
        {embed.heading}
      </h4>
      <div className="rf-map__frame" data-state={state}>
        <iframe
          src={embed.src}
          title={embed.title}
          width="100%"
          height="640"
          loading="lazy"
          allow="clipboard-write; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="rf-map__iframe"
          onLoad={() => setState('loaded')}
        />
      </div>
      <p className="rf-map__status" role="status">
        {state === 'slow' ? embed.unavailableLabel : null}
      </p>
      <a className="rf-map__open" href={embed.openHref} target="_blank" rel="noopener">
        <span>{embed.openLabel}</span>
        <ArrowUpRight aria-hidden />
        <span className="sr-only"> {embed.externalLabel}</span>
      </a>
    </section>
  );
}
