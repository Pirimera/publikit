import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { timelineBarToneClass } from './barStyles';
import { clampProgress } from './groupModel';
import type {
  TimelineBar,
  TimelineBarRenderContext,
  TimelineClassNames,
  TimelineLabels,
} from './types';

export interface TimelineBarViewProps {
  bar: TimelineBar;
  interactive: boolean;
  draggable: boolean;
  labels: TimelineLabels;
  classNames?: TimelineClassNames;
  singleLane: boolean;
  renderBar?: (bar: TimelineBar, context: TimelineBarRenderContext) => ReactNode;
  renderTooltip?: (bar: TimelineBar) => ReactNode;
}

function MilestoneDiamond({ bar }: { bar: TimelineBar }) {
  return (
    <span
      className={cn(
        'size-2.5 shrink-0 rotate-45 rounded-[2px] border shadow-sm',
        timelineBarToneClass(bar.tone, bar.variant ?? 'solid', bar.critical),
      )}
      aria-hidden
    />
  );
}

function DefaultBarBody({
  bar,
  labels,
}: {
  bar: TimelineBar;
  labels: TimelineLabels;
}) {
  const progress = clampProgress(bar.progress);
  const milestone = bar.kind === 'milestone';

  if (milestone) {
    return (
      <>
        <MilestoneDiamond bar={bar} />
        <span className="sr-only">
          {bar.ariaLabel ?? bar.label}
          {labels.milestone ? `, ${labels.milestone}` : null}
        </span>
      </>
    );
  }

  return (
    <>
      {progress != null ? (
        <span
          className="absolute inset-y-0 start-0 bg-foreground/25 pointer-events-none"
          style={{ width: `${progress * 100}%` }}
          aria-hidden
        />
      ) : null}
      <span className="relative min-w-0 truncate" aria-hidden={bar.ariaLabel ? true : undefined}>
        {bar.label}
      </span>
      {bar.ariaLabel ? <span className="sr-only">{bar.ariaLabel}</span> : null}
      {bar.critical && labels.criticalBar ? (
        <span className="sr-only">{`, ${labels.criticalBar}`}</span>
      ) : null}
    </>
  );
}

/** Name for the tooltip trigger. A plain span is not named by its text. */
function barTriggerName(bar: TimelineBar, labels: TimelineLabels): string {
  const parts = [bar.ariaLabel ?? bar.label];
  if (bar.kind === 'milestone' && labels.milestone) parts.push(labels.milestone);
  if (bar.critical && labels.criticalBar) parts.push(labels.criticalBar);
  return parts.join(', ');
}

export function TimelineBarBody(props: TimelineBarViewProps) {
  const context: TimelineBarRenderContext = {
    interactive: props.interactive,
    draggable: props.draggable,
  };
  const body = props.renderBar?.(props.bar, context) ?? (
    <DefaultBarBody bar={props.bar} labels={props.labels} />
  );

  if (!props.renderTooltip) return body;

  return (
    <Tooltip delay={200}>
      <TooltipTrigger
        render={
          <span
            className="relative flex min-h-0 min-w-0 flex-1 items-center gap-1 overflow-hidden"
            tabIndex={-1}
            aria-label={barTriggerName(props.bar, props.labels)}
          />
        }
      >
        {body}
      </TooltipTrigger>
      <TooltipContent
        container={typeof document === 'undefined' ? undefined : document.body}
        className="max-w-xs text-xs"
      >
        {props.renderTooltip(props.bar)}
      </TooltipContent>
    </Tooltip>
  );
}

export function TimelineBarHandles({
  showStart,
  showEnd,
}: {
  showStart: boolean;
  showEnd: boolean;
}) {
  return (
    <>
      {showStart ? (
        <span data-span-edge="start" className="absolute inset-y-0 start-0 z-[2] w-1.5 max-w-[25%] cursor-ew-resize" aria-hidden />
      ) : null}
      {showEnd ? (
        <span data-span-edge="end" className="absolute inset-y-0 end-0 z-[2] w-1.5 max-w-[25%] cursor-ew-resize" aria-hidden />
      ) : null}
    </>
  );
}
