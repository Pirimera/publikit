# @publikit/filtersbar

> **Unreleased:** not yet published to npm.

Configurable filter bar: apps declare fields and default filters; users add,
reorder, and remove filter items and build custom rule filters.

## Features

- **Field-driven** — `AppFieldDefinition` lists which filter UIs a field allows
- **10 filter item types** — search, date range/single, pill, select,
  multi-select, chips, rating, cascade, and tree select, all `@publikit/ui` controls
- **Custom filters** — named, coloured rule groups via `@publikit/rulebuilder`;
  saved filters apply only while switched on
- **Layout contract** — `initialLayout` / `onLayoutChange` let the host store the
  user's bar
- **Props-only** — no router, i18n, or storage dependency; the host passes
  labels, locale, and pin state

## Installation

Install `@publikit/filtersbar` and its Publikit dependencies from matching local archives.

Follow the [UI Tailwind setup](../ui/README.md#styles-tailwind-v4)
for tokens. Import `@publikit/ui/styles.css`, `@publikit/rulebuilder/styles.css` and `@publikit/filtersbar/styles.css` once, in that order.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Quick Start

```tsx
import { useState } from 'react';
import {
  FiltersBar,
  appFieldsToRuleBuilderFields,
  filterItemsByCustomFilters,
  type AppFieldDefinition,
  type FilterBarLayout,
  type FilterState,
} from '@publikit/filtersbar';

const fields: AppFieldDefinition[] = [
  { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
  { id: 'status', name: 'Status', type: 'select', allowedFilterTypes: ['pill'], options: ['draft', 'published'] },
];
const defaultFilters: FilterBarLayout = [
  { fieldId: 'title', filterType: 'search', order: 0 },
  { fieldId: 'status', filterType: 'pill', order: 1 },
];
const ruleFields = appFieldsToRuleBuilderFields(fields);

export function Stories({ items }: { items: { id: string; title: string; status: string }[] }) {
  const [filters, setFilters] = useState<FilterState>({});
  const query = String(filters.title ?? '').trim().toLowerCase();
  const statuses = Array.isArray(filters.status) ? filters.status : [];
  const matching = items.filter((story) =>
    story.title.toLowerCase().includes(query) && (!statuses.length || statuses.includes(story.status))
  );
  const visible = filterItemsByCustomFilters(matching, filters, { fields: ruleFields });
  return (
    <>
      <FiltersBar config={{ fields, defaultFilters, onFiltersChange: setFilters }} />
      <output>{visible.length} results</output>
      <ul>{visible.map((story) => <li key={story.id}>{story.title}</li>)}</ul>
    </>
  );
}
```

## Filter inputs

`src/components/FilterControl.tsx` maps each `FilterBarItemType` to a control:

| Item type | Control |
|-----------|---------|
| `search` | `@publikit/ui` `SearchInput` |
| `dateRange` / `dateSingle` | `@publikit/ui` `DatePicker` (range / single; `granularity`, `showNavigation`) |
| `pill` | `@publikit/ui` `MultiToggle` (`multiSelect: false` for single choice) |
| `select` | `@publikit/ui` `Select` (`variant="pill"`) with `SelectClear` |
| `multiSelect` | `@publikit/ui` `MultiSelect`; `display: 'count'` (default) or `'badges'`, field `metadata.icon` on the trigger |
| `chips` | `@publikit/ui` `TagInput` |
| `rating` | `@publikit/ui` `Rating` (`max`, default 5) |
| `cascadeSelect` | `@publikit/ui` `Cascader` |
| `treeSelect` | `@publikit/ui` `TreeSelect` (nested `FilterOption.children`; `multiSelect`) |

`DefaultFilterConfig.visibleOptions` limits the options of any item, and
`showAllOption: false` drops an option with value `all`. Every input but
`Rating` renders with `variant="pill"`. `select` and `multiSelect` options show
the field's `metadata.renderOption`, else the option icon coloured by
`metadata.optionColors` (class names), else a colour dot.

## Custom filters

`FilterState.customFilters` holds the saved definitions and
`FilterState.activeCustomFilterIds` the ones applied; `filterItemsByCustomFilters`
(and `getActiveCustomFilters`) apply only those, combined with AND. A new
filter is applied as soon as it is created; applied filters show as chips in
the bar, whose X stops applying them. **Clear** resets every control and
applied filter but keeps the saved definitions. A filter saves only with a name
and complete rules in every branch (`isCustomFilterSavable`). A blank OR
branch would match everything in draft evaluation. Delete unused rows and
empty groups before saving. Deletion requires confirmation.

The add-filter and custom-filter editors are `@publikit/ui` `ExpandableDrawer`s;
each create, edit and delete saves at once.

## Host contract

| Prop | Purpose |
|------|---------|
| `config` | `fields`, `defaultFilters`, `initialFilters` (also seeds `customFilters` / `activeCustomFilterIds`), `onFiltersChange` |
| `config.initialLayout` / `config.onLayoutChange` | A stored layout (`FilterBarLayout`, i.e. `DefaultFilterConfig[]`) replacing `defaultFilters`, and the new layout after every add, edit, remove or move (`filterItemsToLayout`) |
| `labels` | Partial copy per section (`bar`, `inputs`, `addDrawer`, `customDrawer`, `filterTypes`, `colors`, `ruleBuilder`), merged onto `DEFAULT_FILTERS_BAR_LABELS` (`resolveFiltersBarLabels`); `{placeholder}` templates are filled by `formatLabel` |
| `locale` | A `DateLocale` from `@publikit/ui` (a date-fns locale fits) for date inputs; its `code` also formats lists (`Intl.ListFormat`) |
| `pinnedFilterIds` / `onTogglePin` | Pin state owned by the host; omit `onTogglePin` to hide pin controls |
| `activeCustomFilterIds` / `onActiveCustomFilterIdsChange` | Applied custom filters when the host controls them (e.g. a pinned chip elsewhere toggles one); changes from outside reach `onFiltersChange` too |
| `config.dateGranularity` | Overrides every date item's period unit (e.g. a calendar view mode) |

Changing `config.appId` starts a fresh bar. While the same app is mounted,
only changed values in `initialFilters` replace local edits. Use immutable
values and real `Date` objects for date inputs. The date locale also applies
to the rule editor inside the custom filters drawer.

Local layout changes survive option and field reloads. A changed saved layout
replaces the draft. Give each field a unique ID and list its supported controls
in `allowedFilterTypes`. Use an empty array for a field available only to custom
rules. Removing an item or changing its control type clears its old value.
Use the same field IDs in the host's filter logic.

The bar registers no agent actions automatically. Hosts using `@publikit/ui/agent`
can explicitly register permitted controls. Keep the final delete confirmation
under user control.

Filter state is held inside the bar and reported through `onFiltersChange`;
persisting it (URL, storage) is the host's job. The edit toggle is always
visible on touch screens and appears on hover or keyboard focus with a mouse;
**Done** leaves edit mode. `filterConditions` and `filterColors` (`class` dot,
`fillClass` tint) are the condition lists per field type and the custom-filter
palette.
