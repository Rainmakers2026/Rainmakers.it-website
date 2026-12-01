import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight } from './icons';

type Variant = 'primary' | 'secondary' | 'ghost';

interface CtaProps {
  href: string;
  children: ReactNode;
  variant?: Variant;
  /** Analytics event name (see lib/analytics.ts). */
  track?: string;
  /** Where on the page the CTA lives — sent as event property. */
  location?: string;
  external?: boolean;
  externalLabel?: string;
  className?: string;
}

/** Server-rendered CTA. Clicks are tracked globally by <ClientEffects /> via data-attributes. */
export function Cta({ href, children, variant = 'primary', track, location, external, externalLabel, className = '' }: CtaProps) {
  const inPage = href.startsWith('#');
  return (
    <a
      href={href}
      className={`btn btn--${variant} ${className}`}
      data-track={track}
      data-location={location}
      {...(external ? { target: '_blank', rel: 'noopener' } : {})}
    >
      <span>{children}</span>
      {external ? <ArrowUpRight aria-hidden /> : inPage ? <ArrowDown aria-hidden /> : <ArrowRight aria-hidden />}
      {external && externalLabel ? <span className="sr-only"> {externalLabel}</span> : null}
    </a>
  );
}

interface HeaderProps {
  eyebrow?: string;
  title: string;
  id: string;
  intro?: string;
  align?: 'left' | 'center';
  /** No entrance animation: the title is shown as is, neither the block nor its words move. */
  still?: boolean;
  /** One line, sized to the width of the intro paragraph below it (ClientEffects → [data-fit]). */
  fit?: boolean;
}

export function SectionHeader({ eyebrow, title, id, intro, align = 'left', still = false, fit = false }: HeaderProps) {
  return (
    <header className={`section-header section-header--${align}${still ? '' : ' reveal'}`}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      {/* Words are wrapped so they can rise one by one (CSS); the heading text itself is unchanged */}
      <h2 id={id} className={fit ? 'h2 h2--fit' : 'h2'} data-fit={fit && intro ? 'next' : undefined}>
        {still
          ? // "\n" in the copy = a line break (e.g. "Cosa trovi": a capo dopo il primo punto, 2026-12-01)
            title.split('\n').map((line, i) => (
              <span key={i}>
                {i > 0 ? <br /> : null}
                {line}
              </span>
            ))
          : title.split(' ').map((word, i) => (
              <span key={i}>
                <span className="w" style={{ '--w': i } as CSSProperties}>
                  {word}
                </span>{' '}
              </span>
            ))}
      </h2>
      {intro ? <p className="lead">{intro}</p> : null}
    </header>
  );
}

/** Typed helper for CSS custom properties in inline styles. */
export function cssVars(vars: Record<`--${string}`, string | number>): CSSProperties {
  return vars as CSSProperties;
}
