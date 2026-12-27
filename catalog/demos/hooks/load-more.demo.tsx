import { useState } from 'react';
import { Button, ScrollArea } from '@publikit/ui';
import { useIntersectionLoadMore } from '@publikit/hooks';
import { defineDemo } from '../../kit';

const PAGE = 8;

function InfiniteList() {
  const [count, setCount] = useState(PAGE);
  const [fetching, setFetching] = useState(false);
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const hasNextPage = count < 40;

  const { sentinelRef } = useIntersectionLoadMore({
    hasNextPage,
    isFetchingNextPage: fetching,
    root: viewport,
    onLoadMore: () => {
      setFetching(true);
      window.setTimeout(() => {
        setCount((current) => current + PAGE);
        setFetching(false);
      }, 400);
    },
  });

  return (
    <div className="max-w-sm space-y-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{count} items · {hasNextPage ? 'more below' : 'end'}</span>
        <Button size="sm" variant="outline" onClick={() => setCount(PAGE)}>
          Reset
        </Button>
      </div>
      <ScrollArea className="h-56 rounded-md border" viewportRef={setViewport}>
        <ul className="space-y-1 p-3 text-sm">
          {Array.from({ length: count }, (_, index) => (
            <li key={index} className="rounded-md bg-muted/40 px-2 py-1.5">
              Story {index + 1}
            </li>
          ))}
          <li ref={sentinelRef} className="h-4" aria-hidden />
        </ul>
        {fetching && <p className="px-3 pb-3 text-xs text-muted-foreground">Loading…</p>}
      </ScrollArea>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Load more',
  description: 'A sentinel at the end of a list calls `onLoadMore` when it enters the viewport.',
  covers: ['useIntersectionLoadMore'],
  stories: [{ name: 'Infinite list', render: InfiniteList }],
});
