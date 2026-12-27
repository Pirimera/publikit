import type { TimelineSpan } from './math';
import type { TimelineBar, TimelineRow } from './types';

/** Item row ids that follow each group until the next group (or end). */
export function groupChildIds(rows: TimelineRow[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  let current: string | null = null;
  for (const row of rows) {
    if (row.kind === 'group') {
      current = row.id;
      if (!map.has(current)) map.set(current, []);
      continue;
    }
    if (current) map.get(current)?.push(row.id);
  }
  return map;
}

/** Rows with collapsed groups' children removed. */
export function filterCollapsedRows(
  rows: TimelineRow[],
  collapsedGroupIds: ReadonlySet<string>,
): TimelineRow[] {
  if (collapsedGroupIds.size === 0) return rows;
  const children = groupChildIds(rows);
  const hidden = new Set<string>();
  for (const groupId of collapsedGroupIds) {
    for (const childId of children.get(groupId) ?? []) hidden.add(childId);
  }
  return rows.filter((row) => !hidden.has(row.id));
}

/** Inclusive union of child bars' spans for a collapsed group summary. */
export function groupSummarySpan(
  childRowIds: readonly string[],
  bars: readonly TimelineBar[],
): TimelineSpan | null {
  const childSet = new Set(childRowIds);
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const bar of bars) {
    if (!childSet.has(bar.rowId)) continue;
    start = Math.min(start, bar.span.start.getTime());
    end = Math.max(end, bar.span.end.getTime());
  }
  if (!Number.isFinite(start) || end <= start) return null;
  return { start: new Date(start), end: new Date(end) };
}

export function clampProgress(progress: number | undefined): number | null {
  if (progress == null || Number.isNaN(progress)) return null;
  return Math.min(1, Math.max(0, progress));
}
