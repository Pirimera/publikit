/**
 * Pure day-based timeline / Gantt helpers.
 */

export interface TimelineSpan {
  start: Date;
  end: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfUtcDay(date: Date): Date {
  const day = new Date(date);
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

export function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Resolve a bar span; single-date items become a 1-day bar. End is exclusive. */
export function resolveDateSpan(input: {
  startDate?: Date | null;
  dueDate?: Date | null;
}): TimelineSpan | null {
  const startRaw = input.startDate ?? input.dueDate;
  const endRaw = input.dueDate ?? input.startDate;
  if (!startRaw || !endRaw || !Number.isFinite(startRaw.getTime()) || !Number.isFinite(endRaw.getTime())) return null;
  const start = startOfUtcDay(startRaw);
  let end = startOfUtcDay(endRaw);
  if (end.getTime() < start.getTime()) {
    end = start;
  }
  const exclusive = addUtcDays(end, 1);
  return Number.isFinite(exclusive.getTime()) ? { start, end: exclusive } : null;
}

export function daysBetween(start: Date, end: Date): number {
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
}

/** One tick per day of the window `[windowStart, windowEnd)`: the end is exclusive, as in `percentInWindow`. */
export function buildDayTicks(windowStart: Date, windowEnd: Date): Date[] {
  const ticks: Date[] = [];
  let cursor = startOfUtcDay(windowStart);
  const end = startOfUtcDay(windowEnd);
  while (cursor.getTime() < end.getTime()) {
    ticks.push(cursor);
    cursor = addUtcDays(cursor, 1);
  }
  return ticks;
}

export function clampSpanToWindow(
  span: TimelineSpan,
  windowStart: Date,
  windowEnd: Date,
): TimelineSpan | null {
  const start = Math.max(span.start.getTime(), windowStart.getTime());
  const end = Math.min(span.end.getTime(), windowEnd.getTime());
  if (!(end > start)) return null;
  return { start: new Date(start), end: new Date(end) };
}

/** Offset from the window's start edge and width, in percent. `start` is the inline start: right in right-to-left layouts. */
export function percentInWindow(
  span: TimelineSpan,
  windowStart: Date,
  windowEnd: Date,
): { start: number; width: number } {
  const total = windowEnd.getTime() - windowStart.getTime();
  if (!(total > 0)) return { start: 0, width: 0 };
  const percent = (date: Date) => ((date.getTime() - windowStart.getTime()) / total) * 100;
  const clipped = clampSpanToWindow(span, windowStart, windowEnd);
  if (!clipped) return { start: span.start >= windowEnd ? 100 : 0, width: 0 };
  const start = percent(clipped.start);
  return { start, width: percent(clipped.end) - start };
}

/**
 * Longest path (by bar duration days) through a dependency DAG among `ids`.
 * Returns an empty set when there are no in-graph edges, or when the graph has a cycle.
 */
export function computeCriticalPathIds(
  ids: string[],
  durations: Record<string, number>,
  edges: Array<{ fromId: string; toId: string }>,
): Set<string> {
  if (ids.length === 0) return new Set();

  const idSet = new Set(ids);
  const successors = new Map<string, string[]>();
  const indegree = new Map<string, number>();

  for (const id of idSet) {
    successors.set(id, []);
    indegree.set(id, 0);
  }

  const connected = new Set<string>();
  for (const edge of edges) {
    const fromSuccessors = successors.get(edge.fromId);
    if (!fromSuccessors || !idSet.has(edge.toId)) continue;
    fromSuccessors.push(edge.toId);
    indegree.set(edge.toId, (indegree.get(edge.toId) || 0) + 1);
    connected.add(edge.fromId);
    connected.add(edge.toId);
  }

  // No dependencies → no critical path (do not paint the longest lone bar).
  if (connected.size === 0) return new Set();

  const duration = (id: string) => Number.isFinite(durations[id]) ? durations[id] : 1;
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const queue: string[] = [];

  for (const id of idSet) {
    dist.set(id, duration(id));
    prev.set(id, null);
    if ((indegree.get(id) || 0) === 0) queue.push(id);
  }

  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index];
    for (const next of successors.get(node) || []) {
      const candidate = (dist.get(node) || 0) + duration(next);
      if (candidate > (dist.get(next) || 0)) {
        dist.set(next, candidate);
        prev.set(next, node);
      }
      indegree.set(next, (indegree.get(next) || 1) - 1);
      if ((indegree.get(next) || 0) === 0) queue.push(next);
    }
  }

  // Cycle → refuse a path rather than return a partial / arbitrary chain.
  if (queue.length !== idSet.size) return new Set();

  let endId: string | null = null;
  let best = -1;
  for (const id of idSet) {
    if (!connected.has(id)) continue;
    const value = dist.get(id) || 0;
    if (value > best) {
      best = value;
      endId = id;
    }
  }

  const path = new Set<string>();
  let cursor = endId;
  while (cursor !== null) {
    path.add(cursor);
    cursor = prev.get(cursor) ?? null;
  }
  return path;
}

export function shiftSpanByDays(span: TimelineSpan, dayDelta: number): TimelineSpan {
  return {
    start: addUtcDays(span.start, dayDelta),
    end: addUtcDays(span.end, dayDelta),
  };
}

/** Inclusive due date (span end is exclusive paint end). */
export function spanToStartDue(span: TimelineSpan): { startDate: Date; dueDate: Date } {
  return {
    startDate: span.start,
    dueDate: addUtcDays(span.end, -1),
  };
}

export function defaultTimelineWindow(anchor = new Date()): { start: Date; end: Date } {
  const start = startOfUtcDay(addUtcDays(anchor, -7));
  const end = addUtcDays(start, 42); // 6 weeks
  return { start, end };
}
