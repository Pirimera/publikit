import { createContext, useContext, useMemo } from 'react';
import type { RoutingAdapter } from '@publikit/navigationrail';

/* A router small enough to read: the current path in context, and a link that sets it. */

export interface Route {
  path: string;
  navigate: (path: string) => void;
}

export const RouteContext = createContext<Route>({ path: '/', navigate: () => undefined });

export function useDemoPath(): string {
  return useContext(RouteContext).path;
}

export function matchesPath(current: string, to: string, end?: boolean): boolean {
  return end ? current === to : current === to || current.startsWith(`${to}/`);
}

/**
 * The routing adapter the rail takes, over the in-story router: active state from
 * the current path, links as plain anchors that set it. `withLinks: false` leaves
 * out `renderLink`, so items are buttons that navigate through `onNavigate`.
 */
export function useDemoRouting({ withLinks = true }: { withLinks?: boolean } = {}): RoutingAdapter {
  const { path, navigate } = useContext(RouteContext);
  return useMemo<RoutingAdapter>(
    () => ({
      isActive: (href, { end }) => matchesPath(path, href, end),
      onNavigate: navigate,
      renderLink: withLinks
        ? ({ href, end: _end, onClick, ...props }) => (
            <a
              {...props}
              href={`#${href}`}
              onClick={(event) => {
                event.preventDefault();
                onClick?.();
                navigate(href);
              }}
            />
          )
        : undefined,
    }),
    [navigate, path, withLinks],
  );
}
