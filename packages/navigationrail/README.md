# @publikit/navigationrail

A styled desktop navigation rail for React: a vertical list of app links with
scroll buttons, a "more" popover for items that do not fit, and a customization
popover to reorder, pin and hide items (pointer drag and keyboard, via
`SortableList`).

It is built on `@publikit/ui`: items are `NavItem`s, popovers and the visibility
switch are UI SDK-backed components, and every part has token-driven default
classes. Routing, labels, icons and error handling come from the host.

## Installation

Install `@publikit/navigationrail` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles navigationrail` to list the CSS imports.

`@publikit/hooks`, `@publikit/ui` and `@publikit/utils` come with the package. The app needs
the Publikit theme tokens and Tailwind setup that `@publikit/ui` describes.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Controls of the rail and its popovers |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Quick start

```tsx
import { NavigationRail, type NavigationRailConfig } from '@publikit/navigationrail';

const config: NavigationRailConfig = {
  items,                      // ordered list (visible + hidden); package derives rail / overflow
  customization: {            // omit to hide the customization popover
    onReorder,                // (items) => Promise<void>
    onToggleVisibility,       // (itemId) => Promise<void>
    onTogglePinned,           // (itemId) => Promise<void>
    onReset,                  // () => Promise<void>
  },
  getItemBadge,               // optional: (item) => number | null
};

<NavigationRail config={config} adapters={{ routing }} labels={labels} />;
```

A `NavigationItem` is `{ id, name, href, icon, badge?, visible?, pinned? }`;
`icon` is any component that takes `className` (Lucide icons work). Array order
is display order on the rail (pinned items stay visible but do not jump to the
front); `pinned` keeps a visible item on the rail when others overflow.

## Routing

`adapters.routing` connects the rail to a router without the package importing
one. It is the same `RoutingAdapter` as the `@publikit/ui` navigation items:

```tsx
import { useMemo } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';
import type { RoutingAdapter } from '@publikit/navigationrail';

function useRailRouting(): RoutingAdapter {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return useMemo(
    () => ({
      isActive: (href, { end }) => matchPath({ path: href, end }, pathname) !== null,
      renderLink: ({ href, end: _end, ...props }) => <Link to={href} {...props} />,
      onNavigate: (href) => navigate(href),
    }),
    [navigate, pathname],
  );
}
```

`isActive(href, { end })` is called during render (close over the current
location; `end` is true only for the root `/`). `renderLink` renders the
router's link from the props it is given; without it, items are buttons that
call `onNavigate(href)`. The active item gets `aria-current="page"` and
`data-active`.

## Props

- `config` (required): `items`, optional `customization`, optional `getItemBadge`.
- `adapters.routing`: see above.
- `labels`: accessible and visible text, merged over
  `DEFAULT_NAVIGATION_RAIL_LABELS` (English): `root`, `navigation`,
  `scrollUp`, `scrollDown`, `more`, and `customization` (`title`,
  `description`, `reset`, `reorder(name)`, `pin(name)`, `show(name)`, and the
  drag announcements `dragInstructions`, `dragStart`, `dragOver`, `dragEnd`,
  `dragCancel`).
- `classNames`: classes per part (`root`, `nav`, `scrollButton`, `item`,
  `itemActive`, `moreButton`, `morePopover`, `customizePopover`,
  `customizeRow`, `switchRoot`, … see `NavigationRailClassNames`). They are
  merged with the defaults through `cn`, so a class you pass wins over a
  conflicting default.
- `slots`: replacement icons: `scrollUpIcon`, `scrollDownIcon`, `moreIcon`,
  `customizeIcon`, `gripIcon`, `resetIcon`, `pinIcon`.
- `features`: turn off `scrollButtons` or `overflow` (the "more" popover).
  With overflow off, items beyond the cap stay out of the rail. Set
  `maxDisplayedItems={items.length}` for a single scrollable list.
  The rail hides below Tailwind’s `md` breakpoint by default. Supply a small-screen
  navigation surface in the host or override `classNames.root`.
  Customization is gated by `config.customization`. On fine-pointer hover
  devices the customize control hides until the rail is hovered or focused;
  on touch / no-hover devices it stays visible. `customizeButtonHidden` is
  opacity-only (never `pointer-events-none`) so keyboard users can still reach it.
- `onActionError({ action, itemId, error })`: called when a customization
  callback throws or rejects. Keep `items` current while the popover is open.
  The host owns optimistic changes and rollback. While a write is pending,
  the popover ignores additional writes. Omitted `visible` means visible, so
  a toggle sets `visible: item.visible === false`.
- `footer`: content after the rail body, such as a workspace switcher.

The "more" and customization popovers open past the rail's edge (`side="end"`,
mirrored in right-to-left). Choosing an overflow item closes the more popover;
its trigger looks active (`moreButtonActive` / `data-active`) when the current
route is one of those items. `MoreItemsPopover` and
`NavigationCustomizationPopover` are exported for use on their own; they then
anchor to their trigger.

## Styling hooks

Stable `data-slot` attributes for tests and non-Tailwind styling:
`navigation-rail`, `navigation-list`, `item`, `item-badge`, `more-grid`.
The popovers, switches and customization rows are `@publikit/ui` components
and carry their own names (`popover-content`, `switch`, `sortable-list-item`;
the grip is a `button` in its row): a `data-slot` passed to them is replaced, so
style them through `classNames`.

State attributes: `data-active` on items, `data-visible` on the scroll buttons
and the customize trigger, `data-grabbed` on a customization row that is picked
up (`data-dragging` while a pointer drags it), `data-pinned` on the pin button.

## Development

Tests: `bun run --filter @publikit/navigationrail test`. See [release preparation](../../README.md#release-preparation) and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## License

MIT
