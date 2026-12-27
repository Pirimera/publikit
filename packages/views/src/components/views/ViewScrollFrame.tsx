import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useIntersectionLoadMore, usePullToRefresh } from '@publikit/hooks';
import { Button, PullToRefreshIndicator, ScrollArea, VirtualList, type VirtualListProps } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { canLoadPage, type InfiniteScrollConfig } from './viewProps';

interface ViewScrollFrameProps {
  className?: string;
  viewportClassName?: string;
  /** Let wide content share the same viewport as its sticky header. */
  horizontal?: boolean;
  onRefresh?: () => Promise<void>;
  /** Skips the gesture, for example while the view is already loading. */
  pullDisabled?: boolean;
  infiniteScroll?: InfiniteScrollConfig;
  loadingMoreLabel: string;
  syncSlot?: ReactNode;
  /**
   * `scroll` puts the sync control inside the scroller.
   * `pinned` keeps it above the scroller (the inbox list).
   */
  syncPlacement?: 'scroll' | 'pinned';
  /** The whole body. Ignored when `virtual` is set; the window is the body. */
  children?: ReactNode;
  /** Renders only the rows in view. The frame is the scroll root the window measures. */
  virtual?: Omit<VirtualListProps, 'viewport' | 'scrollMargin'>;
  /** The scrolling element, for a child that measures its own rows. */
  onViewport?: (element: HTMLElement | null) => void;
}

function LoadMore({
  config,
  viewport,
  label,
}: {
  config: InfiniteScrollConfig;
  viewport: HTMLElement | null;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const loading = pending || !!config.isFetchingNextPage;
  const error = failed || !!config.isFetchNextPageError;

  const request = async () => {
    if (inFlight.current || loading || !config.onLoadMore) return;
    inFlight.current = true;
    try {
      const result = config.onLoadMore();
      if (result) {
        setPending(true);
        await result;
      }
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  const { sentinelRef } = useIntersectionLoadMore({
    onLoadMore: () => { if (!error) void request(); },
    hasNextPage: !!config.hasNextPage,
    isFetchingNextPage: loading,
    enabled: !!viewport && !error,
    rootMargin: '200px',
    root: viewport,
  });

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-6 text-muted-foreground">
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
        <span className="text-sm">{label}</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 py-4 text-sm">
        <span role="alert">{config.errorLabel ?? 'Could not load more items.'}</span>
        <Button type="button" size="sm" variant="outline" onClick={request}>
          {config.retryLabel ?? 'Retry'}
        </Button>
      </div>
    );
  }
  return <div ref={sentinelRef} className="mt-4 h-px" aria-hidden="true" />;
}

/**
 * The scroll root shared by the list layouts: pull-to-refresh, the infinite-scroll
 * sentinel (observed against this viewport) and, when `virtual` is set, the window
 * of rows actually mounted.
 */
export function ViewScrollFrame({
  className,
  viewportClassName = 'p-6',
  horizontal = false,
  onRefresh,
  pullDisabled = false,
  infiniteScroll,
  loadingMoreLabel,
  syncSlot,
  syncPlacement = 'scroll',
  children,
  virtual,
  onViewport,
}: ViewScrollFrameProps) {
  const {
    pullDistance,
    isRefreshing,
    isPulling,
    containerRef: pullContainerRef,
    pullProgress,
  } = usePullToRefresh({
    onRefresh: onRefresh ?? (() => Promise.resolve()),
    threshold: 80,
    disabled: pullDisabled || !onRefresh,
  });

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const assignViewport = useCallback(
    (node: HTMLDivElement | null) => {
      setViewport(node);
      pullContainerRef(node);
      onViewport?.(node);
    },
    [onViewport, pullContainerRef],
  );

  // Content above the window (the sync control) has to count in the scroll offset.
  const leadRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  useLayoutEffect(() => {
    if (syncPlacement !== 'scroll') return undefined;
    const node = leadRef.current;
    if (!node) return undefined;
    const publish = () => {
      const height = node.offsetHeight;
      setScrollMargin((current) => (current === height ? current : height));
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => observer.disconnect();
  }, [syncPlacement, syncSlot]);

  const motion = {
    transform: isRefreshing || pullDistance > 0 ? `translateY(${Math.min(pullDistance, 100)}px)` : 'translateY(0)',
  };

  const indicator = onRefresh ? (
    <PullToRefreshIndicator
      pullDistance={pullDistance}
      pullProgress={pullProgress}
      isRefreshing={isRefreshing}
      isPulling={isPulling}
    />
  ) : null;

  const scrolled = (
    <>
      {virtual ? (
        <VirtualList
          {...virtual}
          viewport={viewport}
          scrollMargin={syncPlacement === 'scroll' && syncSlot ? scrollMargin : 0}
        />
      ) : children}
      {infiniteScroll && canLoadPage(infiniteScroll) ? (
        <LoadMore config={infiniteScroll} viewport={viewport} label={loadingMoreLabel} />
      ) : null}
    </>
  );

  const scrollProps = {
    viewportRef: assignViewport,
    viewportClassName,
    orientation: horizontal ? 'both' as const : 'vertical' as const,
    fade: !horizontal,
    constrainContentWidth: !horizontal,
  };
  const transition = !isPulling && 'motion-safe:transition-transform motion-safe:duration-200';

  if (syncPlacement === 'pinned') {
    return (
      <div
        className={cn('relative flex h-full min-h-0 w-full flex-col', transition, className)}
        style={motion}
        data-slot="view-scroll-frame"
      >
        {indicator}
        {syncSlot ? <div className="shrink-0">{syncSlot}</div> : null}
        <ScrollArea className="min-h-0 w-full flex-1" {...scrollProps}>
          {scrolled}
        </ScrollArea>
      </div>
    );
  }

  return (
    <ScrollArea
      {...scrollProps}
      className={cn('h-full min-h-0', transition, className)}
      style={motion}
      data-slot="view-scroll-frame"
    >
      {indicator}
      {syncSlot ? <div ref={leadRef}>{syncSlot}</div> : null}
      {scrolled}
    </ScrollArea>
  );
}
