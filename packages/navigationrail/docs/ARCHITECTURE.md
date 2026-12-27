# @publikit/navigationrail Architecture

A styled composite package: rail behaviour plus default looks, built on
`@publikit/ui`.

## What the package owns

- deriving rail / overflow lists from a single ordered `config.items`
  (`deriveNavLists` from `@publikit/ui`, shared with the bottom bar: list
  order preserved; pinned items always stay on the rail; remaining slots fill
  with unpinned items up to `maxDisplayedItems`);
- scroll buttons and scroll position (`useScrollOverflow` and
  `useScrollRestoration` from `@publikit/hooks`);
- the customization popover (when `config.customization` is set): reorder by
  drag or keyboard (`SortableList`), pin, show and hide, reset, with
  screen-reader announcements; the trigger hides only on fine-pointer hover
  devices until the rail is hovered or focused (always visible on touch);
- semantic markup, ARIA labels, `data-slot` and state attributes;
- default classes per part (`DEFAULT_NAVIGATION_RAIL_CLASS_NAMES`), written
  with the Publikit theme tokens.

## What the host owns

- routing, through `adapters.routing` (`RoutingAdapter`, shared with the
  `@publikit/ui` navigation items);
- every string, through `labels` (English defaults);
- the ordered item list and persistence: `config.customization` callbacks
  return promises. The host updates the list and rolls back optimistic updates
  on failure. The popover serializes writes by blocking a second action while
  saving and reports failures to `onActionError`;
- icons (`slots`) and extra classes (`classNames`, merged over the defaults
  with `cn`, so the host's class wins a conflict);
- what sits under the rail (`footer`).

## Building blocks

| Part | From |
|------|------|
| Items | `NavItem` (`@publikit/ui`) |
| Scroll, more and customize buttons | `Button` (`@publikit/ui`) |
| Popovers | `Popover` (`@publikit/ui`, UI SDK), opening `side="end"` |
| Visibility toggle | `Switch` (`@publikit/ui`) |
| Reordering | `SortableList` (`@publikit/ui`, UI SDK `createReorder`) |
| Current order, pins and visibility | Host `items`, including changes received while the popover is open |

## Rules for changes

- No router, i18n, storage or app context imports: add an adapter, label or
  callback instead.
- Every visual part gets a `classNames` key; parts tests or CSS reach get a
  `data-slot`.
- Use logical sides (`start` / `end`) so the rail works right-to-left.
  Hosts that pin the rail should use `start-0` / `ms-*` / `me-*`, not
  physical `left` / `ml` / `mr`.
- Prefer `cn` over `!important` when overriding Button sizes.
- Export public types from `src/index.ts`.
