import { describe, expect, it } from 'bun:test';
import { adjacentBarId, interactiveBarOrder } from '../src/focus';
import { addUtcDays, startOfUtcDay } from '../src/math';
import { windowPanDelta } from '../src/windowPan';
import type { TimelineBar } from '../src/types';

const DAY = startOfUtcDay(new Date(Date.UTC(2026, 11, 1)));

function bar(id: string, rowId: string, from: number, extra: Partial<TimelineBar> = {}): TimelineBar {
  return {
    id,
    rowId,
    span: { start: addUtcDays(DAY, from), end: addUtcDays(DAY, from + 2) },
    label: id,
    ...extra,
  };
}

describe('interactiveBarOrder', () => {
  it('orders by visible row then start day', () => {
    const order = interactiveBarOrder(
      [bar('b', 'r2', 0), bar('a', 'r1', 2), bar('c', 'r1', 0)],
      ['r1', 'r2'],
      { canDrag: true, canClick: false },
    );
    expect(order).toEqual(['c', 'a', 'b']);
  });

  it('skips locked non-clickable bars when only drag is enabled', () => {
    const order = interactiveBarOrder(
      [bar('locked', 'r1', 0, { draggable: false }), bar('open', 'r1', 1)],
      ['r1'],
      { canDrag: true, canClick: false },
    );
    expect(order).toEqual(['open']);
  });
});

describe('adjacentBarId', () => {
  it('walks the order', () => {
    expect(adjacentBarId(['a', 'b', 'c'], 'b', 'after')).toBe('c');
    expect(adjacentBarId(['a', 'b', 'c'], 'a', 'before')).toBeNull();
  });
});

describe('windowPanDelta', () => {
  it('pans when the pointer is against a scroll end', () => {
    const viewport = {
      scrollLeft: 0,
      scrollWidth: 1000,
      clientWidth: 400,
      getBoundingClientRect: () => ({ left: 100, right: 500, top: 0, bottom: 200, width: 400, height: 200, x: 100, y: 0, toJSON: () => ({}) }),
    };
    expect(windowPanDelta({ clientX: 110, viewport })).toBe(-1);
    expect(windowPanDelta({
      clientX: 490,
      viewport: { ...viewport, scrollLeft: 600 },
    })).toBe(1);
    expect(windowPanDelta({ clientX: 300, viewport })).toBe(0);
  });
});
it('pans RTL toward earlier days at the right edge and later days at negative max scroll', () => {
  const pan = (scrollLeft: number, clientX: number) => windowPanDelta({
    clientX, rtl: true,
    viewport: {
      scrollLeft, scrollWidth: 1000, clientWidth: 400,
      getBoundingClientRect: () => new DOMRect(0, 0, 400, 200),
    },
  });
  expect(pan(0, 395)).toBe(-1);
  expect(pan(-600, 5)).toBe(1);
  expect(pan(-300, 5)).toBe(0);
  expect(pan(-300, 395)).toBe(0);
});
