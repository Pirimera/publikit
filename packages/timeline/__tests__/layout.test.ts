import { stackSpans } from '@ui-sdk/core';
import { describe, expect, it } from 'bun:test';
import {
  adjacentScale,
  buildRowLayouts,
  laneCountsFromStack,
  resolveDayWidth,
  shouldShowDayLabel,
  visibleRowLayouts,
} from '../src/layout';
import { startOfUtcDay } from '../src/math';

describe('laneCountsFromStack', () => {
  it('reads max lanes per track from stackSpans', () => {
    const spans = [
      { id: 'a', track: 'r1', start: 0, end: 5 },
      { id: 'b', track: 'r1', start: 2, end: 4 },
      { id: 'c', track: 'r2', start: 0, end: 2 },
    ];
    const stack = stackSpans(spans);
    const counts = laneCountsFromStack(spans, stack);
    expect(counts.get('r1')).toBe(2);
    expect(counts.get('r2')).toBe(1);
  });
});

describe('buildRowLayouts', () => {
  it('grows item rows that pack more than one lane', () => {
    const { layouts, totalHeight } = buildRowLayouts(
      [
        { id: 'g', kind: 'group', label: 'G' },
        { id: 'r1', kind: 'item', label: 'R' },
      ],
      new Map([['r1', 2]]),
      36,
      28,
    );
    expect(layouts[0]?.height).toBe(36);
    expect(layouts[1]?.height).toBe(56);
    expect(totalHeight).toBe(92);
  });
});

describe('visibleRowLayouts', () => {
  it('returns rows intersecting the viewport with overscan', () => {
    const { layouts } = buildRowLayouts(
      Array.from({ length: 20 }, (_, index) => ({ id: `r${index}`, kind: 'item' as const, label: `${index}` })),
      new Map(),
      40,
      28,
    );
    const visible = visibleRowLayouts(layouts, 200, 100, 48, 0);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((row) => {
      const top = 48 + row.top;
      return top < 300 && top + row.height > 200;
    })).toBe(true);
  });
});

describe('scale helpers', () => {
  it('steps zoom in and out along the ladder', () => {
    expect(adjacentScale('week', 'in')).toBe('day');
    expect(adjacentScale('week', 'out')).toBe('month');
    expect(adjacentScale('day', 'in')).toBeNull();
    expect(adjacentScale('month', 'out')).toBeNull();
  });

  it('resolves day width from scale presets', () => {
    expect(resolveDayWidth('day')).toBe(48);
    expect(resolveDayWidth('week', 30)).toBe(30);
  });

  it('thins month-scale day labels', () => {
    const monday = startOfUtcDay(new Date(Date.UTC(2026, 11, 7)));
    const tuesday = startOfUtcDay(new Date(Date.UTC(2026, 11, 8)));
    expect(shouldShowDayLabel('month', monday, 0)).toBe(true);
    expect(shouldShowDayLabel('month', tuesday, 0)).toBe(false);
    expect(shouldShowDayLabel('week', tuesday, 0)).toBe(true);
  });
});
