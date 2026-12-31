import { overlaps, sortLayout } from './geometry';
import { createLanes } from './lanes';
import type { GridLayoutCompactor, GridLayoutEntry, GridLayoutValue } from './types';

/**
 * Closes items up along one axis, first to last. Each goes back until another
 * is in its way, or forward past the ones it already lies on. Static items
 * are in place before the rest.
 */
function closeUp(layout: GridLayoutValue, axis: 'x' | 'y', cols: number): GridLayoutValue {
  const taken = createLanes(axis);
  for (const item of layout) if (item.static) taken.add(item);
  const result = new Map<string, GridLayoutEntry>();
  const queue = sortLayout(layout, axis === 'y' ? 'vertical' : 'horizontal').map((item) => ({ ...item }));

  /** Moves an item down, and the later ones it lies on behind it, so a pile keeps its order. */
  const pushDown = (index: number, y: number) => {
    const item = queue[index];
    item.y += 1;
    for (let next = index + 1; next < queue.length; next++) {
      if (!queue[next].static && overlaps(item, queue[next])) pushDown(next, y + item.h);
    }
    item.y = y;
  };

  queue.forEach((next, index) => {
    if (next.static) return;
    const settle = () => {
      const { past, back } = taken.look(next);
      if (past === null) next[axis] = back;
      for (let more = past; more !== null; more = taken.look(next).past) {
        if (axis === 'y') pushDown(index, more);
        else next.x = more;
      }
    };
    settle();
    // Past the last column a row is full: go on in the next one that has room.
    while (axis === 'x' && next.x + next.w > cols) {
      next.x = Math.max(0, cols - next.w);
      next.y += 1;
      settle();
    }
    taken.add(next);
    result.set(next.i, next);
  });
  return layout.map((item) => {
    const next = result.get(item.i);
    return !next || (next.x === item.x && next.y === item.y) ? item : next;
  });
}
/** Lays items out one after another like words, in reading order, around the static ones. */
function flow(layout: GridLayoutValue, cols: number): GridLayoutValue {
  const taken = createLanes('x');
  for (const item of layout) if (item.static) taken.add(item);
  const result = new Map<string, GridLayoutEntry>();
  let x = 0;
  let y = 0;
  for (const item of sortLayout(layout)) {
    if (item.static) continue;
    const next = { ...item, x, y };
    for (;;) {
      if (next.x > 0 && next.x + next.w > cols) {
        next.x = 0;
        next.y += 1;
      }
      const { past } = taken.look(next);
      if (past === null) break;
      next.x = past;
    }
    taken.add(next);
    result.set(next.i, next.x === item.x && next.y === item.y ? item : next);
    x = next.x + next.w;
    y = next.y;
  }
  return layout.map((item) => result.get(item.i) ?? item);
}

/** Moves only the items that lie on another down past it, for a layout from a wider grid. */
function partItems(layout: GridLayoutValue): GridLayoutValue {
  const taken = createLanes('y');
  for (const item of layout) if (item.static) taken.add(item);
  const result = new Map<string, GridLayoutEntry>();
  for (const item of sortLayout(layout)) {
    if (item.static) continue;
    const next = { ...item };
    for (let past; (past = taken.look(next).past) !== null; ) next.y = past;
    taken.add(next);
    if (next.y !== item.y) result.set(item.i, next);
  }
  return result.size === 0 ? layout : layout.map((item) => result.get(item.i) ?? item);
}

/** Items move up into free rows. The default. */
export const verticalCompactor: GridLayoutCompactor = {
  type: 'vertical',
  compact: (layout, cols) => closeUp(layout, 'y', cols),
};

/** Items move to the start of the row, and on to the next one when it is full. */
export const horizontalCompactor: GridLayoutCompactor = {
  type: 'horizontal',
  compact: (layout, cols) => closeUp(layout, 'x', cols),
};

/** Items follow each other like words in a paragraph. Moving one changes the order. */
export const wrapCompactor: GridLayoutCompactor = { type: 'wrap', compact: flow };

/** Items stay where they are put. One that lands on others pushes them down. */
export const freeCompactor: GridLayoutCompactor = { type: null, compact: partItems };

/** Items stay where they are put, over each other too. */
export const overlapCompactor: GridLayoutCompactor = { type: null, allowOverlap: true, compact: (layout) => layout };
