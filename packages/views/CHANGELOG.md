# Changelog

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/hooks@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- baa3c83: Fix blank rows and keyboard scrolling in DataTable as the viewport, row density or group layout changes. Keep focus on the same record and column after sorting or reordering. Align column widths and order across TableView groups.
  
  Check that a table lower on the page fills its viewport and that the last row stays reachable after collapsing a group. Tab into the grid, sort a header with Enter, and move between pinned columns with the arrow keys.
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

### Breaking changes

- Pass bulk actions to `ViewSelectionBar` directly. `ViewSelectionProps` carries only checked ids and their change callback.
- The host commits all board moves through `items`. The agenda owns its scroll area. Replace external scroll wrappers and sentinels with `agendaPagination`.
- Import `ItemControlProps` from `@publikit/ui` in place of `ViewItemControlProps` or `MediaCardControlProps`. Bind `state.controlProps` to the primary button so keyboard navigation skips other toggles.
- Replace `ViewRenderer`, `BoardPaneProps`, `ViewAccessors` and renderer labels with direct layout imports, callbacks and layout-specific labels. Pass `layout` to `CalendarView` and `loading` to `KanbanBoardView`. The board move callback receives the item id, destination column, index and lane.
- Compose summaries with `StatCard` in the host. `DashboardView` and its related types and labels have been removed. See the [layout switcher](../../catalog/demos/recipes/switch-layout.demo.tsx).
- Replace `VirtualizedColumnList` with `VirtualList` from `@publikit/ui`. Set `estimateSize`, `gapPx={8}` and `rowClassName="px-2"` for the previous spacing. Pass `keep={[index]}` for a keyboard destination. `ViewScrollFrame` and its types are now internal.
- Replace `InboxItem` with static `renderItem(item)` content on `InboxView` or `InboxList`. Pass `getItemLabel`, and move interactive controls to `renderActions`.
- Replace `useItemDetail` and `ItemDetailDrawer` with application state and `ExpandableDrawer` from `@publikit/ui`.
- Opening a row preserves checked items. With selection alone, a plain press toggles the item.

### Fixed

- Reset the preview on an inbox item change. Preserve local state when the same record updates.
- Use the host column ids for agent moves on plain boards and exclude collapsed columns from moves.
- Keep wide tables scrollable with sticky headers and recover from obsolete column preferences.
- Pause failed page loads for manual retry and keep loading through empty filtered pages.
- Scope keyboard focus to one view. Skip collapsed columns and reach unmounted cards with Home and End.
- Navigate by calendar month, preserve local time on reschedule and ignore cancelled drops and invalid dates.
- Respect per-layout translations and grouping in ViewRenderer. Show the loading state for boards.
