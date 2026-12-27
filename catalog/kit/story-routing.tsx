import { useMemo, useState } from 'react';
import type { RoutingAdapter } from '@publikit/ui';

/**
 * A router small enough for a story: the current path in state, links as plain
 * anchors that set it. Pass the `routing` to navigation items (`routingAdapter`)
 * or bars (`adapters.routing`).
 */
export function useStoryRouting(initialPath = '/'): { path: string; routing: RoutingAdapter } {
  const [path, setPath] = useState(initialPath);
  const routing = useMemo<RoutingAdapter>(
    () => ({
      isActive: (href, { end }) => (end ? path === href : path === href || path.startsWith(`${href}/`)),
      onNavigate: setPath,
      renderLink: ({ href, end: _end, onClick, ...props }) => (
        <a
          {...props}
          href={`#${href}`}
          onClick={(event) => {
            event.preventDefault();
            onClick?.();
            setPath(href);
          }}
        />
      ),
    }),
    [path],
  );
  return { path, routing };
}
