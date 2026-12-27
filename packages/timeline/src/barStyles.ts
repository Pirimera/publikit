import { cn } from '@publikit/utils';
import type {
  TimelineBar,
  TimelineBarTone,
  TimelineBarVariant,
  TimelineClassNames,
} from './types';

/** Shared dashed preview for pointer draw and keyboard create. */
export const CREATE_PREVIEW_CLASS =
  'top-1.5 bottom-1.5 z-[2] min-w-2 rounded-md border border-dashed border-primary/60 bg-primary/20 pointer-events-none';

const SOLID: Record<TimelineBarTone, string> = {
  default: 'bg-primary text-primary-foreground border-primary/80',
  success: 'bg-success text-success-foreground border-success/80',
  warning: 'bg-warning text-warning-foreground border-warning/80',
  danger: 'bg-destructive text-destructive-foreground border-destructive/80',
  info: 'bg-info text-info-foreground border-border',
  muted: 'bg-muted text-muted-foreground border-border',
};

const SOFT: Record<TimelineBarTone, string> = {
  default: 'bg-primary/20 text-primary border-primary/40',
  success: 'bg-success/20 text-success border-success/40',
  warning: 'bg-warning/20 text-warning border-warning/40',
  danger: 'bg-destructive/20 text-destructive border-destructive/40',
  info: 'bg-info/20 text-info-foreground border-border',
  muted: 'bg-muted/60 text-muted-foreground border-border/60',
};

const OUTLINE: Record<TimelineBarTone, string> = {
  default: 'bg-background/80 text-primary border-primary/50 border-dashed',
  success: 'bg-background/80 text-success border-success/50 border-dashed',
  warning: 'bg-background/80 text-warning border-warning/50 border-dashed',
  danger: 'bg-background/80 text-destructive border-destructive/50 border-dashed',
  info: 'bg-background/80 text-foreground border-border border-dashed',
  muted: 'bg-background/80 text-muted-foreground border-border border-dashed',
};

const BY_VARIANT: Record<TimelineBarVariant, Record<TimelineBarTone, string>> = {
  solid: SOLID,
  soft: SOFT,
  outline: OUTLINE,
};

/** Theme-token classes for a bar's tone + variant (critical adds a thick start edge). */
export function timelineBarToneClass(
  tone: TimelineBarTone = 'default',
  variant: TimelineBarVariant = 'solid',
  critical = false,
): string {
  return cn(
    BY_VARIANT[variant][tone],
    critical && 'border-s-4 border-s-destructive-foreground/70',
    critical && variant === 'solid' && tone === 'default' && 'bg-destructive/90 text-destructive-foreground border-destructive',
  );
}

/** Layout + tone classes for a chart bar (or milestone). */
export function timelineBarClassName({
  bar,
  interactive,
  draggable,
  singleLane,
  classNames,
}: {
  bar: TimelineBar;
  interactive: boolean;
  draggable: boolean;
  singleLane: boolean;
  classNames?: TimelineClassNames;
}): string {
  const milestone = bar.kind === 'milestone';
  return cn(
    'z-[1] box-border flex min-w-2 items-center overflow-hidden text-start text-xs',
    singleLane && 'top-1.5 bottom-1.5',
    milestone
      ? cn('justify-center border-0 bg-transparent px-0 shadow-none', classNames?.milestone)
      : cn(
          'rounded-md border px-[min(0.5rem,calc(var(--span-size)*100%/8))]',
          timelineBarToneClass(bar.tone, bar.variant, bar.critical),
          classNames?.bar,
        ),
    bar.selected && 'ring-2 ring-offset-1 ring-ring',
    interactive && 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    draggable && 'cursor-grab touch-none data-[dragging]:cursor-grabbing data-[dragging]:z-[2] data-[resizing]:z-[2]',
    bar.className,
  );
}
