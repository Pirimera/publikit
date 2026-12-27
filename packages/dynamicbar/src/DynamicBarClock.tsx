import { useMemo, useSyncExternalStore } from 'react';
import { CalendarClock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useLocalTimeReady } from './display';
import { useNow } from '@publikit/hooks';
import { LIVE_COUNTDOWN_GRACE_MS, parseLiveInstant, type LiveCountdown } from '@publikit/live-activity';
import {
  getWindowControlsEdge,
  subscribeWindowControlsEdge,
} from './windowControlsEdge';
import { DEFAULT_DYNAMIC_BAR_CLOCK_LABELS, type DynamicBarClockLabels } from './labels';

/** Countdown replaces the clock when the next event starts within this window. */
const COUNTDOWN_WINDOW_MINUTES = 60;
const COUNTDOWN_GRACE_MINUTES = LIVE_COUNTDOWN_GRACE_MS / 60_000;

const chipBaseClassName = cn(
  'pointer-events-auto my-auto flex min-w-0 max-w-full h-[calc(100%-0.75rem)] max-h-6 items-center gap-1.5 rounded-full border px-2.5 backdrop-blur-xl',
  'text-[11px] font-medium tracking-wide shadow-[inset_0_1px_0_color-mix(in_oklab,var(--color-foreground)_6%,transparent)] transition-[opacity,background-color,border-color] duration-300',
  '[-webkit-app-region:no-drag] [app-region:no-drag]',
);

const ignoreGeometry = () => () => undefined;
const defaultEdge = () => 'right' as const;

/** Keep the chip opposite the physical OS controls, including in RTL. */
function useClockSideClass(overlay: boolean): 'left-2' | 'right-2' {
  const controlsEdge = useSyncExternalStore(
    overlay ? subscribeWindowControlsEdge : ignoreGeometry,
    overlay ? getWindowControlsEdge : defaultEdge,
    defaultEdge,
  );
  return controlsEdge === 'left' ? 'right-2' : 'left-2';
}


export interface DynamicBarClockProps {
  locale: string;
  focused: boolean;
  countdown: LiveCountdown | null;
  labels?: Partial<DynamicBarClockLabels>;
  /**
   * `overlay` (default) pins the chip opposite OS window controls in the WCO strip.
   * `inline` drops absolute positioning: an inline-level chip that flows with text.
   */
  layout?: 'overlay' | 'inline';
}

/** Minute-aligned clock; morphs into a countdown when an event is about to start. */
export function DynamicBarClock({
  locale,
  focused,
  countdown,
  labels: labelsProp,
  layout = 'overlay',
}: DynamicBarClockProps) {
  const labels = { ...DEFAULT_DYNAMIC_BAR_CLOCK_LABELS, ...labelsProp };
  const nowMs = useNow(60_000);
  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const sideClass = useClockSideClass(layout === 'overlay');
  const ready = useLocalTimeReady();
  const chipClassName = cn(
    chipBaseClassName,
    layout === 'overlay' ? cn('absolute inset-y-0', sideClass) : 'relative inline-flex h-6',
  );

  const minutesLeft = ready && countdown
    ? Math.ceil((parseLiveInstant(countdown.startsAt) - now.getTime()) / 60_000)
    : null;
  const showCountdown =
    countdown !== null &&
    minutesLeft !== null &&
    minutesLeft > -COUNTDOWN_GRACE_MINUTES &&
    minutesLeft <= COUNTDOWN_WINDOW_MINUTES;

  const date = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(now);

  if (showCountdown) {
    const startsIn =
      minutesLeft <= 0
        ? labels.startingNow
        : new Intl.NumberFormat(locale, { style: 'unit', unit: 'minute', unitDisplay: 'narrow' }).format(minutesLeft);
    const startTime = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
      new Date(countdown.startsAt),
    );
    const Chip = countdown.onOpen ? 'button' : 'span';
    const upcomingLabel = labels.upcoming({ title: countdown.title, time: startTime });
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Chip
              type={countdown.onOpen ? 'button' : undefined}
              onClick={countdown.onOpen}
              className={cn(
                chipClassName,
                'animate-dynamicbar-label border-primary/30 bg-primary/10 text-foreground enabled:hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring motion-reduce:animate-none',
                !focused && 'saturate-50 border-dashed',
              )}
            >
              <CalendarClock aria-hidden className="h-3 w-3 text-primary" />
              <span className="font-mono tabular-nums">{startsIn}</span>
              <span aria-hidden className="h-3 w-px bg-foreground/15" />
              <span className="max-w-[9rem] truncate">{countdown.title}</span>
            </Chip>
          }
        />
        <TooltipContent side="bottom" className="text-xs">
          {upcomingLabel}
        </TooltipContent>
      </Tooltip>
    );
  }

  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(now);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={ready ? now.toISOString() : undefined}
            aria-label={ready ? `${labels.clock} ${time}` : labels.clock}
            className={cn(
              chipClassName,
              'border-border bg-foreground/[0.04] font-mono tabular-nums tracking-wider text-foreground/80',
              !focused && 'saturate-50 border-dashed',
            )}
          >
            <span aria-hidden className="h-1 w-1 rounded-full bg-secondary shadow-[0_0_6px_hsl(var(--secondary))]" />
            {ready ? time : '--:--'}
          </time>
        }
      />
      <TooltipContent side="bottom" className="text-xs">
        {ready && date}
      </TooltipContent>
    </Tooltip>
  );
}
