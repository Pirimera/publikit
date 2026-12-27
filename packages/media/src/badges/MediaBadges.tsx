import { Image, Video, AlignLeft, PenTool, Music, FileText } from 'lucide-react';
import { cn } from '@publikit/utils';
import { MediaCounts } from '../mediaCounts';
import { DEFAULT_MEDIA_BADGE_LABELS, type MediaBadgeLabels } from '../labels';

export interface MediaBadgesProps {
  /** Media counts to display */
  counts: MediaCounts;
  /** Marks an item that is text only: an icon shows when there are no media. */
  showTextOnlyIcon?: boolean;
  /** Custom className */
  className?: string;
  /** Size variant */
  size?: 'sm' | 'md';
  /** Whether to show count numbers */
  showCounts?: boolean;
  labels?: Partial<MediaBadgeLabels>;
}

/**
 * MediaBadges - Displays badges for different media types with counts
 *
 * Reusable component for showing image, video, graphics, audio, and document counts.
 * With `showTextOnlyIcon`, an item without media shows a text icon instead of nothing.
 *
 * @example
 * ```tsx
 * <MediaBadges counts={mediaCounts} showTextOnlyIcon={isTextOnly} />
 * ```
 */
export function MediaBadges({
  counts,
  showTextOnlyIcon = false,
  className,
  size = 'sm',
  showCounts = true,
  labels: labelsProp,
}: MediaBadgesProps) {
  const labels = labelsProp ? { ...DEFAULT_MEDIA_BADGE_LABELS, ...labelsProp } : DEFAULT_MEDIA_BADGE_LABELS;
  const hasMedia = counts.images > 0 || counts.videos > 0 || counts.graphics > 0 || counts.audio > 0 || counts.documents > 0;

  if (!hasMedia && !showTextOnlyIcon) return null;

  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';
  const badgeWidth = showCounts ? 'min-w-7' : '';
  const countWidth = showCounts ? 'min-w-4 tabular-nums' : '';

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {showTextOnlyIcon && !hasMedia && (
        <span
          role="img"
          aria-label={labels.textOnly}
          title={labels.textOnly}
          className="inline-flex items-center gap-1 text-muted-foreground"
        >
          <AlignLeft className={iconSize} aria-hidden />
        </span>
      )}

      {/* Media badges with counts — hues identify the media kind (not a status); 600/400 pairs keep both themes readable */}
      {counts.images > 0 && (
        <span className={cn('inline-flex items-center gap-1 text-blue-800 dark:text-blue-400 justify-end', textSize, badgeWidth)} role="img" aria-label={showCounts ? labels.badgeCount(labels.images, counts.images) : labels.images} title={labels.images}>
          <Image className={iconSize} aria-hidden />
          {showCounts && <span className={cn('text-end', countWidth)} aria-hidden>{counts.images}</span>}
        </span>
      )}

      {counts.videos > 0 && (
        <span className={cn('inline-flex items-center gap-1 text-rose-800 dark:text-rose-400 justify-end', textSize, badgeWidth)} role="img" aria-label={showCounts ? labels.badgeCount(labels.videos, counts.videos) : labels.videos} title={labels.videos}>
          <Video className={iconSize} aria-hidden />
          {showCounts && <span className={cn('text-end', countWidth)} aria-hidden>{counts.videos}</span>}
        </span>
      )}

      {counts.graphics > 0 && (
        <span className={cn('inline-flex items-center gap-1 text-purple-800 dark:text-purple-400 justify-end', textSize, badgeWidth)} role="img" aria-label={showCounts ? labels.badgeCount(labels.graphics, counts.graphics) : labels.graphics} title={labels.graphics}>
          <PenTool className={iconSize} aria-hidden />
          {showCounts && <span className={cn('text-end', countWidth)} aria-hidden>{counts.graphics}</span>}
        </span>
      )}

      {counts.audio > 0 && (
        <span className={cn('inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 justify-end', textSize, badgeWidth)} role="img" aria-label={showCounts ? labels.badgeCount(labels.audio, counts.audio) : labels.audio} title={labels.audio}>
          <Music className={iconSize} aria-hidden />
          {showCounts && <span className={cn('text-end', countWidth)} aria-hidden>{counts.audio}</span>}
        </span>
      )}

      {counts.documents > 0 && (
        <span className={cn('inline-flex items-center gap-1 text-amber-800 dark:text-amber-400 justify-end', textSize, badgeWidth)} role="img" aria-label={showCounts ? labels.badgeCount(labels.documents, counts.documents) : labels.documents} title={labels.documents}>
          <FileText className={iconSize} aria-hidden />
          {showCounts && <span className={cn('text-end', countWidth)} aria-hidden>{counts.documents}</span>}
        </span>
      )}
    </div>
  );
}
