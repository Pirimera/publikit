import type { ReactNode } from 'react';
import { ArrowRight, ArrowRightLeft, Dot, Layers, Pencil, Plus, Send, X } from 'lucide-react';
import { Button } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { ActivityEntryTime, ActivityEntryTitle } from './activity-timeline-entry';
import { useActivityLabels } from './labels-context';

/**
 * What kind of change an event records: `create` (something added), `change` (a field edited),
 * `status` (a workflow move), `publish` (a milestone), `danger` (removed, rejected, failed),
 * `neutral` (anything else).
 */
export type ActivityEventTone = 'create' | 'change' | 'status' | 'publish' | 'danger' | 'neutral';

const TONE_MARKER: Record<ActivityEventTone, string> = {
  create: 'bg-success/15 text-success',
  change: 'bg-muted text-muted-foreground',
  status: 'bg-primary/10 text-primary',
  publish: 'bg-primary text-primary-foreground',
  danger: 'bg-destructive/10 text-destructive',
  neutral: 'bg-muted text-muted-foreground',
};

const TONE_ICON: Record<ActivityEventTone, ReactNode> = {
  create: <Plus />,
  change: <Pencil />,
  status: <ArrowRightLeft />,
  publish: <Send />,
  danger: <X />,
  neutral: <Dot />,
};

/** Round icon in the avatar column of an event-like row (package-internal). */
export function EventMarker({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div aria-hidden className="flex w-7 shrink-0 justify-center">
      <span
        className={cn(
          'flex size-5 items-center justify-center rounded-full ring-4 ring-background [&_svg]:size-3 [&_svg]:shrink-0',
          className,
        )}
      >
        {children}
      </span>
    </div>
  );
}

function ChangeValue({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-block max-w-40 truncate rounded bg-muted px-1.5 align-bottom text-foreground', className)}>
      {children}
    </span>
  );
}

export interface ActivityEventItemProps {
  /** Primary action phrase, e.g. "Created" or "Status changed". */
  action: string;
  /** Optional actor name shown after the `by` label. */
  actorName?: string;
  /** When it happened, e.g. a `LiveTimestamp` or a formatted date. */
  time: ReactNode;
  /** Machine-readable timestamp (ISO 8601) behind `time`. */
  dateTime?: string;
  /** Default `neutral`. Sets the marker's colour and default icon. */
  tone?: ActivityEventTone;
  /** Replaces the tone's icon (a 12px lucide icon reads best). */
  icon?: ReactNode;
  /** Old value of a changed field, shown struck through before `to`. */
  from?: ReactNode;
  /** New value of a changed field. */
  to?: ReactNode;
  className?: string;
}

/**
 * A system event as one quiet line: a small tone marker on the timeline rail, then the action,
 * who did it and when. A field change adds its old and new value under the line.
 */
export function ActivityEventItem({
  action,
  actorName,
  time,
  dateTime,
  tone = 'neutral',
  icon,
  from,
  to,
  className,
}: ActivityEventItemProps) {
  const labels = useActivityLabels();
  const hasChange = from != null || to != null;
  return (
    <div data-tone={tone} className={cn('flex items-start gap-2', className)}>
      <EventMarker className={TONE_MARKER[tone]}>{icon ?? TONE_ICON[tone]}</EventMarker>
      <div className="min-w-0 flex-1 pt-0.5 text-xs leading-4 text-muted-foreground">
        <div>
          <ActivityEntryTitle className="inline">
            <span className="font-medium text-foreground">{action}</span>
            {actorName ? (
              <>
                {' '}
                {labels.by} <span className="font-medium text-foreground">{actorName}</span>
              </>
            ) : null}
          </ActivityEntryTitle>{' '}
          <ActivityEntryTime dateTime={dateTime} className="whitespace-nowrap">
            {time}
          </ActivityEntryTime>
        </div>
        {hasChange ? (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {from != null ? (
              <>
                <span className="sr-only">{labels.changedFrom}</span>
                <ChangeValue className="text-muted-foreground line-through">{from}</ChangeValue>
              </>
            ) : null}
            {from != null && to != null ? (
              <ArrowRight aria-hidden className="size-3 shrink-0 rtl:rotate-180" />
            ) : null}
            {to != null ? (
              <>
                <span className="sr-only">{labels.changedTo}</span>
                <ChangeValue>{to}</ChangeValue>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export interface ActivityEventRunProps {
  /** Events folded into this row. */
  count: number;
  /** Opens the run so each event shows on its own row. */
  onExpand: () => void;
  /** Who acted in the run, written after the count (e.g. "Ada, Grace"). */
  actors?: ReactNode;
  className?: string;
}

/** Consecutive events folded into one row ("4 more events · Show"); names its entry. */
export function ActivityEventRun({ count, onExpand, actors, className }: ActivityEventRunProps) {
  const labels = useActivityLabels();
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <EventMarker className="bg-muted text-muted-foreground">
        <Layers />
      </EventMarker>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-xs leading-4 text-muted-foreground">
        <ActivityEntryTitle className="inline">
          <span className="font-medium text-foreground">{labels.hiddenEvents(count)}</span>
          {actors ? <> · {actors}</> : null}
        </ActivityEntryTitle>
        <Button type="button" variant="link" size="xs" className="h-auto p-0 text-xs" onClick={onExpand}>
          {labels.showEvents}
        </Button>
      </div>
    </div>
  );
}
