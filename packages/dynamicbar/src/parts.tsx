import { Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { useLocalTimeReady, validInstant } from './display';
import { useElapsedSeconds } from '@publikit/hooks';
import { cn, formatDuration } from '@publikit/utils';
import type { LiveActivityAction, LiveActivityIcon, LiveActivityTone } from '@publikit/live-activity';

const toneDotClassName: Record<LiveActivityTone, string> = {
  primary: 'bg-primary shadow-[0_0_8px_hsl(var(--primary))]',
  success: 'bg-success shadow-[0_0_8px_hsl(var(--success))]',
  live: 'bg-destructive shadow-[0_0_8px_hsl(var(--destructive))]',
  warning: 'bg-warning shadow-[0_0_8px_hsl(var(--warning))]',
};

const toneIconClassName: Record<LiveActivityTone, string> = {
  primary: 'text-primary',
  success: 'text-success',
  live: 'text-destructive',
  warning: 'text-warning',
};

export function ToneIcon({ icon: Icon, tone }: { icon: LiveActivityIcon; tone: LiveActivityTone }) {
  return <Icon aria-hidden className={cn('h-3.5 w-3.5 shrink-0', toneIconClassName[tone])} />;
}

/** Pulsing status dot — the bar's "something is live" heartbeat. */
export function ToneDot({ tone }: { tone: LiveActivityTone }) {
  return (
    <span aria-hidden className="relative flex h-1.5 w-1.5 shrink-0">
      <span
        className={cn(
          'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:animate-none',
          toneDotClassName[tone],
        )}
      />
      <span className={cn('relative h-1.5 w-1.5 rounded-full', toneDotClassName[tone])} />
    </span>
  );
}

export function ElapsedTime({
  since,
  locale,
  className,
}: {
  since: string | number;
  /** BCP 47 locale for the digits; defaults to the runtime locale. */
  locale?: string;
  className?: string;
}) {
  const ready = useLocalTimeReady();
  const valid = validInstant(since);
  const seconds = useElapsedSeconds(valid ? since : null);
  if (!valid) return null;
  return (
    <time dateTime={ready ? `PT${seconds}S` : undefined} className={cn('font-mono text-[11px] tabular-nums text-foreground/70', className)}>
      {ready ? formatDuration(seconds, locale) : '--:--'}
    </time>
  );
}

/** Decorative by default (the activity title next to it names the person); pass `alt` when it stands alone. */
export function ActivityAvatar({ src, alt = '' }: { src: string; alt?: string }) {
  return <img src={src} alt={alt} className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-foreground/20" />;
}

export function ActivityActionButton({ action }: { action: LiveActivityAction }) {
  const Icon = action.icon;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={action.onSelect}
            aria-label={action.label}
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors [-webkit-app-region:no-drag] [app-region:no-drag] focus-visible:outline-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-ring',
              action.destructive
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/85'
                : 'bg-foreground/10 text-foreground hover:bg-foreground/20',
            )}
          >
            <Icon aria-hidden className="h-3 w-3" />
          </button>
        }
      />
      <TooltipContent side="bottom" className="text-xs">
        {action.label}
      </TooltipContent>
    </Tooltip>
  );
}
