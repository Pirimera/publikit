import { describe, expect, it } from 'bun:test';
import {
  addItem,
  arrangeLayout,
  aspectRatio,
  breakpointAt,
  cellsToPixels,
  containerBounds,
  fitLayout,
  freeCompactor,
  horizontalCompactor,
  DEFAULT_GRID_LAYOUT_BREAKPOINTS,
  layoutAt,
  layoutRows,
  mapLayouts,
  maxSize,
  minSize,
  moveItem,
  overlapCompactor,
  overlaps,
  pixelsToCells,
  readingOrder,
  removeItem,
  resizeItem,
  snapToCells,
  verticalCompactor,
  wrapCompactor,
  type GridLayoutEntry,
  type GridLayoutMetrics,
  type GridLayoutValue,
} from '../src/core';
import { limitPosition, limitSize } from '../src/core/constraints';
import golden from './fixtures/react-grid-layout-3.1.0.json';

const compactors = { vertical: verticalCompactor, horizontal: horizontalCompactor, wrap: wrapCompactor };
type Kind = keyof typeof compactors;

/** `a:0,0,2,1 b*:2,0,1,1`: key, a star for static, then x, y, w and h. */
function read(text: string): GridLayoutEntry[] {
  return text.split(' ').map((part) => {
    const [name, box] = part.split(':');
    const [x, y, w, h] = box.split(',').map(Number);
    return { i: name.replace('*', ''), x, y, w, h, ...(name.endsWith('*') ? { static: true } : {}) };
  });
}
const write = (layout: GridLayoutValue) =>
  layout.map((item) => `${item.i}${item.static ? '*' : ''}:${item.x},${item.y},${item.w},${item.h}`).join(' ');

function expectSound(layout: GridLayoutValue, cols: number) {
  layout.forEach((item, index) => {
    expect(item.x >= 0 && item.y >= 0 && item.x + item.w <= cols, write(layout)).toBe(true);
    for (const other of layout.slice(index + 1)) expect(overlaps(item, other), write(layout)).toBe(false);
  });
}

describe('the rules react-grid-layout users know', () => {
  it('closes saved layouts up the same way', () => {
    for (const { type, cols, from, to } of golden.compact) {
      expect(write(arrangeLayout(read(from), { cols, compactor: compactors[type as Kind] })), from).toBe(to);
    }
  });

  it('moves items the same way', () => {
    for (const { type, cols, from, item, x, y, to } of golden.move) {
      const moved = moveItem(read(from), item, { x, y }, { cols, compactor: compactors[type as Kind] });
      expect(write(moved), `${from} | ${item} to ${x},${y}`).toBe(to);
    }
  });
});

describe('breakpoints', () => {
  const breakpoints = { lg: 1200, md: 900, sm: 0 };
  const cols = { lg: 4, md: 3, sm: 2 };
  const lg = read('a:0,0,2,1 b:2,0,2,1 c:0,1,4,1');

  it('makes the layout of a narrower grid the way react-grid-layout does', () => {
    for (const { type, cols, from, to } of golden.narrow) {
      const layout = layoutAt({ lg: read(from) }, 'sm', { breakpoints, cols, compactor: compactors[type as Kind] });
      expect(write(layout), from).toBe(to);
    }
  });

  it('starts one pixel past its width', () => {
    const at = (width: number) => breakpointAt(width, DEFAULT_GRID_LAYOUT_BREAKPOINTS);
    expect([0, 480, 481, 768, 996.5, 1200, 1201, Infinity].map(at)).toEqual(['xxs', 'xxs', 'xs', 'xs', 'md', 'md', 'lg', 'lg']);
    // The narrowest one has nothing below it, whatever its number is.
    expect(breakpointAt(100, { big: 900, small: 300 })).toBe('small');
  });

  it('takes a missing layout from the next wider one, then from the next narrower', () => {
    const md = read('a:0,0,1,1 b:1,0,1,1');
    const sm = read('b:0,0,1,1 a:1,0,1,1');
    const show = (layouts: Parameters<typeof layoutAt<'lg' | 'md' | 'sm'>>[0], name: 'lg' | 'md' | 'sm') =>
      write(layoutAt(layouts, name, { breakpoints, cols }));
    expect(show({ lg, md }, 'sm')).toBe(write(md));
    expect(show({ lg }, 'sm')).toBe('a:0,0,2,1 b:0,1,2,1 c:0,2,2,1');
    expect(show({ md, sm }, 'lg')).toBe(write(md));
    expect(show({ sm }, 'lg')).toBe(write(sm));
    expect(show({ lg, sm }, 'md')).toBe('a:0,0,2,1 b:1,1,2,1 c:0,2,3,1');
    expect(show({}, 'lg')).toBe('');
    expect(layoutAt({ lg, md }, 'lg', { breakpoints, cols })).toBe(lg);
  });

  it('never leaves items over each other, static or not, whatever closes them up', () => {
    let seed = 9;
    const random = (n: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    for (let run = 0; run < 400; run++) {
      const wide: GridLayoutEntry[] = [];
      for (let tries = 0; wide.length < 8 && tries < 60; tries++) {
        const item = {
          i: String(tries),
          x: random(9),
          y: random(6),
          w: 1 + random(4),
          h: 1 + random(2),
          static: run % 2 === 0 && random(4) === 0,
        };
        if (!wide.some((other) => overlaps(other, item))) wide.push(item);
      }
      for (const compactor of [...Object.values(compactors), freeCompactor]) {
        const layout = layoutAt({ lg: wide }, 'sm', { breakpoints, cols: 3, compactor });
        expectSound(layout, 3);
        expect(layout).toHaveLength(wide.length);
      }
    }
  });

  it('puts what was side by side in reading order, not in the order it was saved', () => {
    const swapped = read('a:2,0,2,1 b:0,0,2,1 c:0,1,4,1');
    expect(write(layoutAt({ lg: swapped }, 'sm', { breakpoints, cols }))).toBe('b:0,0,2,1 a:0,1,2,1 c:0,2,2,1');
    const pinned = read('a*:2,0,2,1 b*:0,0,2,1 c:0,1,4,1');
    expect(write(layoutAt({ lg: pinned }, 'sm', { breakpoints, cols }))).toBe('b*:0,0,2,1 a*:0,1,2,1 c:0,2,2,1');
  });

  it('changes every layout there is with one call', () => {
    const next = mapLayouts({ lg, sm: read('a:0,0,2,1') }, (layout, name) =>
      addItem(layout, { i: 'n', w: 3, h: 1 }, { cols: cols[name], compactor: verticalCompactor }),
    );
    expect(Object.keys(next)).toEqual(['lg', 'sm']);
    expect(write(next.lg ?? [])).toBe('a:0,0,2,1 b:2,0,2,1 c:0,1,4,1 n:0,2,3,1');
    expect(write(next.sm ?? [])).toBe('a:0,0,2,1 n:0,1,2,1');
  });
});

describe('every change', () => {
  it('keeps items inside the grid and off each other, and static ones in place', () => {
    let seed = 3;
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed >> 8) % n;
    };
    for (let run = 0; run < 600; run++) {
      const cols = 3 + random(10);
      const compactor = [verticalCompactor, horizontalCompactor, wrapCompactor, freeCompactor][run % 4];
      let layout: GridLayoutValue = [];
      for (let n = 0; n < 7; n++) {
        const w = 1 + random(Math.min(4, cols));
        const item = { i: `${n}`, x: random(cols - w + 1), y: random(8), w, h: 1 + random(3), static: random(6) === 0 };
        if (!layout.some((other) => overlaps(other, item))) layout = [...layout, item];
      }
      layout = arrangeLayout(layout, { cols, compactor });
      const saved = structuredClone(layout);
      const pinned = write(layout.filter((item) => item.static));
      const item = layout[random(layout.length)];
      if (item.static) continue;
      const moved = moveItem(layout, item.i, { x: random(cols), y: random(12) }, { cols, compactor });
      const resized = resizeItem(moved, item.i, { w: 1 + random(cols), h: 1 + random(5) }, { cols, compactor });
      for (const next of [moved, resized]) {
        expectSound(next, cols);
        expect(write(next.filter((entry) => entry.static))).toBe(pinned);
        expect(next.map((entry) => entry.i)).toEqual(saved.map((entry) => entry.i));
      }
      expect(layout).toEqual(saved);
    }
  });

  it('stops an item in front of a static one', () => {
    const down = moveItem(read('a:0,0,3,2 b*:1,2,2,2'), 'a', { x: 1, y: 2 }, { cols: 4, compactor: verticalCompactor });
    expect(write(down)).toBe('a:1,0,3,2 b*:1,2,2,2');
    const across = moveItem(read('a:0,2,1,1 b*:2,0,1,1 c:3,0,1,1'), 'a', { x: 2, y: 0 }, { cols: 4, compactor: horizontalCompactor });
    expect(write(across)).toBe('a:0,0,1,1 b*:2,0,1,1 c:3,0,1,1');
  });

  it('returns the same layout when nothing moves, and the same objects for items that stay', () => {
    const layout = read('a:0,0,2,1 b:2,0,2,1 c:0,1,2,1');
    const options = { cols: 4, compactor: verticalCompactor };
    expect(moveItem(layout, 'a', { x: 0, y: 0 }, options)).toBe(layout);
    expect(moveItem(layout, 'missing', { x: 1, y: 0 }, options)).toBe(layout);
    expect(arrangeLayout(layout, options)).toBe(layout);
    const next = moveItem(layout, 'c', { x: 2, y: 1 }, options);
    expect(next[0]).toBe(layout[0]);
    expect(write(next)).toBe('a:0,0,2,1 b:2,0,2,1 c:2,1,2,1');
  });

  it('keeps the fields it does not know', () => {
    const layout = [{ i: 'a', x: 0, y: 0, w: 1, h: 1, minW: 1, color: 'red' }];
    expect(moveItem(layout, 'a', { x: 2, y: 0 }, { cols: 4, compactor: verticalCompactor })[0]).toEqual({
      ...layout[0],
      x: 2,
    });
  });
});

describe('compactors', () => {
  it('free leaves gaps and pushes what is in the way down, without stacking', () => {
    const layout = read('a:0,0,1,1 b:1,0,1,1 c:0,1,2,2');
    const next = moveItem(layout, 'a', { x: 1, y: 0 }, { cols: 4, compactor: freeCompactor });
    expect(write(next)).toBe('a:1,0,1,1 b:1,1,1,1 c:0,2,2,2');
    expect(write(moveItem(layout, 'c', { x: 0, y: 6 }, { cols: 4, compactor: freeCompactor }))).toBe(
      'a:0,0,1,1 b:1,0,1,1 c:0,6,2,2',
    );
  });

  it('overlap lets items lie over each other', () => {
    const next = moveItem(read('a:0,0,2,2 b:2,0,2,2'), 'a', { x: 1, y: 0 }, { cols: 4, compactor: overlapCompactor });
    expect(write(next)).toBe('a:1,0,2,2 b:2,0,2,2');
  });

  it('preventCollision refuses a taken cell and a size that reaches one', () => {
    const options = { cols: 4, compactor: { ...freeCompactor, preventCollision: true } };
    const layout = read('a:0,0,1,1 b:2,0,1,1');
    expect(moveItem(layout, 'a', { x: 2, y: 0 }, options)).toBe(layout);
    expect(resizeItem(layout, 'a', { w: 3, h: 1 }, options)).toBe(layout);
    expect(write(moveItem(layout, 'a', { x: 1, y: 0 }, options))).toBe('a:1,0,1,1 b:2,0,1,1');
  });

  it('wrap changes the order when an item lands on another, both ways', () => {
    const options = { cols: 3, compactor: wrapCompactor };
    const layout = read('a:0,0,1,1 b:1,0,1,1 c:2,0,1,1 d:0,1,1,1');
    expect(readingOrder(moveItem(layout, 'a', { x: 1, y: 0 }, options))).toEqual(['b', 'a', 'c', 'd']);
    expect(readingOrder(moveItem(layout, 'd', { x: 1, y: 0 }, options))).toEqual(['a', 'd', 'b', 'c']);
  });
});

describe('sizes and limits', () => {
  it('makes room for a growing item and moves the start for a w or n edge', () => {
    const options = { cols: 4, compactor: verticalCompactor };
    const layout = read('a:0,0,2,1 b:2,0,2,1 c:0,1,2,1');
    expect(write(resizeItem(layout, 'a', { w: 3, h: 1 }, options))).toBe('a:0,0,3,1 b:2,1,2,1 c:0,1,2,1');
    expect(write(resizeItem(layout, 'b', { w: 3, h: 1, x: 1 }, options))).toBe('a:0,1,2,1 b:1,0,3,1 c:0,2,2,1');
  });

  it('refuses a change that needs rows past the last one', () => {
    const options = { cols: 2, maxRows: 2, compactor: verticalCompactor };
    const layout = read('a:0,0,2,1 b:0,1,2,1');
    expect(resizeItem(layout, 'a', { w: 2, h: 2 }, options)).toBe(layout);
    expect(write(moveItem(layout, 'a', { x: 0, y: 1 }, options))).toBe('a:0,1,2,1 b:0,0,2,1');
  });

  it('puts bad saved data inside the grid and keeps the first of a repeated key', () => {
    const bad = [
      { i: 'a', x: 9, y: -3, w: 40, h: 0 },
      { i: 'b', x: Number.NaN, y: Infinity, w: 1.4, h: 1 },
      { i: 'a', x: 0, y: 0, w: 1, h: 1 },
    ];
    expect(fitLayout(bad, 4, 6)).toEqual([
      { i: 'a', x: 0, y: 0, w: 4, h: 1 },
      { i: 'b', x: 0, y: 5, w: 1, h: 1 },
    ]);
    expect(layoutRows(arrangeLayout(bad, { cols: 4, compactor: verticalCompactor }))).toBe(2);
  });

  it('adds in the first free place or where asked, and closes up after removing', () => {
    const options = { cols: 4, compactor: verticalCompactor };
    const layout = read('a:0,0,2,1 b:0,1,4,1');
    const added = addItem(layout, { i: 'c', w: 2, h: 1 }, options);
    expect(write(added)).toBe('a:0,0,2,1 b:0,1,4,1 c:2,0,2,1');
    expect(write(addItem(layout, { i: 'c', w: 2, h: 1, x: 0, y: 0 }, options))).toBe('a:0,1,2,1 b:0,2,4,1 c:0,0,2,1');
    expect(addItem(added, { i: 'c', w: 1, h: 1 }, options)).toBe(added);
    expect(write(removeItem(layout, 'a', options))).toBe('b:0,0,4,1');
  });

  const metrics: GridLayoutMetrics = { cols: 4, maxRows: Infinity, rowHeight: 90, gap: [10, 10], width: 390, height: 290, layout: [] };
  const item = { i: 'a', x: 1, y: 1, w: 1, h: 1, minW: 1, maxW: 2 };

  it('holds an item to its own sizes and the grid edges', () => {
    expect(limitSize(item, 'se', { w: 9, h: 3 }, [], metrics)).toEqual({ x: 1, y: 1, w: 2, h: 3 });
    expect(limitSize(item, 'nw', { w: 9, h: 9 }, [], metrics)).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    expect(limitPosition(item, { x: 9, y: -4 }, [], metrics)).toEqual({ x: 3, y: 0 });
  });

  it('turns cells into pixels and back to the nearest cells', () => {
    const box = { x: 1, y: 2, w: 2, h: 1 };
    expect(cellsToPixels(box, metrics)).toEqual({ x: 100, y: 200, width: 190, height: 90 });
    expect(pixelsToCells({ x: 130, y: 160, width: 145, height: 60 }, metrics)).toEqual(box);
    expect(pixelsToCells({ x: 900, y: -80, width: 900, height: 0 }, metrics)).toEqual({ x: 0, y: 0, w: 4, h: 1 });
  });

  it('applies constraints on top', () => {
    const free = { i: 'a', x: 0, y: 0, w: 1, h: 1 };
    expect(limitSize(free, 'se', { w: 4, h: 1 }, [aspectRatio(2)], metrics)).toMatchObject({ w: 4, h: 2 });
    expect(limitSize(free, 's', { w: 1, h: 2 }, [aspectRatio(2)], metrics)).toMatchObject({ w: 4, h: 2 });
    expect(limitSize(free, 'se', { w: 1, h: 9 }, [minSize(2, 1), maxSize(3, 4)], metrics)).toMatchObject({ w: 2, h: 4 });
    expect(limitPosition(free, { x: 3, y: 3 }, [snapToCells(2)], metrics)).toEqual({ x: 3, y: 4 });
    expect(limitPosition(free, { x: 0, y: 9 }, [containerBounds], metrics)).toEqual({ x: 0, y: 2 });
    expect(limitPosition({ ...free, isBounded: true }, { x: 0, y: 9 }, [], metrics)).toEqual({ x: 0, y: 2 });
  });
});
