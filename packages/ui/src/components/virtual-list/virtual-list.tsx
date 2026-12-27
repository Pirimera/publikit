import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { VirtualItem, Virtualizer } from '@ui-sdk/core';
import { cn } from '@publikit/utils';
import { ScrollArea } from '../../parts/scroll-area';
import { createVirtualWindow, emptyVirtualWindow } from '../../parts/virtual-window';

export interface VirtualListProps {
  count: number;
  /** Estimated content height in pixels, excluding the gap. */
  estimateSize: number | ((index: number) => number);
  /** Supply a stable key for lists that can be sorted, filtered or reordered. */
  getKey?: (index: number) => string;
  /** Additional row indexes to keep mounted, e.g. a keyboard destination. */
  keep?: readonly number[];
  /** Space between adjacent rows. The last row has no trailing space. */
  gapPx?: number;
  overscan?: number;
  className?: string;
  rowClassName?: string;
  /** Optional existing scroll root. Pass null while its ref is being attached. */
  viewport?: HTMLElement | null;
  /** Height of content before the list in an existing viewport. */
  scrollMargin?: number;
  underlay?: ReactNode;
  children: (index: number) => ReactNode;
}

function MeasuredRow({ item, count, virtualizer, gap, className, children }: {
  item: VirtualItem;
  count: number;
  virtualizer: Virtualizer;
  gap: number;
  className?: string;
  children: ReactNode;
}) {
  const measure = useCallback(
    (node: HTMLDivElement | null) => virtualizer.measure(item.index, node),
    [virtualizer, item.index],
  );
  return (
    <div
      ref={measure}
      role="listitem"
      aria-posinset={item.index + 1}
      aria-setsize={count}
      data-index={item.index}
      className={cn('absolute inset-x-0 top-0 w-full', className)}
      style={{ transform: `translateY(${item.start}px)` }}
    >
      {/* ResizeObserver watches the outer content box. A padding change must resize that box too. */}
      <div style={{ paddingBottom: gap }}>{children}</div>
    </div>
  );
}

/** A measured vertical window. A standalone list needs a parent with a bounded height. */
export function VirtualList({
  count, estimateSize, getKey, keep, gapPx = 0, overscan = 6, className,
  rowClassName, viewport, scrollMargin, underlay, children,
}: VirtualListProps) {
  const [local, setLocal] = useState<HTMLDivElement | null>(null);
  const scroller = viewport === undefined ? local : viewport;
  const focused = useRef<HTMLElement | null>(null);
  const gap = useCallback((index: number) => index < count - 1 ? Math.max(0, gapPx) : 0, [count, gapPx]);
  const state = useMemo(() => ({
    count,
    estimate: (index: number) => (typeof estimateSize === 'number' ? estimateSize : estimateSize(index)) + gap(index),
    // The measurement key includes the gap. The React key stays with the record.
    key: (index: number) => `${gap(index)}:${getKey?.(index) ?? index}`,
    scrollMargin,
    overscan,
  }), [count, estimateSize, gap, getKey, scrollMargin, overscan]);
  const [{ virtualizer, snapshot, subscribe, update }] = useState(() => createVirtualWindow(state, overscan));
  useLayoutEffect(() => {
    if (scroller) return virtualizer.connect(scroller);
  }, [scroller, virtualizer]);
  useLayoutEffect(() => {
    const retainedRows = () => {
      const indexes = new Set(keep?.filter(index => Number.isInteger(index) && index >= 0 && index < count));
      const row = focused.current;
      if (row?.isConnected && row.contains(row.ownerDocument.activeElement)) {
        const index = Number(row.dataset.index);
        if (index < count) indexes.add(index);
      }
      return [...indexes];
    };
    update({ ...state, keep: retainedRows });
  }, [state, count, keep, update]);
  const { items, size } = useSyncExternalStore(subscribe, snapshot, emptyVirtualWindow);
  const rows = (
    <div
      className={cn('relative w-full', viewport !== undefined && className)}
      role="list"
      style={{ height: size }}
      onFocusCapture={event => {
        const row = event.target.closest<HTMLElement>('[data-index]');
        if (row?.parentElement === event.currentTarget) focused.current = row;
      }}
      onBlurCapture={() => { focused.current = null; }}
    >
      {underlay && <div aria-hidden="true">{underlay}</div>}
      {items.filter(item => item.index < count).map(item => (
        <MeasuredRow
          key={getKey?.(item.index) ?? item.index}
          virtualizer={virtualizer}
          item={item}
          count={count}
          gap={gap(item.index)}
          className={rowClassName}
        >
          {children(item.index)}
        </MeasuredRow>
      ))}
    </div>
  );
  if (viewport !== undefined) return rows;
  return (
    <ScrollArea className={cn('h-full min-h-0', className)} viewportRef={setLocal} constrainContentWidth>
      {rows}
    </ScrollArea>
  );
}
