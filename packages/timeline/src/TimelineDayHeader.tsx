import { cn } from '@publikit/utils';
import { shouldShowDayLabel, type TimelineScale } from './layout';
import type { TimelineClassNames, TimelineFormatters } from './types';

export interface TimelineMonthSegment {
  key: string;
  first: Date;
  startIndex: number;
  length: number;
}

export interface TimelineDayHeaderProps {
  dayTicks: Date[];
  monthSegments: TimelineMonthSegment[];
  formatters: TimelineFormatters;
  todayTime: number;
  headerHeight: number;
  monthRowHeight: number;
  dayRowHeight: number;
  dayWidth: number;
  scale: TimelineScale;
  /** UTC weekday indices treated as non-working (shade in the day row). */
  nonWorkingDays: readonly number[];
  classNames?: TimelineClassNames;
}

export function TimelineDayHeader({
  dayTicks,
  monthSegments,
  formatters,
  todayTime,
  headerHeight,
  monthRowHeight,
  dayRowHeight,
  dayWidth,
  scale,
  nonWorkingDays,
  classNames,
}: TimelineDayHeaderProps) {
  const nonWorking = new Set(nonWorkingDays);
  const chartWidth = dayTicks.length * dayWidth;

  return (
    <div
      className={cn(
        'sticky top-0 z-10 bg-background border-b border-border',
        classNames?.dayHeader,
      )}
      style={{ height: headerHeight, width: chartWidth }}
    >
      <div
        className="grid border-b border-border/50"
        style={{
          height: monthRowHeight,
          gridTemplateColumns: `repeat(${dayTicks.length}, ${dayWidth}px)`,
          width: chartWidth,
        }}
      >
        {monthSegments.map((segment) => (
          <div
            key={segment.key}
            className={cn(
              'min-w-0 truncate border-e border-border/40 px-1.5 text-xs font-medium leading-5 tracking-wide text-muted-foreground',
              classNames?.monthCell,
            )}
            style={{ gridColumn: `${segment.startIndex + 1} / span ${segment.length}` }}
          >
            {formatters.formatMonth(segment.first)}
          </div>
        ))}
      </div>
      <div
        className="grid"
        style={{
          height: dayRowHeight,
          gridTemplateColumns: `repeat(${dayTicks.length}, ${dayWidth}px)`,
          width: chartWidth,
        }}
      >
        {dayTicks.map((day) => {
          const isToday = day.getTime() === todayTime;
          const isWeekStart = day.getUTCDay() === 1;
          const isNonWorking = nonWorking.has(day.getUTCDay());
          const showLabel = shouldShowDayLabel(scale, day, todayTime);
          return (
            <div
              key={day.toISOString()}
              aria-current={isToday ? 'date' : undefined}
              className={cn(
                'min-w-0 overflow-hidden text-xs tabular-nums text-center text-muted-foreground border-e border-border/40 flex items-center justify-center',
                isNonWorking && 'bg-muted/35',
                isWeekStart && 'font-semibold text-foreground',
                isToday && 'bg-primary/15 text-primary font-semibold',
                classNames?.dayCell,
              )}
            >
              {showLabel ? formatters.formatDay(day) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
