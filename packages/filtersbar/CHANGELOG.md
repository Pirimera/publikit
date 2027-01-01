# Changelog

All notable changes to `@publikit/filtersbar` will be documented in this file.

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/rulebuilder@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/rulebuilder@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/rulebuilder@2.0.0
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Fixed

- Keep layout edits and keyboard focus while the host refreshes fields or stores the new order.
- Clear orphaned values after removal or a control type change. Preserve pending search text across edit mode and cancel it on Clear.
- Ignore invalid dates, localize dates in custom rules and block empty rule branches before saving.
- Keep actions reachable on narrow screens and move focus into the editor or delete confirmation.

### Added

- `FiltersBar`: field-driven filter bar with draggable items, an add-filter
  dialog, and custom rule filters built on `@publikit/rulebuilder`.
- Props-only host contract: `labels` (partial per section, English defaults
  in `DEFAULT_FILTERS_BAR_LABELS`), `locale` (date-fns), `pinnedFilterIds` /
  `onTogglePin` (pin controls hidden when omitted), and
  `config.dateGranularity` to drive every date item from an external view.
- `filterItemsByCustomFilters` and `appFieldsToRuleBuilderFields` helpers.
- `config.initialLayout` / `config.onLayoutChange` (`FilterBarLayout`,
  `filterItemsToLayout`) so a host can store the user's bar.
- `activeCustomFilterIds` / `onActiveCustomFilterIdsChange` props for hosts
  that toggle applied filters from outside the bar; `getActiveCustomFilters`
  and `isCustomFilterSavable` helpers.

### Changed

- `locale` is a `DateLocale` from `@publikit/ui`. `date-fns` is no longer a peer.
- Peer `lucide-react` 1.
- Filters reorder on the base `SortableList` (UI SDK `createReorder`) in
  place of the browser's own drag and drop and hand-written arrow keys: the
  grip works with touch, Space or Enter picks a filter up, the arrows move it,
  and each step is announced with the base labels. The `filterMoved` label is
  gone.
- Filter item types collapse onto `@publikit/ui` controls: `dropdownSingle` is
  now `select` (pill `Select` with `SelectClear`); `dropdownMulti`,
  `dropdownMenu` and `multiSelect` are one `multiSelect` (`MultiSelect`) with
  `display: 'count' | 'badges'` (default `count`), the field icon on the
  trigger and `metadata.renderOption` / `optionIcons` / `optionColors` option
  rows. `filterTypes` labels follow; the `filterBy` label is gone.
- Saved custom filters no longer all apply: `FilterState.activeCustomFilterIds`
  says which do. `filterItemsByCustomFilters` takes the filter state (or
  `{ customFilters, activeCustomFilterIds }`) instead of a filter list. Applied
  filters show as chips; **Clear** keeps the saved definitions.
- The add-filter and custom-filter dialogs are `ExpandableDrawer`s: each
  create, edit and delete saves at once (no "Save All"), deleting asks first,
  a saved row has an apply switch, and a filter with an incomplete rule can't
  be saved. Label groups `addDialog` / `customDialog` are `addDrawer` /
  `customDrawer`; `saveAll` and `edit` are gone, row actions are `{name}`
  templates (`applyFilter`, `pinFilter`, `unpinFilter`, `editFilterNamed`,
  `deleteFilter`, `confirmDelete`, `confirmDeleteAction`).
- Labels that named something are templates: `bar.moveFilter` /
  `editFilter` / `removeFilter` take `{label}`, `addDrawer.labelHint` takes
  `{name}`, `addDrawer.allowedFilterTypes` takes `{types}` (an
  `Intl.ListFormat` list in the `locale`).
- `bar.saveFilterBar` is `bar.doneEditing` ("Done"): the bar never saved its
  layout. The edit toggle shows on touch screens, not only on hover.
- `filterColors` entries trade `borderClass` for `fillClass`.

### Removed

- `DropdownFilter`, `DropdownMenuFilter` and `DropdownMenuFilterOption`; use
  the `select` / `multiSelect` item types or `@publikit/ui` `Select` /
  `MultiSelect` directly.
