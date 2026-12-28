# @publikit/hooks

Generic, reusable React behaviour hooks with no styled UI or CSS dependencies.

- **React only** — no `react-dom` or Tailwind
- **Tree-shakeable** — one ESM entry, `sideEffects: false`
- **L0 foundation** — shared behaviour for L2 packages and apps; depends only on `@publikit/utils`

## Installation

Install `@publikit/hooks` from npm. Pin all direct Publikit dependencies to the same version.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `react` | The app | MIT | Hooks, including `useEffectEvent` |

## Hooks

| Hook | Description |
|------|-------------|
| `useMediaQuery` | Generic CSS media-query subscription (`useSyncExternalStore`; `defaultValue` for SSR) |
| `useIsMobile` | Viewport below a breakpoint (default `MOBILE_BREAKPOINT`, 768px) |
| `useVirtualKeyboardOpen` | Whether an on-screen keyboard covers part of the page |
| `useIntersectionLoadMore` | Headless IntersectionObserver-based infinite scroll |
| `usePullToRefresh` | Pull-to-refresh gesture, touch only |
| `useNow` | The current time, re-rendering on a shared interval clock; paused while the tab is hidden |
| `useLiveTimestamp` | Re-renders a relative timestamp as often as its label can change; paused off screen |
| `useElapsedSeconds` | Seconds since an ISO string / epoch ms, ticking once per second |
| `useScrollOverflow` | Whether a scroll container has content hidden on either side, plus step scrolling: scroll-button state |
| `useScrollRestoration` | Saves a container's scroll position and restores it on the next mount |
| `useDraftState` | Local edits over a persisted value, discarded when the source `key` changes |
| `usePersistentDraft` | Unsent text kept per `key` in storage (default `localStorage`, injectable): restored on mount, written after a pause and on unmount, key change or when the page is hidden, removed when `isEmpty`; `clear()` after sending |
| `useResetOnChange` | Re-seed local state during render when dependencies change (no syncing effect) |
| `useLatestRef` | Latest value in a ref for long-lived listeners (do not read during render); for callbacks called from effects prefer React's `useEffectEvent` |

## Usage

```tsx
import { useIsMobile, useIntersectionLoadMore } from '@publikit/hooks';

function FeedList({ items, renderItem, loadMore, hasMore, isLoading }) {
  const isMobile = useIsMobile();
  const { sentinelRef } = useIntersectionLoadMore({
    onLoadMore: loadMore,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoading,
  });

  return (
    <div>
      {items.map(renderItem)}
      <div ref={sentinelRef} aria-hidden="true" />
    </div>
  );
}
```

## Headless Usage Notes

- `useScrollOverflow(element, { axis?, scrollAmount? })` and
  `useScrollRestoration(element, { storageKey, axis?, storage? })` take the
  scroll element itself. Keep it in state and pass the setter as the ref:
  `const [element, setElement] = useState<HTMLElement | null>(null)`.
- `useNow(intervalMs, { enabled? })` returns epoch milliseconds. Components on
  the same interval share one timer and update together, on wall-clock
  multiples of the interval.
- `useIntersectionLoadMore` returns `sentinelRef`; consumers own the sentinel
  markup and styling. Pass `root` when the list scrolls inside a custom viewport.
  While the sentinel is in view, each settled fetch asks for the next page, a failed
  one too: pass `enabled: false` after an error and offer a retry button.
- `usePullToRefresh` returns a callback `containerRef` typed as `HTMLElement`, so it can be
  attached to any scrollable element, plus `pullDistance`, `pullProgress`, `isPulling`, `isRefreshing`.
  A mouse or a keyboard cannot pull, so offer a refresh button as well.
- `useIsMobile` is a convenience wrapper over `useMediaQuery` and accepts
  `{ breakpoint, defaultValue }`.

## Server rendering

Every hook renders on a server without a DOM. `useMediaQuery` and `useIsMobile`
return `defaultValue` there, `useVirtualKeyboardOpen` returns `false`, and
`usePersistentDraft` returns `initial`; each switches to the real value once the
page has hydrated. The clocks (`useNow`, `useLiveTimestamp`, `useElapsedSeconds`)
read the time of the machine they run on, so put `suppressHydrationWarning` on the
element that shows it.

Without browser storage (blocked cookies, a sandboxed frame) drafts stay in memory
and scroll positions are not kept.

## Publishing

See [release preparation](../../README.md#release-preparation).

## Related packages

- [`@publikit/utils`](../utils) — framework-agnostic utilities
- [`@publikit/ui`](../ui) — shared UI parts and components

## License

MIT
