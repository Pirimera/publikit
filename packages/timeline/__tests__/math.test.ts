import { describe, expect, it } from 'bun:test';
import {
  addUtcDays,
  clampSpanToWindow,
  buildDayTicks,
  computeCriticalPathIds,
  daysBetween,
  defaultTimelineWindow,
  percentInWindow,
  resolveDateSpan,
  shiftSpanByDays,
  spanToStartDue,
  startOfUtcDay,
} from '../src/math';

describe('resolveDateSpan', () => {
  it('returns null without dates', () => {
    expect(resolveDateSpan({})).toBeNull();
  });

  it('expands a single due date to one day', () => {
    const due = new Date('2026-09-10T15:00:00Z');
    const span = resolveDateSpan({ dueDate: due });
    expect(span?.start.toISOString()).toBe('2026-09-10T00:00:00.000Z');
    expect(span?.end.toISOString()).toBe('2026-09-11T00:00:00.000Z');
  });
});

describe('critical path', () => {
  it('picks the longest duration path', () => {
    const path = computeCriticalPathIds(
      ['a', 'b', 'c'],
      { a: 2, b: 5, c: 1 },
      [
        { fromId: 'a', toId: 'b' },
        { fromId: 'b', toId: 'c' },
      ],
    );
    expect([...path].sort()).toEqual(['a', 'b', 'c']);
  });

  it('returns empty when there are no dependency edges', () => {
    const path = computeCriticalPathIds(
      ['a', 'b', 'c'],
      { a: 2, b: 5, c: 1 },
      [],
    );
    expect(path.size).toBe(0);
  });

  it('returns empty when edges only reference unknown ids', () => {
    const path = computeCriticalPathIds(
      ['a', 'b'],
      { a: 2, b: 5 },
      [{ fromId: 'x', toId: 'y' }],
    );
    expect(path.size).toBe(0);
  });

  it('returns empty when the dependency graph has a cycle', () => {
    const path = computeCriticalPathIds(
      ['a', 'b'],
      { a: 9, b: 1 },
      [
        { fromId: 'a', toId: 'b' },
        { fromId: 'b', toId: 'a' },
      ],
    );
    expect(path.size).toBe(0);
  });
});

describe('window helpers', () => {
  it('builds day ticks and percents', () => {
    const start = startOfUtcDay(new Date('2026-09-01T00:00:00Z'));
    const end = startOfUtcDay(new Date('2026-09-11T00:00:00Z'));
    expect(buildDayTicks(start, end)).toHaveLength(10);
    const pct = percentInWindow(
      { start: startOfUtcDay(new Date('2026-09-03T00:00:00Z')), end: startOfUtcDay(new Date('2026-09-05T00:00:00Z')) },
      start,
      end,
    );
    expect(pct.start).toBeCloseTo(20, 0);
    expect(pct.width).toBeCloseTo(20, 0);
  });

  it('round-trips span shift to start/due', () => {
    const span = resolveDateSpan({
      startDate: new Date('2026-09-01T00:00:00Z'),
      dueDate: new Date('2026-09-03T00:00:00Z'),
    });
    if (!span) throw new Error('expected a resolved span');
    expect(daysBetween(span.start, span.end)).toBe(3);
    const shifted = shiftSpanByDays(span, 2);
    const { startDate, dueDate } = spanToStartDue(shifted);
    expect(startDate.toISOString()).toBe('2026-09-03T00:00:00.000Z');
    expect(dueDate.toISOString()).toBe('2026-09-05T00:00:00.000Z');
  });

  it('defaults to a 6-week window', () => {
    const { start, end } = defaultTimelineWindow(new Date('2026-09-15T12:00:00Z'));
    expect(daysBetween(start, end)).toBe(42);
  });
});
describe('UTC boundaries', () => {
  it('keeps literal years below 100', () => {
    expect(startOfUtcDay(new Date('0099-12-31T23:55Z')).toISOString()).toBe('0099-12-31T00:00:00.000Z');
  });

  it('rejects malformed days before they reach formatters', () => {
    const day = new Date(0);
    const invalid = new Date(NaN);
    expect(resolveDateSpan({ startDate: invalid, dueDate: day })).toBeNull();
    expect(clampSpanToWindow({ start: day, end: invalid }, day, addUtcDays(day, 2))).toBeNull();
  });

  it('clips both ends without a minimum width spilling past the last day', () => {
    const day = (index: number) => addUtcDays(new Date(0), index);
    const position = (a: number, b: number) => percentInWindow({ start: day(a), end: day(b) }, day(0), day(400));
    expect(position(-10, 1)).toEqual({ start: 0, width: 0.25 });
    expect(position(399, 405)).toEqual({ start: 99.75, width: 0.25 });
    expect(position(400, 401)).toEqual({ start: 100, width: 0 });
  });

  it('keeps a longer independent job off the dependency chain', () => {
    const path = computeCriticalPathIds(['a', 'b', 'c'], { a: 1, b: 1, c: 50 }, [{ fromId: 'a', toId: 'b' }]);
    expect(path).toEqual(new Set(['a', 'b']));
  });
});
