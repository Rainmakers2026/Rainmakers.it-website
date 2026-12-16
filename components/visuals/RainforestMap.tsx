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
}

/**
 * Italian Rainforest map embedded with the official code (iframe, lazy, clipboard-write only, no other permission):
 * 640 px high on desktop, 760 px on phones so the map stays usable under its toolbar (audit 2026-12-10). Rendered
 * only inside the Italian Rainforest popup, so nothing is loaded from Italian Rainforest until a visitor opens it.
 */
export function RainforestMap({ embed }: { embed: RainforestEmbed }) {
  return (
    <section className="rf-map" aria-labelledby="rf-map-title">
      <h4 id="rf-map-title" className="rf-map__title">
        {embed.heading}
      </h4>
      <div className="rf-map__frame">
        <iframe
          src={embed.src}
          title={embed.title}
          width="100%"
          height="640"
          loading="lazy"
          allow="clipboard-write"
          referrerPolicy="strict-origin-when-cross-origin"
          className="rf-map__iframe"
        />
      </div>
      <a className="rf-map__open" href={embed.openHref} target="_blank" rel="noopener">
        <span>{embed.openLabel}</span>
        <ArrowUpRight aria-hidden />
        <span className="sr-only"> {embed.externalLabel}</span>
      </a>
    </section>
  );
}
