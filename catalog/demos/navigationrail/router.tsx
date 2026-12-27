import { useMemo, useState, type ReactNode } from 'react';
import { RouteContext, useDemoPath } from './route-context';

export function DemoRouter({ initialPath = '/', children }: { initialPath?: string; children: ReactNode }) {
  const [path, setPath] = useState(initialPath);
  const route = useMemo(() => ({ path, navigate: setPath }), [path]);
  return <RouteContext.Provider value={route}>{children}</RouteContext.Provider>;
}

/** The page next to the rail. */
export function Page({ children }: { children?: ReactNode }) {
  const path = useDemoPath();
  return (
    <main className="min-w-0 flex-1 border-s p-6">
      <p className="text-sm font-medium">Current path: {path}</p>
      <div className="mt-2 max-w-prose space-y-2 text-sm text-muted-foreground">{children}</div>
    </main>
  );
}
