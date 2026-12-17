import { isPendingLegal, isPlaceholder } from '@/content/governance';

/**
 * Renders copy, flagging placeholders (PRD §53) visibly so they can't slip into production unnoticed.
 * Exception: the interim legal text (PENDING_LEGAL, docs/legal/DOSSIER_LEGALE_2026-12-17.md) is reader-facing and
 * names the contact channel, so it renders as plain text (no badge); `data-pending="legal"` keeps it findable.
 */
export function PhText({ value, badge, as: Tag = 'span', className = '' }: { value: string; badge?: string; as?: 'span' | 'p' | 'strong' | 'h3' | 'h4'; className?: string }) {
  if (isPendingLegal(value)) {
    return (
      <Tag className={className} data-pending="legal">
        {value}
      </Tag>
    );
  }
  if (!isPlaceholder(value)) return <Tag className={className}>{value}</Tag>;
  return (
    <Tag className={`${className} ph`} data-placeholder="content" title={badge}>
      {value}
    </Tag>
  );
}
