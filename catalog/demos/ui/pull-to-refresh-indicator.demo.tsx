import { useState, type ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { PullToRefreshIndicator } from '@publikit/ui';
import { defineDemo } from '../../kit';

const THRESHOLD = 80;

function Screen({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <figure className="space-y-1">
      <div className="relative h-36 w-44 overflow-hidden rounded-lg border border-border bg-surface-1">{children}</div>
      <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

function States() {
  return (
    <div className="flex flex-wrap gap-4">
      <Screen caption="Not pulled: renders nothing">
        <PullToRefreshIndicator pullDistance={0} pullProgress={0} isPulling={false} isRefreshing={false} />
      </Screen>
      <Screen caption="Pulling, 50%">
        <PullToRefreshIndicator pullDistance={60} pullProgress={0.5} isPulling isRefreshing={false} />
      </Screen>
      <Screen caption="Ready to release">
        <PullToRefreshIndicator pullDistance={100} pullProgress={1} isPulling isRefreshing={false} />
      </Screen>
      <Screen caption="Refreshing">
        <PullToRefreshIndicator pullDistance={40} pullProgress={0.5} isPulling={false} isRefreshing />
      </Screen>
    </div>
  );
}

function Interactive() {
  const [distance, setDistance] = useState(50);
  return (
    <div className="flex flex-wrap items-start gap-6">
      <Screen caption={`pullDistance ${distance}px`}>
        <PullToRefreshIndicator
          pullDistance={distance}
          pullProgress={Math.min(distance / THRESHOLD, 1)}
          isPulling={distance > 0}
          isRefreshing={false}
        />
      </Screen>
      <label className="flex w-56 flex-col gap-2 text-sm font-medium">
        Pull distance
        <input
          type="range"
          min={0}
          max={140}
          value={distance}
          onChange={(event) => setDistance(Number(event.target.value))}
        />
      </label>
    </div>
  );
}

function Customized() {
  return (
    <Screen caption="Labels, icon slot and classNames">
      <PullToRefreshIndicator
        pullDistance={100}
        pullProgress={1}
        isPulling
        isRefreshing={false}
        labels={{ pulling: 'Pull down', ready: 'Let go to reload', refreshing: 'Reloading' }}
        slots={{ refreshIcon: ArrowDown }}
        classNames={{ bubble: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6' }}
      />
    </Screen>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Pull To Refresh Indicator',
  description:
    'The bubble shown while a list is pulled down to refresh. It is positioned against its nearest positioned ancestor and driven entirely by props.',
  covers: ['PullToRefreshIndicator'],
  stories: [
    { name: 'States', render: States },
    { name: 'Driven by pull distance', render: Interactive },
    { name: 'Labels, slots and classNames', render: Customized },
  ],
});
