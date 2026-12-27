import type { TimelineBar } from './types';

/** Ordered interactive bar ids for roving tabindex (document / layout order). */
export function interactiveBarOrder(
  bars: readonly TimelineBar[],
  visibleItemRowIds: readonly string[],
  options: { canDrag: boolean; canClick: boolean },
): string[] {
  const rowOrder = new Map(visibleItemRowIds.map((id, index) => [id, index]));
  return bars
    .filter((bar) => {
      if (!rowOrder.has(bar.rowId)) return false;
      if (bar.kind === 'milestone') return options.canClick;
      const draggable = options.canDrag && bar.draggable !== false;
      return draggable || options.canClick;
    })
    .sort((a, b) => {
      const row = (rowOrder.get(a.rowId) ?? 0) - (rowOrder.get(b.rowId) ?? 0);
      if (row !== 0) return row;
      return a.span.start.getTime() - b.span.start.getTime() || a.id.localeCompare(b.id);
    })
    .map((bar) => bar.id);
}

export function adjacentBarId(
  order: readonly string[],
  fromId: string,
  direction: 'before' | 'after',
): string | null {
  const index = order.indexOf(fromId);
  if (index === -1) return null;
  const next = direction === 'after' ? index + 1 : index - 1;
  return order[next] ?? null;
}
