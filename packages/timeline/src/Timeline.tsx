import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { stackSpans, type SpansMessage } from '@ui-sdk/core';
import { Button, DatePicker, ScrollArea, type DateRange } from '@publikit/ui';
import { cn } from '@publikit/utils';
import {
  addUtcDays,
  daysBetween,
  buildDayTicks,
  clampSpanToWindow,
  percentInWindow,
  spanToStartDue,
  startOfUtcDay,
} from './math';
import { CREATE_PREVIEW_CLASS, timelineBarClassName } from './barStyles';
import {
  DEFAULT_NON_WORKING_DAYS,
  dayGridBackground,
  dayStartPercent,
  dayWidthPercent,
  todayDayIndex,
} from './chartChrome';
import { useTimelineNavigation } from './useTimelineNavigation';
import { interactiveBarOrder } from './focus';
import {
  filterCollapsedRows,
  groupChildIds,
  groupSummarySpan,
} from './groupModel';
import {
  DEFAULT_LANE_HEIGHT,
  adjacentScale,
  buildRowLayouts,
  laneCountsFromStack,
  resolveDayWidth,
  visibleRowLayouts,
  type TimelineScale,
} from './layout';
import { DRAWN_SPAN_ID, type TimelineChartSpan as ChartSpan } from './timeline-chart-primitive';
import { TimelineBarBody, TimelineBarHandles } from './TimelineBarView';
import { TimelineChart, TimelineChartSpan, TimelineChartTrack } from './TimelineChart';
import { TimelineDayHeader } from './TimelineDayHeader';
import { TimelineEdges } from './TimelineEdges';
import { TimelineLabelColumn } from './TimelineLabelColumn';
import type {
  TimelineBand,
  TimelineBar,
  TimelineClassNames,
  TimelineEdge,
  TimelineFormatters,
  TimelineLabels,
  TimelineMarker,
  TimelineRescheduleDetails,
  TimelineRow,
  TimelineSlots,
} from './types';
import { windowPanDelta } from './windowPan';

const DEFAULT_ROW_HEIGHT = 36;
const DEFAULT_LABEL_WIDTH = 220;
const DEFAULT_MIN_WIDTH = 720;
const DEFAULT_SCALE: TimelineScale = 'week';
const MONTH_ROW_HEIGHT = 22;
const DAY_ROW_HEIGHT = 26;
const HEADER_HEIGHT = MONTH_ROW_HEIGHT + DAY_ROW_HEIGHT;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface TimelineHandle {
  /** Scroll the day column into view (window-clipped). */
  scrollToDate: (date: Date, options?: ScrollIntoViewOptions) => void;
  /** Scroll the bar's row and start day into view. */
  scrollToBar: (barId: string, options?: ScrollIntoViewOptions) => void;
  /** Scroll a row into view. */
  scrollToRow: (rowId: string, options?: ScrollIntoViewOptions) => void;
}

export interface TimelineProps {
  rows: TimelineRow[];
  bars: TimelineBar[];
  windowStart: Date;
  windowEnd: Date;
  labels: TimelineLabels;
  formatters: TimelineFormatters;
  bands?: TimelineBand[];
  markers?: TimelineMarker[];
  edges?: TimelineEdge[];
  /**
   * Bars move and resize: by dragging them or their ends, or with the arrow keys
   * (Shift for the end, Ctrl+Shift for the start). Both report through `onReschedule`. A bar stays inside the window.
   */
  canDrag?: boolean;
  /**
   * When true with `canDrag`, bars may change row by drag or ArrowUp/Down.
   * When false (default), Up/Down move focus between bars (roving tabindex).
   */
  canMoveRows?: boolean;
  /**
   * Create a span (exclusive end): drag on empty chart cells, or press the row's `+` control,
   * pick the days with the arrow keys (Shift: a week) and press Enter; Escape cancels.
   */
  canCreate?: boolean;
  /** Time runs right to left (the chart is laid out `dir="rtl"`); pointer math follows. */
  rtl?: boolean;
  /**
   * Zoom preset controlling default px/day and which day-header labels show.
   * Default `week`. The built-in toolbar steps this with zoom in/out.
   * Override px/day with `dayWidth` (locks width; scale still changes header density).
   */
  scale?: TimelineScale;
  /** Called when the toolbar (or host) changes `scale`. */
  onScaleChange?: (scale: TimelineScale) => void;
  /** Pixels per day. Defaults from `scale` (day 48 / week 28 / month 12). */
  dayWidth?: number;
  /** Height (px) of one lane when a row packs overlapping bars. Default 28. */
  laneHeight?: number;
  /** Smallest width (px) of the label column plus chart before it scrolls sideways. Default 720. */
  minWidth?: number;
  /** Width (px) of the sticky label column. Default 220. */
  labelWidth?: number;
  /** Height (px) of a single-lane row. Default 36. */
  rowHeight?: number;
  /** The day highlighted as today and the target of the Today button. Default: the current UTC day, read once on mount. */
  today?: Date;
  /**
   * UTC weekday indices shaded as non-working (0 = Sunday … 6 = Saturday).
   * Default Saturday + Sunday. Pass `[]` to disable.
   */
  nonWorkingDays?: readonly number[];
  /** Controlled collapsed group ids. */
  collapsedGroupIds?: readonly string[];
  /** Uncontrolled initial collapsed group ids. */
  defaultCollapsedGroupIds?: readonly string[];
  onCollapsedGroupIdsChange?: (ids: string[]) => void;
  emptyState?: ReactNode;
  className?: string;
  classNames?: TimelineClassNames;
  slots?: TimelineSlots;
  onWindowChange: (next: { start: Date; end: Date }) => void;
  onBarClick?: (barId: string) => void;
  /** Fired when an item row label is activated (keeps labels free of nested buttons). */
  onRowClick?: (rowId: string) => void;
  onReschedule?: (
    barId: string,
    startDate: Date,
    dueDate: Date,
    details?: TimelineRescheduleDetails,
  ) => Promise<void> | void;
  onCreateSpan?: (rowId: string, start: Date, endExclusive: Date) => void;
}

/** A span being picked from the keyboard, on a row's label. */
interface KeyboardCreateState {
  rowId: string;
  windowStart: number;
  windowEnd: number;
  originDayIndex: number;
  currentDayIndex: number;
}

function dayOffset(date: Date, windowStart: Date): number {
  return Math.round((date.getTime() - windowStart.getTime()) / DAY_MS);
}

/** Local calendar date for the UTC day (DatePicker uses local midnight ISO dates). */
function toLocalCalendarDate(utcDay: Date): Date {
  const local = new Date(0);
  local.setFullYear(utcDay.getUTCFullYear(), utcDay.getUTCMonth(), utcDay.getUTCDate());
  local.setHours(0, 0, 0, 0);
  return local;
}

/** UTC midnight for a local calendar date from the picker. */
function toUtcDay(localDate: Date): Date {
  const utc = new Date(0);
  utc.setUTCFullYear(localDate.getFullYear(), localDate.getMonth(), localDate.getDate());
  return utc;
}

interface DefaultToolbarProps {
  windowStart: Date;
  windowEnd: Date;
  labels: TimelineLabels;
  formatRange: TimelineFormatters['formatRange'];
  today: Date;
  scale: TimelineScale;
  legend?: ReactNode;
  className?: string;
  classNames?: TimelineClassNames;
  onWindowChange: (next: { start: Date; end: Date }) => void;
  onScaleChange: (scale: TimelineScale) => void;
}

/** Built-in window chrome: DatePicker range, zoom, optional legend slot. */
function DefaultToolbar({
  windowStart,
  windowEnd,
  labels,
  formatRange,
  today,
  scale,
  legend,
  className,
  classNames,
  onWindowChange,
  onScaleChange,
}: DefaultToolbarProps) {
  const value = useMemo((): DateRange => {
    const inclusiveEnd = addUtcDays(windowEnd, -1);
    return {
      from: toLocalCalendarDate(windowStart),
      to: toLocalCalendarDate(inclusiveEnd),
    };
  }, [windowStart, windowEnd]);

  const handleChange = useCallback((range: DateRange | undefined) => {
    if (!range?.from) return;
    const start = toUtcDay(range.from);
    const endInclusive = toUtcDay(range.to ?? range.from);
    onWindowChange({ start, end: addUtcDays(endInclusive, 1) });
  }, [onWindowChange]);

  const getTodayValue = useCallback((): DateRange => {
    const length = daysBetween(windowStart, windowEnd);
    const start = addUtcDays(today, -Math.min(7, Math.floor(length / 2)));
    const endExclusive = addUtcDays(start, length);
    return {
      from: toLocalCalendarDate(start),
      to: toLocalCalendarDate(addUtcDays(endExclusive, -1)),
    };
  }, [today, windowStart, windowEnd]);

  const zoomOutScale = adjacentScale(scale, 'out');
  const zoomInScale = adjacentScale(scale, 'in');

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-2 px-3 py-2 shrink-0', className)}>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <DatePicker
          mode="range"
          value={value}
          onChange={handleChange}
          showNavigation
          showToday
          navigationUnit="week"
          showIcon={false}
          numberOfMonths={1}
          getTodayValue={getTodayValue}
          formatValue={(range) => {
            if (!range.from) return '';
            return formatRange(toUtcDay(range.from), toUtcDay(range.to ?? range.from));
          }}
          labels={{
            previous: labels.prev,
            next: labels.next,
            today: labels.today,
          }}
          classNames={{
            root: 'min-w-0 max-w-full',
            trigger: 'min-w-0 shrink border-0 bg-transparent px-2 shadow-none hover:bg-muted/40',
            navButton: 'h-8 w-8 shrink-0 rounded-md border border-input bg-background p-0 hover:bg-accent',
            todayButton: 'ms-1',
          }}
        />
        <div className={cn('flex shrink-0 items-center gap-1', classNames?.zoom)}>
          <Button
            type="button"
            variant="outline"
            className={cn('size-8 p-0', classNames?.zoomOut)}
            aria-label={labels.zoomOut}
            disabled={zoomOutScale == null}
            onClick={() => {
              if (zoomOutScale) onScaleChange(zoomOutScale);
            }}
          >
            −
          </Button>
          <Button
            type="button"
            variant="outline"
            className={cn('size-8 p-0', classNames?.zoomIn)}
            aria-label={labels.zoomIn}
            disabled={zoomInScale == null}
            onClick={() => {
              if (zoomInScale) onScaleChange(zoomInScale);
            }}
          >
            +
          </Button>
        </div>
      </div>
      {legend ? <div className="min-w-0 shrink hidden sm:block">{legend}</div> : null}
    </div>
  );
}

export const Timeline = forwardRef<TimelineHandle, TimelineProps>(function Timeline({
  rows,
  bars,
  windowStart: requestedStart,
  windowEnd: requestedEnd,
  labels,
  formatters,
  bands = [],
  markers = [],
  edges = [],
  canDrag = false,
  canMoveRows = false,
  canCreate = false,
  rtl = false,
  scale: scaleProp = DEFAULT_SCALE,
  onScaleChange,
  dayWidth: dayWidthProp,
  laneHeight = DEFAULT_LANE_HEIGHT,
  minWidth = DEFAULT_MIN_WIDTH,
  labelWidth: requestedLabelWidth = DEFAULT_LABEL_WIDTH,
  rowHeight = DEFAULT_ROW_HEIGHT,
  today: todayProp,
  nonWorkingDays = DEFAULT_NON_WORKING_DAYS,
  collapsedGroupIds: collapsedGroupIdsProp,
  defaultCollapsedGroupIds,
  onCollapsedGroupIdsChange,
  emptyState,
  className,
  classNames,
  slots,
  onWindowChange,
  onBarClick,
  onRowClick,
  onReschedule,
  onCreateSpan,
}, ref) {
  const windowStart = useMemo(() => startOfUtcDay(requestedStart), [requestedStart]);
  const windowEnd = useMemo(() => startOfUtcDay(requestedEnd), [requestedEnd]);
  const [createDrag, setCreateDrag] = useState<KeyboardCreateState | null>(null);
  /** Reissue the controlled value on failure to dismiss a draft without losing focus. */
  const [chartEpoch, setChartEpoch] = useState(0);
  const [mountedToday] = useState(() => startOfUtcDay(new Date()));
  const [scrollTop, setScrollTop] = useState(0);
  /** Optimistic until ResizeObserver measures the viewport (avoids an empty first paint). */
  const [viewportHeight, setViewportHeight] = useState(640);
  const [viewportWidth, setViewportWidth] = useState(0);
  const labelWidth = viewportWidth ? Math.min(requestedLabelWidth, Math.floor(viewportWidth * 0.55)) : requestedLabelWidth;
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState<string[]>(
    () => [...(defaultCollapsedGroupIds ?? [])],
  );
  const [scale, setScale] = useState<TimelineScale>(scaleProp);
  const [prevScaleProp, setPrevScaleProp] = useState(scaleProp);
  if (scaleProp !== prevScaleProp) {
    setPrevScaleProp(scaleProp);
    setScale(scaleProp);
  }
  const windowPanLock = useRef(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const today = todayProp ? startOfUtcDay(todayProp) : mountedToday;
  const todayTime = today.getTime();
  const nonWorking = useMemo(() => new Set(nonWorkingDays), [nonWorkingDays]);
  const resolvedDayWidth = resolveDayWidth(scale, dayWidthProp);
  const collapsedList = collapsedGroupIdsProp ?? uncontrolledCollapsed;
  const collapsedGroupIds = useMemo(() => new Set(collapsedList), [collapsedList]);
  const hasNoRows = rows.length === 0 || !(windowEnd > windowStart);

  const handleScaleChange = useCallback((next: TimelineScale) => {
    setScale(next);
    onScaleChange?.(next);
  }, [onScaleChange]);

  const toggleGroup = useCallback((groupId: string) => {
    const next = new Set(collapsedList);
    if (next.has(groupId)) next.delete(groupId);
    else next.add(groupId);
    const ids = [...next];
    if (collapsedGroupIdsProp === undefined) setUncontrolledCollapsed(ids);
    onCollapsedGroupIdsChange?.(ids);
  }, [collapsedGroupIdsProp, collapsedList, onCollapsedGroupIdsChange]);

  const dayTicks = useMemo(
    () => buildDayTicks(windowStart, windowEnd),
    [windowStart, windowEnd],
  );

  // One header cell per month, spanning its days: labels never share a narrow day cell.
  const monthSegments = useMemo(() => {
    const segments: { key: string; first: Date; startIndex: number; length: number }[] = [];
    dayTicks.forEach((day, index) => {
      const last = segments[segments.length - 1];
      if (last && last.first.getUTCMonth() === day.getUTCMonth() && last.first.getUTCFullYear() === day.getUTCFullYear()) {
        last.length += 1;
      } else {
        segments.push({ key: day.toISOString(), first: day, startIndex: index, length: 1 });
      }
    });
    return segments;
  }, [dayTicks]);

  const barsById = useMemo(() => new Map(bars.map((bar) => [bar.id, bar])), [bars]);
  const rowsById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);
  const childrenByGroup = useMemo(() => groupChildIds(rows), [rows]);
  const visibleRows = useMemo(
    () => filterCollapsedRows(rows, collapsedGroupIds),
    [rows, collapsedGroupIds],
  );

  const itemRowIds = useMemo(() => {
    const set = new Set<string>();
    for (const row of visibleRows) {
      if (row.kind === 'item') set.add(row.id);
    }
    return set;
  }, [visibleRows]);

  const movable = canDrag && !!onReschedule;
  const rowMovable = movable && canMoveRows;
  const drawable = canCreate && !!onCreateSpan && dayTicks.length > 0;

  // The bars in view, in days from the window's first day and cut to the window.
  const chartSpans = useMemo(() => {
    const dayOf = (date: Date) => dayOffset(date, windowStart);
    return bars.flatMap((bar): ChartSpan[] => {
      if (!itemRowIds.has(bar.rowId)) return [];
      const clamped = clampSpanToWindow(bar.span, windowStart, windowEnd);
      if (!clamped) return [];
      // Milestones paint as a one-day diamond on the start.
      if (bar.kind === 'milestone') {
        if (bar.span.start < windowStart) return [];
        const start = dayOf(clamped.start);
        return [{ id: bar.id, track: bar.rowId, start, end: start + 1, locked: true }];
      }
      const start = dayOf(clamped.start);
      const end = Math.max(start + 1, dayOf(clamped.end));
      return [{
        id: bar.id,
        track: bar.rowId,
        start,
        end,
        locked: bar.draggable === false,
        clippedStart: bar.span.start < windowStart,
        clippedEnd: bar.span.end > windowEnd,
      }];
    });
  }, [bars, itemRowIds, windowStart, windowEnd]);

  const controlledSpans = useMemo(() => chartEpoch ? chartSpans.slice() : chartSpans, [chartEpoch, chartSpans]);
  const chartSpansById = useMemo(
    () => new Map(chartSpans.map((span) => [span.id, span])),
    [chartSpans],
  );

  const spanStack = useMemo(() => stackSpans(chartSpans), [chartSpans]);

  const { layouts, totalHeight: chartHeight, byId: layoutById } = useMemo(
    () => buildRowLayouts(visibleRows, laneCountsFromStack(chartSpans, spanStack), rowHeight, laneHeight),
    [visibleRows, chartSpans, spanStack, rowHeight, laneHeight],
  );

  const groupSummaries = useMemo(() => {
    const map = new Map<string, { start: number; width: number; label: string }>();
    for (const groupId of collapsedGroupIds) {
      const childIds = childrenByGroup.get(groupId) ?? [];
      const span = groupSummarySpan(childIds, bars);
      if (!span) continue;
      const clamped = clampSpanToWindow(span, windowStart, windowEnd);
      if (!clamped) continue;
      const pos = percentInWindow(clamped, windowStart, windowEnd);
      const group = rowsById.get(groupId);
      const label = group?.name
        ?? (typeof group?.label === 'string' ? group.label : '');
      map.set(groupId, { ...pos, label });
    }
    return map;
  }, [collapsedGroupIds, childrenByGroup, bars, windowStart, windowEnd, rowsById]);

  const visibleLayouts = useMemo(
    () => visibleRowLayouts(layouts, scrollTop, viewportHeight, HEADER_HEIGHT),
    [layouts, scrollTop, viewportHeight],
  );

  const barFocusOrder = useMemo(
    () => interactiveBarOrder(
      bars.filter((bar) => chartSpansById.has(bar.id)),
      visibleRows.filter((row) => row.kind === 'item').map((row) => row.id),
      { canDrag: movable, canClick: !!onBarClick },
    ),
    [bars, chartSpansById, visibleRows, movable, onBarClick],
  );

  const { rovingBarId, onFocus, onNavigateBars, scroll } = useTimelineNavigation(ref, {
    viewportRef, spans: chartSpansById, layouts: layoutById, mounted: visibleLayouts,
    order: barFocusOrder, labelWidth, headerHeight: HEADER_HEIGHT, dayWidth: resolvedDayWidth,
    windowStart, dayCount: dayTicks.length, rtl,
  });

  // A bar the window cuts keeps its hidden days: only what changed in view is applied.
  const handleSpanMove = useCallback((next: { id: string; start: number; end: number; track: string }) => {
    const bar = barsById.get(next.id);
    const shown = chartSpansById.get(next.id);
    if (!bar || !shown || !onReschedule || !movable || shown.locked || !itemRowIds.has(next.track)) return;
    const { startDate, dueDate } = spanToStartDue({
      start: addUtcDays(bar.span.start, next.start - shown.start),
      end: addUtcDays(bar.span.end, next.end - shown.end),
    });
    // Only pass details when the row changed — same-row moves stay 3-arg for hosts/tests.
    const reset = () => setChartEpoch((epoch) => epoch + 1);
    try {
      const active = viewportRef.current?.ownerDocument.activeElement;
      if (active?.getAttribute('data-span-id') === next.id && active.matches(':focus-visible')) {
        scroll(next.track, next.start === shown.start ? next.end - 1 : next.start, 'instant', true);
      }
      const save = next.track !== bar.rowId
        ? onReschedule(next.id, startDate, dueDate, { rowId: next.track })
        : onReschedule(next.id, startDate, dueDate);
      void Promise.resolve(save).catch(reset);
    } catch {
      reset();
    }
  }, [barsById, chartSpansById, itemRowIds, movable, onReschedule, scroll]);

  // When the drag sits against the scroll edge, shift the date window a day at a time.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !movable || hasNoRows) return;
    const onPointerMove = (event: PointerEvent) => {
      if (!viewport.querySelector('[data-dragging],[data-resizing]')) return;
      const now = Date.now();
      if (now - windowPanLock.current < 180) return;
      const delta = windowPanDelta({
        clientX: event.clientX,
        viewport,
        rtl,
      });
      if (!delta) return;
      windowPanLock.current = now;
      onWindowChange({
        start: addUtcDays(windowStart, delta),
        end: addUtcDays(windowEnd, delta),
      });
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [hasNoRows, movable, onWindowChange, rtl, windowEnd, windowStart]);

  const handleSpanDraw = useCallback((drawn: { track: string; start: number; end: number }) => {
    if (!drawable || !itemRowIds.has(drawn.track)) return;
    onCreateSpan?.(drawn.track, addUtcDays(windowStart, drawn.start), addUtcDays(windowStart, drawn.end));
  }, [drawable, itemRowIds, onCreateSpan, windowStart]);

  const spanLabel = useCallback((span: ChartSpan) => {
    const bar = barsById.get(span.id);
    const shown = chartSpansById.get(span.id);
    if (!bar || !shown) {
      return formatters.formatRange(addUtcDays(windowStart, span.start), addUtcDays(windowStart, span.end - 1));
    }
    // The bar's own days, not the part of it the window shows.
    const start = addUtcDays(bar.span.start, span.start - shown.start);
    const end = addUtcDays(bar.span.end, span.end - shown.end);
    return `${bar.ariaLabel ?? bar.label}, ${formatters.formatRange(start, addUtcDays(end, -1))}`;
  }, [barsById, chartSpansById, formatters, windowStart]);

  // Only a drag put back needs words: a move or a resize reads the bar's new days.
  const message = useCallback(({ type, label }: SpansMessage<ChartSpan>) => {
    if (type === 'cancel') return labels.barPutBack?.(label) ?? '';
    return `${label}.`;
  }, [labels]);

  // Day indices only mean something in the window and row where selection began.
  const selection = createDrag && drawable
    && createDrag.windowStart === windowStart.getTime() && createDrag.windowEnd === windowEnd.getTime()
    && itemRowIds.has(createDrag.rowId) && visibleLayouts.some((layout) => layout.rowId === createDrag.rowId)
    ? createDrag : null;
  if (createDrag && !selection) setCreateDrag(null);

  const createPreview = useMemo(() => {
    if (!selection) return null;
    const start = dayTicks[Math.min(selection.originDayIndex, selection.currentDayIndex)];
    const last = dayTicks[Math.max(selection.originDayIndex, selection.currentDayIndex)];
    const end = addUtcDays(last, 1);
    return { ...percentInWindow({ start, end }, windowStart, windowEnd), rowId: selection.rowId, startDay: start, last, end };
  }, [selection, dayTicks, windowStart, windowEnd]);

  const commitCreate = useCallback(() => {
    setCreateDrag(null);
    if (createPreview) onCreateSpan?.(createPreview.rowId, createPreview.startDay, createPreview.end);
  }, [createPreview, onCreateSpan]);

  // Keyboard creation starts on today when it is in view, else on the first day.
  const startKeyboardCreate = useCallback((rowId: string) => {
    const indexInWindow = dayTicks.findIndex((day) => day.getTime() === todayTime);
    const index = indexInWindow === -1 ? 0 : indexInWindow;
    scroll(rowId, index, 'instant', true);
    setCreateDrag({
      rowId, originDayIndex: index, currentDayIndex: index,
      windowStart: windowStart.getTime(), windowEnd: windowEnd.getTime(),
    });
  }, [dayTicks, todayTime, windowStart, windowEnd, scroll]);

  const handleCreateKeyDown = useCallback((event: KeyboardEvent<HTMLElement>, rowId: string) => {
    if (!createDrag || createDrag.rowId !== rowId) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setCreateDrag(null);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      commitCreate();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const towardEnd = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const step = (towardEnd ? 1 : -1) * (event.shiftKey ? 7 : 1);
    const currentDayIndex = Math.max(0, Math.min(dayTicks.length - 1, createDrag.currentDayIndex + step));
    scroll(rowId, currentDayIndex, 'instant', true);
    setCreateDrag({ ...createDrag, currentDayIndex });
  }, [commitCreate, createDrag, dayTicks, rtl, scroll]);

  const keyboardCreateRowId = selection?.rowId ?? null;
  const createHintId = useId();
  const rangeId = useId();

  const paintedBands = useMemo(() => {
    return bands
      .map((band) => {
        const span = clampSpanToWindow(band.span, windowStart, windowEnd);
        if (!span) return null;
        const pos = percentInWindow(span, windowStart, windowEnd);
        return { ...band, ...pos };
      })
      .filter((band): band is NonNullable<typeof band> => !!band);
  }, [bands, windowStart, windowEnd]);

  const paintedMarkers = useMemo(() => {
    return markers
      .map((marker) => {
        const day = startOfUtcDay(marker.at);
        // Window end is exclusive — a marker on windowEnd sits past the last day.
        if (!(day >= windowStart && day < windowEnd)) return null;
        const pos = percentInWindow(
          { start: day, end: addUtcDays(day, 1) },
          windowStart,
          windowEnd,
        );
        return { ...marker, start: pos.start };
      })
      .filter((marker): marker is NonNullable<typeof marker> => !!marker);
  }, [markers, windowStart, windowEnd]);

  const keyboardRangeLabel = createPreview
    ? formatters.formatRange(createPreview.startDay, createPreview.last) : '';

  const todayIndex = todayDayIndex(today, windowStart, windowEnd);
  const dayCount = dayTicks.length;
  const columnWidthPct = dayWidthPercent(dayCount);
  const chartWidth = Math.max(1, dayCount) * resolvedDayWidth;
  const contentWidth = Math.max(minWidth, labelWidth + chartWidth);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onScroll = () => setScrollTop(el.scrollTop);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setViewportHeight(entry.contentRect.height);
        setViewportWidth(entry.contentRect.width);
      }
    });
    el.addEventListener('scroll', onScroll, { passive: true });
    ro.observe(el);
    setScrollTop(el.scrollTop);
    setViewportHeight(el.clientHeight);
    setViewportWidth(el.clientWidth);
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, [hasNoRows]);

  const toolbarSlot = slots?.toolbar;
  const toolbar = toolbarSlot === false
    ? null
    : toolbarSlot !== undefined
      ? toolbarSlot
      : (
        <DefaultToolbar
          windowStart={windowStart}
          windowEnd={windowEnd}
          labels={labels}
          formatRange={formatters.formatRange}
          onWindowChange={onWindowChange}
          today={today}
          scale={scale}
          onScaleChange={handleScaleChange}
          legend={slots?.legend}
          className={classNames?.toolbar}
          classNames={classNames}
        />
      );

  if (hasNoRows) {
    return (
      <div dir={rtl ? 'rtl' : 'ltr'} className={cn('flex h-full min-h-0 min-w-0 flex-col [contain:inline-size]', className, classNames?.root)}>
        {dayCount > 0 && toolbar}
        <div className={cn('flex-1 flex items-center justify-center', classNames?.empty)}>
          {emptyState}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('h-full flex flex-col min-h-0 min-w-0 [contain:inline-size]', className, classNames?.root)} dir={rtl ? 'rtl' : 'ltr'}>
      {toolbar}

      <ScrollArea
        className={cn('min-h-0 flex-1 border-t border-border', classNames?.scrollArea)}
        orientation="both"
        constrainContentWidth={false}
        fade={false}
        viewportRef={viewportRef}
      >
        <div
          className={cn('flex', classNames?.content)}
          style={{ width: contentWidth, minHeight: HEADER_HEIGHT + chartHeight }}
        >
          <TimelineLabelColumn
            rowsById={rowsById}
            visibleLayouts={visibleLayouts}
            totalHeight={chartHeight}
            labels={labels}
            labelWidth={labelWidth}
            headerHeight={HEADER_HEIGHT}
            drawable={drawable}
            creatingRowId={keyboardCreateRowId}
            createHintId={createHintId}
            collapsedGroupIds={collapsedGroupIds}
            onToggleGroup={toggleGroup}
            onRowClick={onRowClick}
            renderRowLabel={slots?.renderRowLabel}
            classNames={classNames}
            onStartCreate={startKeyboardCreate}
            onCommitCreate={commitCreate}
            onCreateKeyDown={handleCreateKeyDown}
            onCancelCreate={() => setCreateDrag(null)}
          />

          <div className={cn('relative shrink-0', classNames?.chart)} style={{ width: chartWidth }}>
            <TimelineDayHeader
              dayTicks={dayTicks}
              monthSegments={monthSegments}
              formatters={formatters}
              todayTime={todayTime}
              headerHeight={HEADER_HEIGHT}
              monthRowHeight={MONTH_ROW_HEIGHT}
              dayRowHeight={DAY_ROW_HEIGHT}
              dayWidth={resolvedDayWidth}
              scale={scale}
              nonWorkingDays={nonWorkingDays}
              classNames={classNames}
            />

            <TimelineChart
              value={controlledSpans}
              days={dayCount}
              canMove={movable}
              canMoveRows={rowMovable}
              canDraw={drawable}
              onSpanMove={handleSpanMove}
              onSpanDraw={handleSpanDraw}
              onNavigateBars={onNavigateBars}
              spanLabel={spanLabel}
              message={message}
              className={cn('relative', classNames?.dayGrid)}
              style={{
                height: chartHeight,
                width: chartWidth,
                backgroundImage: dayGridBackground(dayCount, rtl),
              }}
            >
              {({ spans: shownSpans }) => {
                const spansByTrack = new Map<string, ChartSpan[]>();
                for (const span of shownSpans) {
                  const track = spansByTrack.get(span.track);
                  if (track) track.push(span);
                  else spansByTrack.set(span.track, [span]);
                }
                return (
                <>
                  {dayTicks.map((day, index) => (
                    <div
                      key={`day-anchor-${day.toISOString()}`}
                      data-timeline-day={index}
                      className="absolute top-0 h-px w-px pointer-events-none"
                      style={{
                        insetInlineStart: `${dayStartPercent(index, dayCount)}%`,
                        width: `${columnWidthPct}%`,
                      }}
                      aria-hidden
                    />
                  ))}

                  {dayTicks.map((day, index) => {
                    if (!nonWorking.has(day.getUTCDay())) return null;
                    return (
                      <div
                        key={`nw-${day.toISOString()}`}
                        className={cn(
                          'absolute top-0 bottom-0 bg-muted/30 pointer-events-none',
                          classNames?.nonWorkingDay,
                        )}
                        style={{
                          insetInlineStart: `${dayStartPercent(index, dayCount)}%`,
                          width: `${columnWidthPct}%`,
                        }}
                      />
                    );
                  })}

                  {paintedBands.map((band) => (
                    <div
                      key={band.id}
                      className={cn(
                        'absolute top-0 bottom-0 bg-primary/5 border-x border-primary/20 pointer-events-none',
                        classNames?.band,
                        band.className,
                      )}
                      style={{ insetInlineStart: `${band.start}%`, width: `${band.width}%` }}
                      title={band.title}
                    >
                      {band.title ? (
                        <span className="absolute top-1 inset-inline-start-1 max-w-[calc(100%-0.5rem)] truncate rounded-sm bg-background/80 px-1 text-[10px] font-medium text-primary/90">
                          {band.title}
                        </span>
                      ) : null}
                    </div>
                  ))}

                  {paintedMarkers.map((marker) => (
                    <div
                      key={marker.id}
                      className={cn(
                        'absolute top-0 bottom-0 w-px bg-warning/70 pointer-events-none z-[1]',
                        classNames?.marker,
                        marker.className,
                      )}
                      style={{ insetInlineStart: `${marker.start}%` }}
                      title={marker.title}
                    >
                      {marker.title ? (
                        <span className="absolute top-1 start-1 max-w-28 truncate rounded-sm bg-warning/15 px-1 text-[10px] font-medium text-warning">
                          {marker.title}
                        </span>
                      ) : null}
                    </div>
                  ))}

                  {todayIndex >= 0 ? (
                    <div
                      className={cn(
                        'absolute top-0 bottom-0 z-[3] w-px bg-primary pointer-events-none',
                        classNames?.todayLine,
                      )}
                      style={{ insetInlineStart: `${dayStartPercent(todayIndex, dayCount)}%` }}
                      aria-hidden
                    />
                  ) : null}

                  <TimelineEdges
                    edges={edges}
                    barsById={barsById}
                    spans={shownSpans}
                    dayWidth={resolvedDayWidth}
                    layoutById={layoutById}
                    chartHeight={Math.max(chartHeight, 1)}
                  />

                  {visibleLayouts.map((layout) => {
                    const row = rowsById.get(layout.rowId);
                    if (!row) return null;

                    if (row.kind === 'group') {
                      const summary = groupSummaries.get(row.id);
                      return (
                        <div
                          key={`bg-${row.id}`}
                          data-timeline-row={row.id}
                          className={cn(
                            'absolute inset-x-0 bg-muted/20 border-b border-border/40',
                            classNames?.groupRow,
                          )}
                          style={{ top: layout.top, height: layout.height }}
                        >
                          {summary ? (
                            <div
                              className={cn(
                                'absolute top-1.5 bottom-1.5 z-[1] flex min-w-2 items-center overflow-hidden rounded-md border border-primary/30 bg-primary/15 px-2 text-xs text-primary pointer-events-none',
                                classNames?.groupSummary,
                              )}
                              style={{ insetInlineStart: `${summary.start}%`, width: `${summary.width}%` }}
                              title={summary.label}
                            >
                              <span className="min-w-0 truncate">{summary.label}</span>
                            </div>
                          ) : null}
                        </div>
                      );
                    }

                    return (
                      <TimelineChartTrack
                        key={row.id}
                        value={row.id}
                        data-timeline-row={row.id}
                        className={cn(
                          'absolute inset-x-0 border-b border-border/30',
                          drawable && 'cursor-crosshair',
                          classNames?.track,
                        )}
                        style={{ top: layout.top, height: layout.height }}
                      >
                        {spansByTrack.get(row.id)?.map((span) => {
                          if (span.id === DRAWN_SPAN_ID) {
                            return (
                              <TimelineChartSpan
                                key={span.id}
                                value={span.id}
                                className={CREATE_PREVIEW_CLASS}
                              />
                            );
                          }
                          const bar = barsById.get(span.id);
                          if (!bar) return null;
                          const source = chartSpansById.get(span.id);
                          const milestone = bar.kind === 'milestone';
                          const draggable = !milestone && movable && bar.draggable !== false;
                          const interactive = draggable || !!onBarClick;
                          const showStart = !!(draggable && source && !source.clippedStart);
                          const showEnd = !!(draggable && source && !source.clippedEnd);
                          const description = `${rangeId}-${encodeURIComponent(bar.id)}`;
                          const tabIndex = interactive
                            ? (rovingBarId === bar.id ? 0 : -1)
                            : undefined;
                          return (
                            <TimelineChartSpan
                              key={span.id}
                              value={span.id}
                              tabIndex={tabIndex}
                              aria-describedby={interactive ? description : undefined}
                              render={interactive ? <button type="button" onClick={() => onBarClick?.(bar.id)} /> : undefined}
                              data-critical={bar.critical || undefined}
                              data-tone={bar.tone ?? 'default'}
                              data-kind={bar.kind ?? 'bar'}
                              className={timelineBarClassName({
                                bar,
                                interactive,
                                draggable,
                                singleLane: layout.laneCount <= 1,
                                classNames,
                              })}
                              title={slots?.renderTooltip ? undefined : (bar.title ?? bar.label)}
                              onFocus={(event) => {
                                onFocus(bar.id);
                                if (event.currentTarget.matches(':focus-visible')) scroll(span.track, span.start, 'instant', true);
                              }}
                            >
                              <TimelineBarBody
                                bar={bar}
                                interactive={interactive}
                                draggable={draggable}
                                labels={labels}
                                classNames={classNames}
                                singleLane={layout.laneCount <= 1}
                                renderBar={slots?.renderBar}
                                renderTooltip={slots?.renderTooltip}
                              />
                              <span id={description} className="sr-only" hidden={interactive}>
                                {formatters.formatRange(bar.span.start, milestone ? bar.span.start : addUtcDays(bar.span.end, -1))}
                              </span>
                              <TimelineBarHandles showStart={showStart} showEnd={showEnd} />
                            </TimelineChartSpan>
                          );
                        })}
                        {createPreview?.rowId === row.id ? (
                          <div
                            className={cn('absolute', CREATE_PREVIEW_CLASS, classNames?.createPreview)}
                            style={{ insetInlineStart: `${createPreview.start}%`, width: `${createPreview.width}%` }}
                          />
                        ) : null}
                      </TimelineChartTrack>
                    );
                  })}
                </>
                );
              }}
            </TimelineChart>
          </div>
        </div>
      </ScrollArea>
      <span className="sr-only" role="status" aria-live="polite">
        {keyboardRangeLabel}
      </span>
    </div>
  );
});
