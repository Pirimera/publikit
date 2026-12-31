import { clamp, fitLayout, layoutRows, MAX_ROWS, overlaps, sortLayout } from './geometry';
import { createLanes } from './lanes';
import type { GridLayoutBox, GridLayoutCompactor, GridLayoutEntry, GridLayoutValue } from './types';

type Place = { x: number; y: number };

export type GridLayoutChangeOptions = {
  cols: number;
  compactor: GridLayoutCompactor;
  /** Rows an item may reach. Defaults to no limit. */
  maxRows?: number;
};

/** Pushes every item clear of the ones above it, row by row, from the one that changed. */
function pushDown(items: GridLayoutEntry[], changed: GridLayoutEntry): void {
  const taken = createLanes('y');
  for (const item of items) if (item === changed || item.static) taken.add(item);
  for (const item of sortLayout(items)) {
    if (item === changed || item.static) continue;
    for (let past; (past = taken.look(item).past) !== null; ) item.y = past;
    taken.add(item);
  }
}

/**
 * Makes room along the axis items close up in. An item in the way first tries
 * the free space right before the moved one, which is how two items swap.
 * Else it steps one cell on, behind the moved one, and closing up does the rest.
 */
function makeRoom(items: GridLayoutEntry[], moved: GridLayoutEntry, to: Place, type: 'vertical' | 'horizontal') {
  const done = new Set<GridLayoutEntry>();
  const horizontal = type === 'horizontal';

  const place = (item: GridLayoutEntry, x: number, y: number, direct: boolean) => {
    if (item.static || (item.x === x && item.y === y)) return;
    const back = horizontal ? item.x >= x : item.y >= y;
    item.x = x;
    item.y = y;
    done.add(item);
    // Everyone in the way now, before the first of them moves.
    const order = sortLayout(items.filter((entry) => entry !== item && overlaps(entry, item)), type);
    if (back) order.reverse();
    for (const other of order) {
      if (done.has(other)) continue;
      // A static item stays, so the one that ran into it gives way.
      if (other.static) giveWay(item, other, direct);
      else giveWay(other, item, direct);
    }
  };

  const giveWay = (item: GridLayoutEntry, to: GridLayoutEntry, direct: boolean) => {
    if (direct) {
      const before: GridLayoutBox = horizontal
        ? { ...item, x: Math.max(0, to.x - item.w) }
        : { ...item, y: Math.max(0, to.y - item.h) };
      const hits = items.filter((other) => overlaps(other, before));
      if (hits.length === 0) return place(item, before.x, before.y, false);
      // Along a row the moved one takes the place of the item it was put on.
      if (horizontal && to.x > item.x && hits.some((hit) => hit.x + hit.w > to.x)) {
        return place(to, item.x, to.y, false);
      }
    }
    place(item, horizontal ? item.x + 1 : item.x, horizontal ? item.y : item.y + 1, false);
  };

  place(moved, to.x, to.y, true);
}

/** The layout with an item in a new box, or `null` when the grid has no room for it there. */
export function changeItem(
  layout: GridLayoutValue,
  key: string,
  box: GridLayoutBox,
  { cols, compactor, maxRows = Infinity }: GridLayoutChangeOptions,
): GridLayoutValue | null {
  const items = layout.map((item) => ({ ...item }));
  const item = items.find((entry) => entry.i === key);
  if (!item) return layout;
  const rows = Math.min(maxRows, MAX_ROWS);
  const w = clamp(box.w, 1, cols);
  const h = clamp(box.h, 1, rows);
  const to = { x: clamp(box.x, 0, cols - w), y: clamp(box.y, 0, rows - h), w, h };
  if (item.x === to.x && item.y === to.y && item.w === w && item.h === h) return layout;

  if (!compactor.allowOverlap) {
    if (compactor.preventCollision && items.some((other) => other !== item && overlaps(other, to))) return null;
    item.w = w;
    item.h = h;
    if (compactor.type === null) {
      Object.assign(item, to);
      // A static item keeps its cells: what lands on one goes below it.
      for (let hit; (hit = items.find((other) => other.static && other !== item && overlaps(other, item))); ) {
        item.y = hit.y + hit.h;
      }
      pushDown(items, item);
    } else if (compactor.type === 'wrap') {
      // Only the order counts. On another item's cell, half a cell says which side of it.
      const forward = to.y > item.y || (to.y === item.y && to.x > item.x);
      item.x = to.x + (forward ? 0.5 : -0.5);
      item.y = to.y;
    } else {
      makeRoom(items, item, to, compactor.type);
    }
  } else {
    Object.assign(item, to);
  }
  const next = compactor.compact(items, cols);
  // No room under the last row: the change is refused, not squeezed in.
  return next.some((entry) => !entry.static && entry.y + entry.h > rows) ? null : keep(layout, next);
}

/** The new layout, with the items that didn't change as the objects they were. */
function keep(before: GridLayoutValue, after: GridLayoutValue): GridLayoutValue {
  let changed = false;
  const next = after.map((item, index) => {
    const old = before[index];
    if (old?.i === item.i && old.x === item.x && old.y === item.y && old.w === item.w && old.h === item.h) return old;
    changed = true;
    return item;
  });
  return changed ? next : before;
}

/**
 * The layout with an item moved to a cell, the others out of its way and
 * everything closed up. Returns the same layout when nothing moves.
 */
export function moveItem(
  layout: GridLayoutValue,
  key: string,
  to: Place,
  options: GridLayoutChangeOptions,
): GridLayoutValue {
  const item = layout.find((entry) => entry.i === key);
  return (item && changeItem(layout, key, { w: item.w, h: item.h, ...to }, options)) ?? layout;
}

/** The layout with an item resized, and moved when `x` or `y` say so. The others make room. */
export function resizeItem(
  layout: GridLayoutValue,
  key: string,
  to: { w: number; h: number; x?: number; y?: number },
  options: GridLayoutChangeOptions,
): GridLayoutValue {
  const item = layout.find((entry) => entry.i === key);
  return (item && changeItem(layout, key, { x: to.x ?? item.x, y: to.y ?? item.y, w: to.w, h: to.h }, options)) ?? layout;
}

/** Static items don't make room, so one that lies on another goes below it, as in a grid with fewer columns. */
function partStatics(layout: GridLayoutValue): GridLayoutValue {
  const taken = createLanes('y');
  let changed = false;
  const next = layout.map((item) => {
    if (!item.static) return item;
    const to = { ...item };
    for (let past; (past = taken.look(to).past) !== null; ) to.y = past;
    taken.add(to);
    if (to.y === item.y) return item;
    changed = true;
    return to;
  });
  return changed ? next : layout;
}

/** The layout as the grid shows it: every item inside the grid and closed up. */
export function arrangeLayout(
  layout: GridLayoutValue,
  { cols, compactor, maxRows }: GridLayoutChangeOptions,
): GridLayoutValue {
  const fitted = fitLayout(layout, cols, maxRows);
  return keep(layout, compactor.compact(compactor.allowOverlap ? fitted : partStatics(fitted), cols));
}

/**
 * The layout with a new item in the first free place, reading row by row. An
 * item with an `x` and a `y` goes there, and pushes what is in its way.
 */
export function addItem(
  layout: GridLayoutValue,
  item: Omit<GridLayoutEntry, 'x' | 'y'> & Partial<Place>,
  options: GridLayoutChangeOptions,
): GridLayoutValue {
  if (layout.some((entry) => entry.i === item.i)) return layout;
  const [size] = fitLayout([{ ...item, x: 0, y: 0 }], options.cols, options.maxRows);
  const free = { ...size };
  while (layout.some((other) => overlaps(other, free))) {
    free.x += 1;
    if (free.x + free.w > options.cols) {
      free.x = 0;
      free.y += 1;
    }
  }
  const added = arrangeLayout([...layout, free], options);
  return item.x === undefined || item.y === undefined
    ? added
    : moveItem(added, item.i, { x: item.x, y: item.y }, options);
}

/**
 * The layout with an item from elsewhere in a box, the others out of its way.
 * `null` when the grid has no room for it there.
 */
export function placeItem(
  layout: GridLayoutValue,
  item: GridLayoutEntry,
  options: GridLayoutChangeOptions,
): GridLayoutValue | null {
  // Below everything first, so it pushes the others like an item that moves up from there.
  const below = [...layout, { ...item, y: Math.max(item.y, layoutRows(layout)) }];
  const moved = changeItem(below, item.i, item, options);
  // An item that was to go below everything didn't move, so nothing closed up yet.
  return moved && arrangeLayout(moved, options);
}

/** The layout without an item, closed up. */
export function removeItem(layout: GridLayoutValue, key: string, options: GridLayoutChangeOptions): GridLayoutValue {
  const rest = layout.filter((item) => item.i !== key);
  return rest.length === layout.length ? layout : arrangeLayout(rest, options);
}
