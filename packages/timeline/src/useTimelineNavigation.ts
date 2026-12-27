import { useCallback, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from 'react';
import type { TimelineHandle } from './Timeline';
import type { TimelineRowLayout } from './layout';
import type { TimelineChartSpan } from './timeline-chart-primitive';
import { adjacentBarId } from './focus';
import { startOfUtcDay } from './math';

interface NavigationOptions {
  viewportRef: RefObject<HTMLDivElement | null>;
  spans: Map<string, TimelineChartSpan>;
  layouts: Map<string, TimelineRowLayout>;
  mounted: TimelineRowLayout[];
  order: string[];
  labelWidth: number;
  headerHeight: number;
  dayWidth: number;
  windowStart: Date;
  dayCount: number;
  rtl: boolean;
}

/** Only scroll the chart viewport. Its sticky header and label cover part of the visible rectangle. */
export function useTimelineNavigation(ref: Ref<TimelineHandle>, {
  viewportRef, spans, layouts, mounted, order, labelWidth, headerHeight, dayWidth, windowStart, dayCount, rtl,
}: NavigationOptions) {
  const [focusedId, onFocus] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const mountedIds = useMemo(() => new Set(mounted.map((layout) => layout.rowId)), [mounted]);
  const isMounted = (id: string) => {
    const span = spans.get(id);
    return !!span && mountedIds.has(span.track);
  };
  const rovingBarId = focusedId && order.includes(focusedId) && isMounted(focusedId)
    ? focusedId : order.find(isMounted);

  const scroll = useCallback((rowId?: string, day?: number, behavior?: ScrollBehavior, nearest = false) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const layout = rowId == null ? undefined : layouts.get(rowId);
    const height = Math.max(1, viewport.clientHeight - headerHeight);
    const width = Math.max(1, viewport.clientWidth - labelWidth);
    const offset = Math.abs(viewport.scrollLeft);
    let top = viewport.scrollTop;
    let left = offset;
    if (layout && (!nearest || layout.top < top || layout.top + layout.height > top + height)) {
      top = Math.max(0, layout.top - Math.max(0, height - layout.height) / 2);
    }
    if (day != null && day >= 0 && day < dayCount
      && (!nearest || day * dayWidth < offset || (day + 1) * dayWidth > offset + width)) {
      left = Math.max(0, (day + 0.5) * dayWidth - width / 2);
    }
    if (top === viewport.scrollTop && left === offset) return;
    viewport.scrollTo?.({
      top,
      left: rtl ? -left : left,
      behavior: behavior ?? (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'),
    });
  }, [dayCount, dayWidth, headerHeight, labelWidth, layouts, rtl, viewportRef]);

  useImperativeHandle(ref, () => ({
    scrollToDate(date, options) {
      const index = (startOfUtcDay(date).getTime() - windowStart.getTime()) / 86_400_000;
      scroll(undefined, index, options?.behavior);
    },
    scrollToRow(rowId, options) {
      scroll(rowId, undefined, options?.behavior);
    },
    scrollToBar(id, options) {
      const span = spans.get(id);
      if (span) scroll(span.track, span.start, options?.behavior);
    },
  }), [scroll, spans, windowStart]);

  const onNavigateBars = useCallback((from: string, direction: 'before' | 'after') => {
    const id = adjacentBarId(order, from, direction);
    if (id == null) return;
    const span = spans.get(id);
    if (!span) return;
    pending.current = id;
    onFocus(id);
    scroll(span.track, span.start, 'instant', true);
  }, [order, scroll, spans]);

  // The target can be several virtual pages away. Wait for its track to mount.
  useLayoutEffect(() => {
    const id = pending.current;
    if (id == null) return;
    if (id !== focusedId || !order.includes(id)) {
      pending.current = null;
      return;
    }
    if (id !== rovingBarId) return;
    const target = viewportRef.current?.querySelector<HTMLElement>('[data-span-id][tabindex="0"]');
    if (target?.dataset.spanId === id) {
      pending.current = null;
      target.focus({ preventScroll: true });
    }
  }, [focusedId, order, rovingBarId, viewportRef]);

  return { rovingBarId, onFocus, onNavigateBars, scroll };
}
