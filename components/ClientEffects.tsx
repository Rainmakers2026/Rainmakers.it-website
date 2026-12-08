'use client';

import { useEffect } from 'react';
import type { Locale } from '@/content/types';
import { track, type AnalyticsEvent } from '@/lib/analytics';
import { visitUtm } from '@/lib/crm/client-source';

/**
 * Page-level progressive enhancements in one small client island:
 *  - scroll reveal animations (.reveal → .is-visible)
 *  - click tracking via data-track / data-location
 *  - section anchors that land on the section's title
 *  - scroll_depth (25/50/75/90), faq_open, page_view   — PRD §44
 *  - the campaign parameters of the arrival (UTM), kept for this session so the forms can record them
 * Without JavaScript all content is visible and every link works.
 */
export function ClientEffects({ locale }: { locale: Locale }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('js', 'reveal-ready');
    track('page_view', { locale, path: window.location.pathname });
    visitUtm();

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealEls = document.querySelectorAll<HTMLElement>('.reveal');
    let io: IntersectionObserver | null = null;
    if (reduce || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              io?.unobserve(e.target);
            }
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      );
      revealEls.forEach((el) => io?.observe(el));
    }

    // Ambient rain animations ([data-fx]) play only while their scene is on screen (pause off-screen)
    const fxEls = document.querySelectorAll<HTMLElement>('[data-fx]');
    let fxIo: IntersectionObserver | null = null;
    if (!reduce && 'IntersectionObserver' in window) {
      fxIo = new IntersectionObserver(
        (entries) => {
          for (const e of entries) e.target.classList.toggle('is-active', e.isIntersecting);
        },
        { rootMargin: '120px 0px' },
      );
      fxEls.forEach((el) => fxIo?.observe(el));
    }

    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-track]');
      if (!el) return;
      track(el.dataset.track as AnalyticsEvent, {
        location: el.dataset.location,
        community: el.dataset.community,
        locale,
      });
    };
    document.addEventListener('click', onClick);

    // Section anchors land on the text (2026-10-27): the section's first heading sits just below the fixed header,
    // whatever the layout (a title aligned to the bottom of its figures, or centred on a photo). Popup hashes
    // ("Come vuoi iniziare?") are left alone; without JS the CSS scroll-margin applies.
    const anchorTarget = (hash: string) => {
      const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      return el?.matches('main > section[id], .track__block[id], #perche') ? el : null;
    };
    // layout position, ignoring the reveal transforms
    const pageTop = (el: HTMLElement) => {
      let y = 0;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      return y;
    };
    const landOn = (el: HTMLElement, behavior: ScrollBehavior) => {
      const heading = el.id === 'perche' ? null : el.querySelector<HTMLElement>('h1, h2, h3');
      const header = document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0;
      window.scrollTo({ top: heading ? Math.max(0, pageTop(heading) - header - 28) : 0, behavior });
    };
    const onAnchor = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
      if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
      const el = anchorTarget(a.hash);
      if (!el) return;
      e.preventDefault();
      history.pushState(null, '', a.hash);
      // after the mobile menu has closed and released the page scroll
      requestAnimationFrame(() => requestAnimationFrame(() => landOn(el, reduce ? 'auto' : 'smooth')));
    };
    document.addEventListener('click', onAnchor);
    const initial = anchorTarget(location.hash);
    if (initial) requestAnimationFrame(() => landOn(initial, 'auto'));

    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (d.matches?.('details[data-faq]') && d.open) track('faq_open', { index: Number(d.dataset.faq), locale });
    };
    document.addEventListener('toggle', onToggle, true);

    const marks = [25, 50, 75, 90];
    const fired = new Set<number>();
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const max = root.scrollHeight - window.innerHeight;
        const pct = max > 0 ? (window.scrollY / max) * 100 : 100;
        // The progress bar is a CSS scroll-driven animation: no style write here (it re-styled the whole page on every frame)
        for (const m of marks) {
          if (pct >= m && !fired.has(m)) {
            fired.add(m);
            track('scroll_depth', { percent: m, locale });
          }
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Titles on one line, as wide as the paragraph under them ([data-fit="next"], e.g. "Cosa fa Rainmakers").
    // The text width is measured with a Range (the h2 itself is a full-width block); CSS gives the size without JS.
    const fitEls = [...document.querySelectorAll<HTMLElement>('[data-fit]')];
    const fit = () => {
      for (const el of fitEls) {
        const measure = (node: Node) => {
          const r = document.createRange();
          r.selectNodeContents(node);
          return r.getBoundingClientRect().width;
        };
        // "ladder" (hero title, 2026-12-08): three lines, each a little longer than the one above. The last line keeps
        // the CSS size (smaller if it would be wider than 52 % of the window (max 780 px) or the heading); the lines above are sized up
        // to 80 % and 90 % of its width. Below 18 px (phones) the last line wraps instead of shrinking further.
        if (el.dataset.fit === 'ladder') {
          const lines = [...el.querySelectorAll<HTMLElement>('.hero__line')];
          if (lines.length < 2) continue;
          lines.forEach((l) => {
            l.style.fontSize = '';
            l.style.whiteSpace = 'nowrap'; // measured on one line
          });
          const base = parseFloat(getComputedStyle(el).fontSize);
          // on wide screens the title stays in the sky on the left, clear of Italy on the globe
          const cap = window.innerWidth > 900 ? Math.min(window.innerWidth * 0.52, 780) : Infinity;
          const avail = Math.min(el.getBoundingClientRect().width, cap);
          const last = lines[lines.length - 1];
          const wLast = measure(last);
          if (!(wLast > 0 && avail > 0)) continue;
          const sLast = Math.max(18, base * Math.min(1, avail / wLast));
          const goal = Math.min((wLast * sLast) / base, avail);
          last.style.fontSize = `${sLast.toFixed(2)}px`;
          last.style.whiteSpace = (wLast * sLast) / base <= avail + 1 ? 'nowrap' : 'normal';
          const ratios = lines.length === 3 ? [0.8, 0.9] : [0.88];
          lines.slice(0, -1).forEach((l, i) => {
            const w = measure(l);
            if (w > 0) {
              l.style.fontSize = `${Math.min((base * ratios[i] * goal) / w, base * 2.4).toFixed(2)}px`;
              l.style.whiteSpace = 'nowrap';
            }
          });
          continue;
        }
        // "prev": one line as wide as the line above it (hero title, last line — 2026-12-02)
        if (el.dataset.fit === 'prev') {
          const above = el.parentElement?.previousElementSibling;
          if (!above) continue;
          el.style.fontSize = '';
          const textWidth = measure(el);
          const goal = measure(above);
          const max = parseFloat(getComputedStyle(above).fontSize);
          if (textWidth > 0 && goal > 0) el.style.fontSize = `${Math.min((parseFloat(getComputedStyle(el).fontSize) * goal) / textWidth, max).toFixed(2)}px`;
          continue;
        }
        const target = (el.dataset.fit === 'next' ? el.nextElementSibling : el.parentElement) as HTMLElement | null;
        if (!target) continue;
        el.style.fontSize = '';
        const textWidth = measure(el);
        const goal = target.getBoundingClientRect().width;
        if (textWidth > 0 && goal > 0) {
          const size = (parseFloat(getComputedStyle(el).fontSize) * goal) / textWidth;
          el.style.fontSize = `${Math.min(Math.max(size, 28), 140).toFixed(2)}px`;
        }
      }
    };
    const fitRo = fitEls.length && 'ResizeObserver' in window ? new ResizeObserver(() => fit()) : null;
    fitEls.forEach((el) => {
      // an inline parent has no box to observe: for "prev" watch the heading itself
      const box = el.dataset.fit === 'prev' ? el.closest('h1, h2') : el.dataset.fit === 'ladder' ? el : el.parentElement;
      if (box) fitRo?.observe(box);
    });
    fit();
    document.fonts?.ready.then(fit).catch(() => {});

    return () => {
      io?.disconnect();
      fxIo?.disconnect();
      fitRo?.disconnect();
      document.removeEventListener('click', onClick);
      document.removeEventListener('click', onAnchor);
      document.removeEventListener('toggle', onToggle, true);
      window.removeEventListener('scroll', onScroll);
    };
  }, [locale]);

  return null;
}
