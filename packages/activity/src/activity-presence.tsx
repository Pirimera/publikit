import { cn } from '@publikit/utils';
import { ActivityAvatar } from './activity-avatar';
import { useActivityLabels } from './labels-context';
import type { ActivityActor } from './types';

export interface ActivityPresenceProps {
  /** Others looking at the thread now (not the viewer). Nothing renders while empty. */
  actors: readonly ActivityActor[];
  /** Avatars shown before a "+N". Default 3. */
  max?: number;
  className?: string;
}

/** Stacked avatars of the others viewing the thread, for the timeline header; names on hover and for screen readers. */
export function ActivityPresence({ actors, max = 3, className }: ActivityPresenceProps) {
  const labels = useActivityLabels();
  if (actors.length === 0) return null;
  const shown = actors.slice(0, max);
  const rest = actors.length - shown.length;
  return (
    <div
      role="img"
      aria-label={labels.viewing(actors.map((actor) => actor.name))}
      title={actors.map((actor) => actor.name).join(', ')}
      className={cn('flex shrink-0 items-center -space-x-1.5 rtl:space-x-reverse', className)}
    >
      {shown.map((actor, index) => (
        <ActivityAvatar key={`${index}-${actor.name}`} actor={actor} size="sm" className="bg-background" />
      ))}
      {rest > 0 ? (
        <span
          aria-hidden
          dir="ltr"
          className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground ring-2 ring-background"
        >
          {`+${rest}`}
        </span>
      ) : null}
    </div>
  );
}

export interface ActivityTypingIndicatorProps {
  /** Names of the others typing now; empty when nobody is. */
  names: readonly string[];
  className?: string;
}

/**
 * "Ada is typing…" above the composer. Keep it rendered while nobody types: it is a polite
 * status region, and screen readers only announce changes to a region that is already there.
 */
export function ActivityTypingIndicator({ names, className }: ActivityTypingIndicatorProps) {
  const labels = useActivityLabels();
  return (
    <div role="status" className={cn('px-3 text-xs text-muted-foreground', className)}>
      {names.length > 0 ? (
        <span className="flex min-w-0 items-center gap-1.5 py-1">
          <span aria-hidden className="flex shrink-0 gap-0.5">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                style={{ animationDelay: `${delay}ms` }}
                className="size-1 animate-bounce rounded-full bg-current motion-reduce:animate-none"
              />
            ))}
          </span>
          <span className="truncate">{labels.typing(names)}</span>
        </span>
      ) : null}
    </div>
  );
}
