# Changelog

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

### Fixed

- Keep room for touch targets as the viewport, side insets and trailing controls change. Preserve pinned destinations and close the overflow drawer when the row disappears.
- Match the docked and floating bar heights to the space reserved by the host. Wrap long destination names in the drawer.
- Reveal the current link within the scrolling row, including in RTL. Respect reduced motion on icons and items.
- Call `onReselect` from the drawer, ignore non-finite slot limits and omit empty navigation landmarks.

### Changed

- The bar, the More grid and `--bottom-navigation-inset` read `--safe-area-bottom` when a host sets it, and otherwise `env(safe-area-inset-bottom)`.

### Added

- First release: `BottomNavigation` moved out of `@publikit/ui`, with
  `DEFAULT_BOTTOM_NAVIGATION_CLASS_NAMES` and `resolveBottomNavigationClassNames`.
  Its accessible name comes from `labels.navigation` (was
  `UiLabels.bottomNavigation`).
- `@publikit/bottomnavigation/styles.css` with `--bottom-navigation-height` and
  `--bottom-navigation-inset` (height plus the bottom safe area).
- Overflow into a "More" bottom drawer (`features.overflow: 'more'`, the
  default): `config.maxVisibleItems` slots (default 5, More included). Pinned
  items (`item.pinned`, the rail's meaning) take the slots first, capped at
  the slot count. More looks active when the current page is an overflow item
  and shows a dot when one of them has a badge. Labels `labels.more`, icon
  `slots.moreIcon`, classes `itemList`, `barItem`, `moreButton`, `moreDrawer`,
  `moreGrid`, `moreItem`.
- `features.overflow: 'scroll'` keeps the single scrolling row.
- `badge: 'dot'` (class `itemBadgeDot`), read as `UiLabels.navBadgeDot`.
- `onReselect(item)` when the current page's item is tapped again.
- `features.hideOnKeyboard` (default true): the bar slides away and is `inert`
  while an on-screen keyboard is open (`data-hidden` on the root).
- `variant="floating"`: an inset, rounded bar above the edge. While one is
  mounted, `--bottom-navigation-inset` includes `--bottom-navigation-floating-gap`
  (default 0.75rem).
- `item.activeIcon`, shown while the item is active.

### Changed (look)

- Item chrome matches the navigation rail: a rounded square behind the icon
  (`bg-primary/20` when active, muted on hover) instead of a widening Material
  pill; the item itself stays transparent.
- 20px icons and 10px labels; a visible focus ring.
- Translucent surface (`bg-background/80`, blur, `border-border/60`).
- Badges sit on the icon box (`-end` / `-top`) so they mirror in RTL.

### Fixed

- The bar pads itself by `env(safe-area-inset-bottom)`, so it no longer sits
  under the home indicator with `viewport-fit=cover`.
- `features.scrollSnap` now turns scroll snapping on and off; it only set a
  data attribute before.

### Changed

- `config.items` takes the whole ordered list: items with `visible: false` are
  skipped by the bar (same `isNavItemVisible` / `resolveNavItemBadge` rules as
  `@publikit/navigationrail`, from `@publikit/ui`).
- Items reach `NavItem` unchanged, so its memo skips rows whose item, badge
  and adapter did not change.
- Tests cover axe (bar, open drawer, scroll mode), keyboard reach, Escape
  focus return and RTL (`axe-core` dev dependency).

### Removed

- `config.homeItemId`, `features.pinnedHome` and the `homeSection` slot;
  `item.pinned` replaces them.
