import { useState } from 'react';
import { Badge, PullToRefreshIndicator, ScrollArea } from '@publikit/ui';
import { usePullToRefresh } from '@publikit/hooks';
import { defineDemo } from '../../kit';

function Feed() {
  const [revision, setRevision] = useState(1);
  const { containerRef, pullDistance, pullProgress, isRefreshing, isPulling } = usePullToRefresh({
    onRefresh: async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      setRevision((value) => value + 1);
    },
  });

  return (
    <div className="max-w-sm space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <Badge variant="outline">rev {revision}</Badge>
        <Badge variant={isPulling ? 'default' : 'outline'}>pulling {String(isPulling)}</Badge>
        <Badge variant={isRefreshing ? 'default' : 'outline'}>refreshing {String(isRefreshing)}</Badge>
        <span className="self-center font-mono text-muted-foreground">
          {Math.round(pullDistance)}px · {Math.round(pullProgress * 100)}%
        </span>
      </div>
      <p className="text-sm text-muted-foreground">On a touch screen, drag down from the top of the list.</p>
      <div className="relative h-56 overflow-hidden rounded-md border">
        <PullToRefreshIndicator
          pullDistance={pullDistance}
          pullProgress={pullProgress}
          isRefreshing={isRefreshing}
          isPulling={isPulling}
        />
        <ScrollArea className="h-full" viewportRef={containerRef}>
          <ul className="space-y-1 p-3 text-sm">
            {Array.from({ length: 16 }, (_, index) => (
              <li key={`${revision}-${index}`} className="rounded-md bg-muted/40 px-2 py-1.5">
                Item {index + 1} · batch {revision}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Pull to refresh',
  description: 'Attach `containerRef` to a scroll viewport; pair with `PullToRefreshIndicator` for the chrome. Touch only, so offer a refresh button as well.',
  covers: ['usePullToRefresh'],
  stories: [{ name: 'List', render: Feed }],
});
