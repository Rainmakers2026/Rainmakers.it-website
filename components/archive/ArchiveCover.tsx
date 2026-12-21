import Image from 'next/image';
import { brand } from '@/content/shared';

/**
 * Neutral cover of the WordPress archive articles (editorial decision of 2026-12-21: no WordPress image, rights not
 * verified). Same for every article: site colours (app/globals.css), the Rainmakers umbrella mark already used in the
 * header (public/brand/logo-mark-white.png), "Archivio Rainmakers" and the year of the article. Pure CSS, no third-party
 * asset. Decorative: the title and the date are right next to it.
 */
export function ArchiveCover({ year, size = 'large' }: { year: string; size?: 'large' | 'small' }) {
  const mark = size === 'large' ? 72 : 40;
  return (
    <div className={`archive-cover archive-cover--${size}`} aria-hidden="true">
      <Image src={brand.files.squareWhite} alt="" width={mark} height={mark} className="archive-cover__mark" />
      <span className="archive-cover__label">Archivio Rainmakers</span>
      <span className="archive-cover__year">{year}</span>
    </div>
  );
}
