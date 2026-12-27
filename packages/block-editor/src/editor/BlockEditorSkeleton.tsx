import { Skeleton } from '@publikit/ui';
import { cn } from '@publikit/utils';

const LINE_WIDTHS = ['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-2/3'] as const;

export interface BlockEditorSkeletonProps {
  /** Announced while loading; omit where the surface appears without a wait worth announcing. */
  label?: string;
  lines?: number;
  /** Leading title bar, as in the full editor. */
  withTitle?: boolean;
  className?: string;
}

/** Document-shaped placeholder shown until the TipTap view mounts. */
export function BlockEditorSkeleton({ label, lines = 5, withTitle = false, className }: BlockEditorSkeletonProps) {
  return (
    <div
      className={cn('flex flex-col gap-3', className)}
      {...(label ? { role: 'status', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {withTitle ? <Skeleton className="mb-2 h-8 w-1/2" /> : null}
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={cn('h-4', LINE_WIDTHS[index % LINE_WIDTHS.length])} />
      ))}
    </div>
  );
}
