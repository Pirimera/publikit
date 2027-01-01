# Changelog

All notable changes to `@publikit/navigationrail` will be documented in this file.

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/hooks@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/hooks@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/hooks@2.0.0
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Changed

- `NavigationRailConfig` is now `{ items, customization?, getItemBadge? }`.
  The package derives visible / pinned / overflow lists; hosts no longer pass
  three parallel arrays. Customization is gated by `config.customization`
  (removed `features.customization` and no-op callback fallbacks).
- Rail order follows `items` order (pinned items no longer jump to the front).
- The customization popover follows host items while open, including reset,
  new labels, removed destinations and failed saves. Hosts now own optimistic
  updates. Writes are blocked during a pending save.
- Popovers fit short viewports and close when the rail hides. The standalone
  overflow list also excludes hidden destinations.
- Focus stays visible at the scroll limit. Both popover prop types are public.
- `@publikit/hooks` is a regular dependency matching the other Publikit packages.
- Overflow **More** popover closes after an item is chosen; the trigger uses
  `moreButtonActive` / `data-active` when an overflow route is current.
- Customize trigger stays focusable while visually hidden, shows on rail
  focus, and stays visible on touch / no-hover devices
  (`(hover: hover) and (pointer: fine)` gate).
- Dropped unused `NavigationItem.order`; `badge` is optional.
- `deriveRailLists`, `isItemVisible` and `resolveItemBadge` are no longer
  exported: the list rules moved to `@publikit/ui` as `deriveNavLists`,
  `isNavItemVisible` and `resolveNavItemBadge`, shared with
  `@publikit/bottomnavigation`.
- `NavigationItem.badge` and `getItemBadge` accept `'dot'` (class
  `itemBadgeDot`).
- Removed unused `switchThumb` / `switchRootChecked` class keys.
- The customization list reorders with `SortableList` from `@publikit/ui`
  (UI SDK `createReorder`). `@dnd-kit/*` peers are gone. A row is
  `sortable-list-item` (was `customize-row`) and carries `data-grabbed`
  while it is picked up.
- Popovers use `@publikit/ui` `Popover` (UI SDK), not Radix directly.
- The rail uses `useScrollOverflow` and `useScrollRestoration` from
  `@publikit/hooks`. The scroll buttons now also follow items being added or
  removed.
- Removed `border-r`, `border-border`, and `bg-background/95` from default
  `root` class names. Shell chrome is app-specific via `classNames.root`.
- Rail and main content now use logical `start` / `ms` / `me`; shell
  `navigationClassNames` drop unnecessary `!important` (twMerge wins over
  Button sizes); navigation hooks only expose ordered `items` + customization
  (bottom nav filters visible locally).

## 0.1.0-beta.0 - 2026-06-21

### Changed

- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Styled defaults on `@publikit/ui` (`Button`, `Badge`, `Popover`, `Switch`)
  with token-driven `DEFAULT_NAVIGATION_RAIL_CLASS_NAMES`.
- Dependencies target `@publikit/ui@^0.1.0-beta.0`, `@publikit/hooks@^0.1.0-beta.0`,
  and `@publikit/utils@^0.1.0-beta.0`.
- Published to npm with dist-tag **`beta`**.

## [1.0.1] - 2026-06-16

### Changed

- Updated for `@publikit/hooks@1.0.1`: scroll hooks use an options object and
  axis-neutral scroll state (`canScrollBackward`, `scrollForward`, etc.).
- Dependency ranges targeted `@publikit/hooks@^1.0.1` and
  `@publikit/utils@^1.0.1`.

## [1.0.0] - 2026-06-16

Initial release of `@publikit/navigationrail`.

### Added

- `NavigationRail` with scroll management, overflow "more" popover, and
  customization (reorder, pin, hide, reset).
- `classNames` and `slots` APIs; `labels` for landmarks and customization copy.
- `features` to disable scroll buttons or overflow; `onActionError` for
  rejected customization promises.
- `RoutingAdapter` (`isActive`, `renderLink`, `onNavigate`) — no router import.
- Stable `data-slot` / state attributes for tests and non-Tailwind consumers.
- Scroll position via `@publikit/hooks`; class merging via `@publikit/utils`.
- Public type exports for the package contracts.
