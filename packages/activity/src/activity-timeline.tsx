import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { Clock, History, Loader2, MessageSquare, MessagesSquare, RotateCw } from 'lucide-react';
import { Timeline } from '@ui-sdk/react/timeline';
import { Button, MessageScroller, ScrollArea, Skeleton, ToggleGroup, ToggleGroupItem } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useActivityLabels, type ActivityLabels } from './labels-context';
import type { ActivityTimelineFilter, ActivityTimelineLayout, ActivityTimelineOrder } from './types';

const LayoutContext = createContext<ActivityTimelineLayout>('sidebar');
const OrderContext = createContext<ActivityTimelineOrder>('oldest-first');

interface PartProps {
  className?: string;
  children?: ReactNode;
}

export interface ActivityTimelineProps extends PartProps {
  /** `sidebar` fills a side rail (scrolling body, footer pinned); `inline` stacks in a detail pane. */
  layout?: ActivityTimelineLayout;
  /**
   * How you ordered the entries. `oldest-first` (default) reads like a conversation: in the
   * `sidebar` layout the body opens at the newest entry, next to the composer, and follows new
   * ones. Use `newest-first` when the composer sits above the list.
   */
  order?: ActivityTimelineOrder;
}

/** Root of an activity panel: header, body and footer parts go inside, in reading order. */
export function ActivityTimeline({
  layout = 'sidebar',
  order = 'oldest-first',
  className,
  children,
}: ActivityTimelineProps) {
  return (
    <LayoutContext.Provider value={layout}>
      <OrderContext.Provider value={order}>
        <div
          data-layout={layout}
          data-order={order}
          className={cn(layout === 'sidebar' ? 'flex h-full min-h-0 flex-col' : 'space-y-3', className)}
        >
          {children}
        </div>
      </OrderContext.Provider>
    </LayoutContext.Provider>
  );
}

/** Title and filters share one row when there is room and wrap under each other when not. */
export function ActivityTimelineHeader({ className, children }: PartProps) {
  const layout = useContext(LayoutContext);
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-2',
        layout === 'sidebar' && 'shrink-0 border-b border-border px-4 py-2.5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface ActivityTimelineTitleProps extends PartProps {
  /** Shown in a badge after the title (usually the filtered length). */
  count?: number;
}

/** Defaults to the `title` label. */
export function ActivityTimelineTitle({ count, className, children }: ActivityTimelineTitleProps) {
  const labels = useActivityLabels();
  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      <MessagesSquare aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate text-sm font-semibold text-foreground">{children ?? labels.title}</span>
      {count !== undefined ? (
        <span className="rounded-full bg-muted px-1.5 text-xs leading-5 font-medium tabular-nums text-muted-foreground">
          {count}
        </span>
      ) : null}
    </div>
  );
}

const FILTERS: Array<{
  id: ActivityTimelineFilter;
  icon?: typeof MessageSquare;
  label: keyof Pick<ActivityLabels, 'filterAll' | 'filterComments' | 'filterActivity'>;
}> = [
  { id: 'all', label: 'filterAll' },
  { id: 'comments', label: 'filterComments', icon: MessageSquare },
  { id: 'activity', label: 'filterActivity', icon: Clock },
];

function isFilter(value: string): value is ActivityTimelineFilter {
  return FILTERS.some((filter) => filter.id === value);
}

export interface ActivityTimelineFiltersProps {
  value: ActivityTimelineFilter;
  onValueChange: (value: ActivityTimelineFilter) => void;
  /** Items each filter would show, written after its label. */
  counts?: Partial<Record<ActivityTimelineFilter, number>>;
  className?: string;
}

/** All / Comments / Activity as a segmented single-choice control; one is always selected. */
export function ActivityTimelineFilters({ value, onValueChange, counts, className }: ActivityTimelineFiltersProps) {
  const labels = useActivityLabels();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={0}
      value={value}
      onValueChange={(next) => {
        if (isFilter(next)) onValueChange(next);
      }}
      aria-label={labels.filterLabel}
      className={cn('max-w-full', className)}
    >
      {FILTERS.map((filter) => {
        const Icon = filter.icon;
        const count = counts?.[filter.id];
        return (
          <ToggleGroupItem
            key={filter.id}
            value={filter.id}
            className="h-auto min-h-7 min-w-0 flex-wrap gap-x-1.5 gap-y-0 px-2 py-1 text-xs whitespace-normal text-muted-foreground data-[pressed]:text-foreground"
          >
            {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
            {labels[filter.label]}
            {count !== undefined ? (
              <>
                {' '}
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </>
            ) : null}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

/**
 * Scrolls in the `sidebar` layout; a plain block in `inline`. Oldest-first sidebars open at the
 * newest entry and follow new ones until the reader scrolls up (with a jump-back button).
 */
export function ActivityTimelineBody({ className, children }: PartProps) {
  const layout = useContext(LayoutContext);
  const order = useContext(OrderContext);
  if (layout === 'inline') return <div className={className}>{children}</div>;
  const content = <div className={cn('p-3', className)}>{children}</div>;
  return order === 'oldest-first' ? (
    <MessageScroller className="flex-1">{content}</MessageScroller>
  ) : (
    <ScrollArea className="min-h-0 flex-1">{content}</ScrollArea>
  );
}

export interface ActivityTimelineLoadMoreProps {
  onLoad: () => void;
  loading?: boolean;
  /** Defaults to the `loadOlder` label. */
  children?: ReactNode;
  className?: string;
}

/** Fetches the page before the oldest entry; put it on the list's oldest end. */
export function ActivityTimelineLoadMore({ onLoad, loading = false, children, className }: ActivityTimelineLoadMoreProps) {
  const labels = useActivityLabels();
  return (
    <div className={cn('flex justify-center py-2', className)}>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={onLoad}
        focusableWhenDisabled
        disabled={loading}
        aria-busy={loading || undefined}
        className="text-muted-foreground"
      >
        {loading ? <Loader2 aria-hidden className="animate-spin" /> : <History aria-hidden />}
        {children ?? labels.loadOlder}
      </Button>
    </div>
  );
}

/**
 * The events, as a UI SDK Timeline: one tab stop, arrow keys between events. Direct children
 * must be `ActivityTimelineEntry`.
 */
export function ActivityTimelineList({ className, children }: PartProps) {
  const labels = useActivityLabels();
  const ref = useRef<HTMLDivElement>(null);
  // Entries only animate in under `data-ready`, so the first page appears without motion.
  useEffect(() => {
    ref.current?.setAttribute('data-ready', '');
  }, []);
  return (
    // The gap is a variable because each entry's rail reaches across it to the next entry.
    <Timeline
      ref={ref}
      aria-label={labels.title}
      className={cn('group/activity-list space-y-(--activity-gap) [--activity-gap:--spacing(4)]', className)}
    >
      {children}
    </Timeline>
  );
}

const EMPTY_LABEL: Record<
  ActivityTimelineFilter,
  keyof Pick<ActivityLabels, 'emptyAll' | 'emptyComments' | 'emptyActivity'>
> = {
  all: 'emptyAll',
  comments: 'emptyComments',
  activity: 'emptyActivity',
};

export interface ActivityTimelineEmptyProps extends PartProps {
  /** Picks the empty label for the active filter when there are no children. Default `all`. */
  filter?: ActivityTimelineFilter;
}

export function ActivityTimelineEmpty({ filter = 'all', className, children }: ActivityTimelineEmptyProps) {
  const labels = useActivityLabels();
  return (
    <div className={cn('flex flex-col items-center gap-2 py-8 text-center', className)}>
      <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <MessagesSquare className="size-4" />
      </span>
      <p className="text-sm text-muted-foreground">{children ?? labels[EMPTY_LABEL[filter]]}</p>
    </div>
  );
}

/** Placeholder rows while the first page loads; announces the `loading` label. */
export function ActivityTimelineLoading({ className }: { className?: string }) {
  const labels = useActivityLabels();
  return (
    <div role="status" className={cn('space-y-4', className)}>
      <span className="sr-only">{labels.loading}</span>
      {[0, 1, 2].map((row) => (
        <div key={row} aria-hidden className="flex gap-2">
          <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5 pt-1">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export interface ActivityTimelineErrorProps extends PartProps {
  onRetry?: () => void;
}

/** Defaults to the `loadError` label; `onRetry` adds a retry button. */
export function ActivityTimelineError({ onRetry, className, children }: ActivityTimelineErrorProps) {
  const labels = useActivityLabels();
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-foreground',
        className,
      )}
    >
      <span className="min-w-0 flex-1">{children ?? labels.loadError}</span>
      {onRetry ? (
        <Button type="button" variant="ghost" size="compact" onClick={onRetry}>
          <RotateCw aria-hidden />
          {labels.retry}
        </Button>
      ) : null}
    </div>
  );
}

/** In the body when a link pointed at a comment the thread does not have. */
export function ActivityTimelineLinkMissing({ className, children }: PartProps) {
  const labels = useActivityLabels();
  return (
    <p
      role="status"
      className={cn('rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground', className)}
    >
      {children ?? labels.linkMissing}
    </p>
  );
}

/** Pinned under the scrolling body in the `sidebar` layout (the composer goes here). */
export function ActivityTimelineFooter({ className, children }: PartProps) {
  const layout = useContext(LayoutContext);
  return (
    <div className={cn(layout === 'sidebar' && 'shrink-0 border-t border-border bg-background', className)}>
      {children}
    </div>
  );
}
