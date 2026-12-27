import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { LiveActivityContext } from './liveActivityContext';
import { createPeekFallback } from './PeekToast';
import { createLiveActivityStore } from './store';
import type { LiveActivityPeek } from './types';

function createScope(key?: string) {
  const store = createLiveActivityStore();
  const fallback = createPeekFallback();
  let active = true;
  return {
    ...store,
    key,
    publishPeek(peek: LiveActivityPeek) {
      if (active && !store.showPeek(peek)) fallback.show(peek);
    },
    mount() {
      active = true;
      return () => {
        active = false;
        fallback.clear();
      };
    },
  };
}

/** Change scopeKey to discard the previous session without remounting the router. */
export function LiveActivityProvider({ children, scopeKey }: { children: ReactNode; scopeKey?: string }) {
  const [scope, setScope] = useState(() => createScope(scopeKey));
  if (scope.key !== scopeKey) setScope(createScope(scopeKey));
  // Revoke callbacks before paint. Suspense can hide the tree without
  // ending its subscriptions, so dispose the store only on passive teardown.
  useLayoutEffect(() => scope.mount(), [scope]);
  useEffect(() => scope.reset, [scope]);
  return <LiveActivityContext.Provider value={scope}>{children}</LiveActivityContext.Provider>;
}
