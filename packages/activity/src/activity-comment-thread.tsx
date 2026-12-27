import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, CircleCheck, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { ActivityCommentAction } from './activity-comment';
import { EventMarker } from './activity-event-item';
import { ActivityEntryNested, ActivityEntryTitle } from './activity-timeline-entry';
import { useActivityLabels } from './labels-context';

interface PartProps {
  className?: string;
  children?: ReactNode;
}

export interface ActivityCommentThreadProps extends PartProps {
  /** Element id, for the `controls` of `ActivityCommentThreadToggle`. */
  id?: string;
}

/** Replies under a comment, indented. Their authors and times do not name this comment's entry. */
export function ActivityCommentThread({ id, className, children }: ActivityCommentThreadProps) {
  return (
    <div id={id} className={cn('mt-1 space-y-3 border-s-2 border-border/50 ps-3', className)}>
      <ActivityEntryNested>{children}</ActivityEntryNested>
    </div>
  );
}

export interface ActivityCommentThreadToggleProps {
  /** Replies in the thread. */
  count: number;
  expanded: boolean;
  onToggle: () => void;
  /** Id of the `ActivityCommentThread` it opens. */
  controls?: string;
  /** The replies are on their way. */
  loading?: boolean;
  className?: string;
}

/** "3 replies" under a comment, or "Hide replies" once the thread is open. */
export function ActivityCommentThreadToggle({
  count,
  expanded,
  onToggle,
  controls,
  loading = false,
  className,
}: ActivityCommentThreadToggleProps) {
  const labels = useActivityLabels();
  const icon = loading ? (
    <Loader2 aria-hidden className="animate-spin" />
  ) : expanded ? (
    <ChevronUp aria-hidden />
  ) : (
    <ChevronDown aria-hidden />
  );
  return (
    <Button
      type="button"
      variant="link"
      size="xs"
      aria-expanded={expanded}
      aria-controls={expanded ? controls : undefined}
      aria-busy={loading || undefined}
      onClick={onToggle}
      className={cn('h-auto self-start p-0 text-xs font-medium', className)}
    >
      {icon}
      {expanded ? labels.hideReplies : labels.replies(count)}
    </Button>
  );
}

/** Inside an open `ActivityCommentThread` whose replies did not load. */
export function ActivityCommentThreadError({ onRetry, className }: { onRetry: () => void; className?: string }) {
  const labels = useActivityLabels();
  return (
    <div role="alert" className={cn('flex flex-wrap items-center gap-x-2 text-xs text-destructive', className)}>
      {labels.repliesError}
      <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onRetry}>
        {labels.retry}
      </Button>
    </div>
  );
}

export interface ActivityCommentResolveProps {
  /** The thread is resolved: the action reopens it. */
  resolved: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

/** `ActivityCommentAction` that resolves a thread, or reopens a resolved one. */
export function ActivityCommentResolve({ resolved, onToggle, disabled }: ActivityCommentResolveProps) {
  const labels = useActivityLabels();
  return (
    <ActivityCommentAction
      icon={resolved ? <RotateCcw aria-hidden /> : <CircleCheck aria-hidden />}
      label={resolved ? labels.reopen : labels.resolve}
      onClick={onToggle}
      disabled={disabled}
    />
  );
}

/** "Resolved" after the time of a resolved comment that is shown. */
export function ActivityCommentResolvedMark({ className }: { className?: string }) {
  const labels = useActivityLabels();
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs text-success', className)}>
      <CircleCheck aria-hidden className="size-3" />
      {labels.resolved}
    </span>
  );
}

export interface ActivityCommentResolvedProps extends PartProps {
  /** Who resolved the thread. */
  resolvedBy: string;
  /** Shows the thread in place, still resolved. */
  onShow: () => void;
  /** Omit when the viewer cannot reopen it. */
  onReopen?: () => void;
}

/**
 * A resolved thread folded to one line in place of its comment: "Resolved by Ada · <excerpt>"
 * with Show and Reopen. Children are the excerpt.
 */
export function ActivityCommentResolved({ resolvedBy, onShow, onReopen, className, children }: ActivityCommentResolvedProps) {
  const labels = useActivityLabels();
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <EventMarker className="bg-success/15 text-success">
        <CircleCheck />
      </EventMarker>
      <div className="flex min-w-0 flex-1 items-center gap-x-2 text-xs leading-4 text-muted-foreground">
        <ActivityEntryTitle className="min-w-0 truncate">
          <span className="font-medium text-foreground">{labels.resolvedBy(resolvedBy)}</span>
          {children ? <> · {children}</> : null}
        </ActivityEntryTitle>
        <Button type="button" variant="link" size="xs" className="h-auto shrink-0 p-0 text-xs" onClick={onShow}>
          {labels.showResolved}
        </Button>
        {onReopen ? (
          <Button type="button" variant="link" size="xs" className="h-auto shrink-0 p-0 text-xs" onClick={onReopen}>
            {labels.reopen}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
