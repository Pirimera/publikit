# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Added

- `useVirtualKeyboardOpen()`: whether an on-screen keyboard covers part of the
  page, from `window.visualViewport` (pinch zoom does not count).
- `usePersistentDraft(key, { initial, storage, isEmpty, parse, debounceMs })`:
  a draft kept per key in storage that survives unmounts and reloads. Writes
  wait for a pause and flush on unmount or key change; empty drafts are
  removed; `parse` drops stored values of the wrong shape; storage errors are
  ignored.

### Fixed

- `usePersistentDraft` and `useScrollRestoration` no longer crash where the
  browser blocks storage (cookies turned off, a sandboxed frame).
- `usePersistentDraft` hydrates server markup without a mismatch: it shows
  `initial` first, then the stored draft. It writes a draft once when `isEmpty`
  is an inline function; every render wrote it again and pushed the write back.
- Both write a pending value when the page is hidden, so closing or reloading the
  tab right after an edit keeps it.
- `useScrollRestoration` goes to the start for a key that was saved at the start.
- `usePullToRefresh` does not refresh when the finger returned above where it
  started, and leaves moves the browser already scrolls with alone.
- `useScrollOverflow` jumps instead of animating under `prefers-reduced-motion`.
- `useLiveTimestamp` returns the current time on mount; before, it could return
  a time from before the component mounted until the first tick. A recent date
  that joins while only old dates are subscribed now ticks on its own schedule.
- `useElapsedSeconds` returns 0 for an origin that is not a date (was `NaN`).
- The scroll position (now `useScrollRestoration`) is saved only when the container scrolls,
  so a container whose content has not loaded keeps its saved position, and
  writes a pending position on unmount.
- `usePullToRefresh` ends the pull on `touchcancel` and when `disabled` turns on
  mid-pull, and keeps its listeners when `onRefresh` changes identity.

- `useLatestRef` writes the ref before layout effects run; before, a layout
  effect or an event right after commit could read the previous value.
- `useIntersectionLoadMore` no longer builds a new observer on every render
  that passes an inline `onLoadMore`.

### Added

- `useNow(intervalMs, { enabled? })`: the current time on a shared clock. One
  timer per interval, ticks on wall-clock multiples of the interval, paused
  while the tab is hidden.
- `useScrollOverflow(element, options)` and
  `useScrollRestoration(element, options)`.

### Changed

- `useLatestRef` returns `RefObject<T>`; `MutableRefObject` is deprecated in React 19.
- **Breaking:** React peer range is `>=19.2.0` (`useEffectEvent`).
- **Breaking:** `useScrollableContainer` is split into `useScrollOverflow`
  (scroll-button state and step scrolling) and `useScrollRestoration` (saved
  position). Both take the scroll element instead of returning a ref.
  `useScrollOverflow` follows scrolling, resizes and added or removed children
  by itself, so `checkScrollability`, `preserveScrollPosition` and `checkDelay`
  are gone; `scrollPositionKey` is `storageKey`; to turn persistence off, do
  not call `useScrollRestoration`.
- `useLiveTimestamp` and `useElapsedSeconds` run on the `useNow` clock:
  counters on one screen tick together, and `useElapsedSeconds` pauses while
  the tab is hidden.

### Removed

- `SCROLL_AMOUNT`, `SCROLL_CHECK_DELAY`, `DEFAULT_SCROLL_POSITION_KEY`.
- `useDraggablePosition` and its helpers. The hook had one consumer, the
  `@publikit/ui` toolbar, and now lives next to it.

### Packaging

- **Breaking:** subpath exports are removed; import from the package entry.
- **Breaking:** ESM only; the CommonJS build is gone.
- The published package points at `dist/` again (`publishConfig`); the
  workspace keeps using `src/`. Before, a publish would have shipped `src/`
  with no build.
- Tests are type-checked.

## 0.1.0-beta.0 - 2026-06-21

### Changed

- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Dependency range now targets `@publikit/utils@^0.1.0-beta.0`.
- Published to npm with dist-tag **`beta`**.

## 1.0.1

### Changed

- Dependency range now targets `@publikit/utils@^1.0.1`.
- Republished after standardising the package source layout.

## 1.0.0

### Added

- Initial release of `@publikit/hooks` as a Publikit L0 React behaviour package.
- `useMediaQuery` for generic media-query subscriptions.
- `useIntersectionLoadMore` for headless infinite-scroll composition.
- `usePullToRefresh` for touch pull-to-refresh gestures.
- `useLiveTimestamp` for adaptive live relative timestamps.
- `useIsMobile` as a responsive breakpoint helper built on `useMediaQuery`.
- `useScrollableContainer` for scroll position persistence and scroll button state.
- Object options for `useScrollableContainer` (`axis`, `scrollAmount`,
  `checkDelay`, and `storage` adapter).
- Subpath exports for individual hooks.
- `docs/PUBLISHING.md`.

### Changed

- `useIsMobile` accepts a custom breakpoint while keeping the 768px default.
- `usePullToRefresh` accepts any `HTMLElement` as its scroll container.
- `useLiveTimestamp` attaches its visibility listener lazily and accepts an
  `Element` or `null` for visibility tracking.
