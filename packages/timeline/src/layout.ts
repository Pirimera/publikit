import type { TimelineRow } from './types';

export type TimelineScale = 'day' | 'week' | 'month';

/** Zoom ladder: index 0 = most zoomed out, last = most zoomed in. */
export const TIMELINE_SCALE_STEPS: readonly TimelineScale[] = ['month', 'week', 'day'];

/** Default px per day for each scale (override with `dayWidth`). */
export const DEFAULT_DAY_WIDTH: Record<TimelineScale, number> = {
  day: 48,
  week: 28,
  month: 12,
};

/** Next scale along the zoom ladder, or `null` at the end. `in` = more detail (toward day). */
export function adjacentScale(scale: TimelineScale, direction: 'in' | 'out'): TimelineScale | null {
  const index = TIMELINE_SCALE_STEPS.indexOf(scale);
  if (index < 0) return null;
  const next = direction === 'in' ? index + 1 : index - 1;
  return TIMELINE_SCALE_STEPS[next] ?? null;
}

export const DEFAULT_LANE_HEIGHT = 28;
export const DEFAULT_VIRTUAL_OVERSCAN_PX = 240;

export interface TimelineRowLayout {
  rowId: string;
  kind: 'group' | 'item';
  /** Offset from the chart body's top edge (below the day header). */
  top: number;
  height: number;
  laneCount: number;
}

export function resolveDayWidth(scale: TimelineScale, dayWidth?: number): number {
  return dayWidth ?? DEFAULT_DAY_WIDTH[scale];
}

/**
 * Build per-row tops/heights. `laneCountByRow` should come from the same
 * `stackSpans` map the chart uses for bar geometry (UI SDK).
 */
export function buildRowLayouts(
  rows: TimelineRow[],
  laneCountByRow: Map<string, number>,
  baseRowHeight: number,
  laneHeight: number,
): { layouts: TimelineRowLayout[]; totalHeight: number; byId: Map<string, TimelineRowLayout> } {
  const layouts: TimelineRowLayout[] = [];
  const byId = new Map<string, TimelineRowLayout>();
  let top = 0;

  for (const row of rows) {
    if (row.kind === 'group') {
      const layout: TimelineRowLayout = {
        rowId: row.id,
        kind: 'group',
        top,
        height: baseRowHeight,
        laneCount: 1,
      };
      layouts.push(layout);
      byId.set(row.id, layout);
      top += layout.height;
      continue;
    }

    const laneCount = Math.max(1, laneCountByRow.get(row.id) ?? 1);
    const height = laneCount <= 1 ? baseRowHeight : laneCount * laneHeight;
    const layout: TimelineRowLayout = {
      rowId: row.id,
      kind: 'item',
      top,
      height,
      laneCount,
    };
    layouts.push(layout);
    byId.set(row.id, layout);
    top += height;
  }

  return { layouts, totalHeight: top, byId };
}

/** Max `lanes` per track from a `stackSpans` result. */
export function laneCountsFromStack(
  spans: Array<{ id: string; track: string }>,
  stack: Map<string, { lane: number; lanes: number }>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const span of spans) {
    const lanes = stack.get(span.id)?.lanes ?? 1;
    counts.set(span.track, Math.max(counts.get(span.track) ?? 1, lanes));
  }
  return counts;
}

/** Rows whose vertical band intersects the viewport (with pixel overscan). */
export function visibleRowLayouts(
  layouts: TimelineRowLayout[],
  scrollTop: number,
  viewportHeight: number,
  headerHeight: number,
  overscanPx = DEFAULT_VIRTUAL_OVERSCAN_PX,
): TimelineRowLayout[] {
  if (layouts.length === 0) return [];
  const viewStart = scrollTop - overscanPx;
  const viewEnd = scrollTop + Math.max(viewportHeight, 1) + overscanPx;
  return layouts.filter((layout) => {
    const top = headerHeight + layout.top;
    const bottom = top + layout.height;
    return bottom > viewStart && top < viewEnd;
  });
}

/** Whether the day header should show a label at this scale. */
export function shouldShowDayLabel(scale: TimelineScale, day: Date, todayTime: number): boolean {
  if (scale === 'day' || scale === 'week') return true;
  // month: label week starts and today (and the 1st of a month).
  if (day.getTime() === todayTime) return true;
  if (day.getUTCDate() === 1) return true;
  return day.getUTCDay() === 1;
}
