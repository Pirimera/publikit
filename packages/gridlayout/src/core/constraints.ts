import { clamp, MAX_ROWS } from './geometry';
import { cellsToPixels, pixelsToCells } from './pixels';
import type {
  GridLayoutAxis,
  GridLayoutBox,
  GridLayoutConstraint,
  GridLayoutEntry,
  GridLayoutMetrics,
} from './types';


/**
 * Keeps an item's width over its height near `ratio` in pixels, like `16 / 9`,
 * as close as whole cells allow. Has no effect before the grid is measured.
 */
export function aspectRatio(ratio: number): GridLayoutConstraint {
  return {
    size: (item, to, axis, metrics) => {
      if (!(metrics.width > 0)) return to;
      const size = cellsToPixels({ x: item.x, y: item.y, ...to }, metrics);
      return axis === 'n' || axis === 's'
        ? { w: pixelsToCells({ ...size, width: size.height * ratio }, metrics).w, h: to.h }
        : { w: to.w, h: pixelsToCells({ ...size, height: size.width / ratio }, metrics).h };
    },
  };
}

/** Moves items in steps of more than one cell. */
export function snapToCells(x: number, y: number = x): GridLayoutConstraint {
  return { position: (_item, to) => ({ x: Math.round(to.x / x) * x, y: Math.round(to.y / y) * y }) };
}

/** The smallest any item gets. */
export function minSize(w: number, h: number): GridLayoutConstraint {
  return { size: (_item, to) => ({ w: Math.max(w, to.w), h: Math.max(h, to.h) }) };
}

/** The largest any item gets. */
export function maxSize(w: number, h: number): GridLayoutConstraint {
  return { size: (_item, to) => ({ w: Math.min(w, to.w), h: Math.min(h, to.h) }) };
}

/** Keeps items in the rows the grid has room for now, for a grid with a height of its own. */
export const containerBounds: GridLayoutConstraint = {
  position: (item, to, metrics) => ({ x: to.x, y: Math.min(to.y, Math.max(0, visibleRows(metrics) - item.h)) }),
  size: (item, to, axis, metrics) => ({
    w: to.w,
    h: axis.includes('s') ? Math.min(to.h, Math.max(1, visibleRows(metrics) - item.y)) : to.h,
  }),
};

function visibleRows({ height, rowHeight, gap }: GridLayoutMetrics): number {
  return height > 0 ? Math.max(1, Math.floor((height + gap[1]) / (rowHeight + gap[1]))) : Infinity;
}

const constraintsFor = (item: GridLayoutEntry, constraints: readonly GridLayoutConstraint[]) =>
  item.isBounded ? [...constraints, containerBounds] : constraints;

/** The cell nearest to `to` that the grid and the constraints allow. */
export function limitPosition(
  item: GridLayoutEntry,
  to: { x: number; y: number },
  constraints: readonly GridLayoutConstraint[],
  metrics: GridLayoutMetrics,
): { x: number; y: number } {
  const inside = ({ x, y }: { x: number; y: number }) => ({
    x: clamp(Math.round(x), 0, metrics.cols - item.w),
    y: clamp(Math.round(y), 0, Math.max(0, Math.min(metrics.maxRows, MAX_ROWS) - item.h)),
  });
  return constraintsFor(item, constraints).reduce(
    (at, { position }) => (position ? inside(position(item, at, metrics)) : at),
    inside(to),
  );
}

/** The smallest and largest an item gets when `axis` is dragged. The other edge stays in place. */
export function sizeRange(item: GridLayoutEntry, axis: GridLayoutAxis, { cols, maxRows }: GridLayoutMetrics) {
  const roomX = axis.includes('w') ? item.x + item.w : cols - item.x;
  const roomY = axis.includes('n') ? item.y + item.h : Math.min(maxRows, MAX_ROWS) - item.y;
  const maxW = Math.max(1, Math.min(roomX, item.maxW ?? Infinity));
  const maxH = Math.max(1, Math.min(roomY, item.maxH ?? Infinity));
  return {
    minW: clamp(item.minW ?? 1, 1, maxW),
    maxW,
    minH: clamp(item.minH ?? 1, 1, maxH),
    maxH,
  };
}

/** The box an item gets when `axis` is dragged until it is `to` big, within every limit. */
export function limitSize(
  item: GridLayoutEntry,
  axis: GridLayoutAxis,
  to: { w: number; h: number },
  constraints: readonly GridLayoutConstraint[],
  metrics: GridLayoutMetrics,
): GridLayoutBox {
  const range = sizeRange(item, axis, metrics);
  const inside = ({ w, h }: { w: number; h: number }) => ({
    w: clamp(Math.round(w), range.minW, range.maxW),
    h: clamp(Math.round(h), range.minH, range.maxH),
  });
  const { w, h } = constraintsFor(item, constraints).reduce(
    (at, { size }) => (size ? inside(size(item, at, axis, metrics)) : at),
    inside(to),
  );
  return {
    x: axis.includes('w') ? item.x + item.w - w : item.x,
    y: axis.includes('n') ? item.y + item.h - h : item.y,
    w,
    h,
  };
}
