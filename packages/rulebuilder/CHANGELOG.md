# Changelog

All notable changes to `@publikit/rulebuilder` will be documented in this file.

## 2.2.0

### Patch Changes

- Updated dependencies [f72d254]
  - @publikit/ui@2.2.0
  - @publikit/utils@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [baa3c83]
  - @publikit/ui@2.1.0
  - @publikit/utils@2.1.0

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.
- Updated dependencies [680e107, 5639269]
  - @publikit/ui@2.0.0
  - @publikit/utils@2.0.0

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Added

- Optional `locale` for date controls in all rule groups, including nested groups.

### Fixed

- Preserve distinct rules and nested groups with the same ID, their order and keyboard focus.
- Reject invalid operators and impossible calendar days. Keep missing numbers distinct from zero.
- Apply fixed conditions consistently, support multiple membership values and keep optional style overrides.
- Use the real UI controls in interaction tests. Fit nested groups and range inputs in narrow containers.

### Added

- Rule evaluation for the builder's own schema: `evaluateRuleGroup`,
  `evaluateRuleGroups` (all groups must match), `getDefaultRuleFieldValue`
  (own-property path read, snake_case → camelCase fallback, prototype keys
  blocked) and `normalizeRuleCondition`, with `RuleEvaluationOptions` /
  `RuleFieldAccessor` for custom field access.
- Number `between` range editor (`labels.rangeFrom` / `rangeTo`) storing
  `[min, max]`.
- `isRangeCondition` helper for hosts that need single vs range value shape.
- `useRuleGroups` / `bindRuleGroupHandlers` for the six mutation callbacks.
- `DEFAULT_CONDITIONS_BY_TYPE` (underscore condition ids).
- Empty state when `groups` is empty (`labels.emptyMessage` / `addGroup`,
  optional `onAddGroup`).
- `is_empty` / `is_not_empty` conditions (value-less UI + evaluate + SQL).
- Optional `strict` evaluation mode (incomplete rules fail).
- Shared golden fixtures in `fixtures/evaluate-cases.json`.
- Incomplete-rule highlight (`features.highlightIncomplete`, `ruleIncomplete`
  class, `aria-invalid` / `incompleteRule` description).
- Interpolated `groupSummary` / `removeRuleNamed` label templates via
  `formatLabel`.
- `useRuleGroups` also returns `onAddGroup` (appends a seeded top-level group).
- Axe + RTL coverage for empty, incomplete, nested, and `is_empty` surfaces.

### Changed

- Incomplete rules use tinted row backgrounds (`bg-ring` / `bg-destructive`)
  instead of outline borders that fought focused inputs.
- `LogicSelect` always exposes a discernible name (selected AND/OR label as
  `placeholder` / `aria-label`).
- `between` opens date range mode from the condition itself; removed
  `Field.dateRangeConditions`.
- Incomplete `between` (one-sided or blank bound) passes, matching the incomplete-rule
  contract; date ordered comparisons are day-granular.
- Field change picks the first allowed condition; switching to/from `between`
  clears the value.
- Corrected the `repository.directory` field in `package.json`.
- Condition select resolves spaced legacy ids onto underscore options.
- Domain unwrap order matches SQL (`value → id → code`); whitespace-only
  expected values count as incomplete.
- Default rule/group chrome is lighter (no card shadow; softer borders).
- The `tags` value editor is the base `TagInput` in place of its own copy,
  so it behaves like every other tag field. `labels.removeTag` now names the
  tag through `{tag}` (default `Remove {tag}`) instead of having it appended.
- Refined the default UI with compact bordered rule rows, visual row grips,
  AND/OR connector rails, and card-style nested groups with condition counts.
- Updated default action and delete icons to better communicate rule and group
  operations while preserving slot overrides.
- Rules and nested groups now render in insertion order instead of always
  placing rules first, driven by the new `order` field on `RuleGroup`.
- `logic` now describes operators between ordered children rather than only
  between rules, so nested groups join their neighbour with AND/OR. Groups that
  contain only rules keep their existing `logic` semantics.
- `onLogicChange` receives the ordered child index whose leading operator
  changed.
- Replaced the standalone connector rail with linked per-child branches. The
  vertical spine now starts at the first child, ends at the last, and connects
  horizontally into every rule or nested group.
- Condition/operator controls now use dedicated compact pill styling and keep
  their dropdown width aligned with the closed trigger, visually separating
  them from field and value controls.
- Connector geometry now uses root-level `--rb-*` CSS custom properties instead
  of repeated positional utilities, making multi-line and nested layouts easier
  to tune without breaking branch alignment.
- Removed unused class-name slots (`groupNestedMarker`,
  `groupNestedMarkerDot`, `groupNestedList`, `ruleConnectorRail`,
  `selectTriggerMd`, `selectIcon`) and the unused `selectIcon` icon slot.
- `Field.type` now uses the exported `RuleBuilderFieldType` union instead of an
  unrestricted string.

### Added

- Added class-name slots for group summaries, nested lists, connector rails,
  logic controls, condition controls, row grips, and child wrappers.
- Added `group` and `conditions` labels plus a customizable `ruleMarkerIcon` slot.
- Replaced the drag-like grip affordance with a `ListFilter` rule marker so rows
  no longer imply reorder support.
- Added `logicAnd` and `logicOr` labels so AND/OR controls can be localized.
- Added first-class date editing with single/range `DatePicker` modes. Dates
  serialize as `YYYY-MM-DD`; range conditions configured through
  `dateRangeConditions` serialize as `[from, to]`.
- Added tags editing: option-backed tags use MultiSelect, while fields without
  options use a freeform chip editor with keyboard, paste, blur, and removal
  interactions.
- Added `order` on `RuleGroup` with `RuleGroupChildRef`/`RuleGroupChildType`.
- Added child helpers so consumers no longer duplicate index math:
  `getGroupChildren`, `addRuleToGroup`, `addNestedGroupToGroup`,
  `removeRuleFromGroup`, `removeNestedGroupFromGroup`, and `setChildLogic`.
- Added `updateRuleInGroup` for immutable direct-rule patches and
  `countGroupConditions` for recursive nested summaries.

## 0.1.0-beta.0 - 2026-06-21

### Changed

- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Dependencies target `@publikit/ui@^0.1.0-beta.0` and
  `@publikit/utils@^0.1.0-beta.0`.
- Published to npm with dist-tag **`beta`**.

## [1.1.0] - 2026-06-20

### Changed

- `RuleBuilder` now ships token-driven styled defaults built on
  `@publikit/ui` primitives.
- `classNames` remain supported as slot-level overrides instead of being
  required for every visual surface.
- Select, popover, checkbox, input, badge, and button surfaces now compose
  `@publikit/ui` components.

### Added

- `DEFAULT_RULE_BUILDER_CLASS_NAMES` and `resolveRuleBuilderClassNames` exports
  for consumers that need to inspect or extend the default styling contract.

## [1.0.1] - 2026-06-16

### Changed

- Dependency range now targets `@publikit/utils@^1.0.1`.

## [1.0.0] - 2026-06-16

Initial release of the headless/slot `@publikit/rulebuilder` package.

### Added

- Headless `RuleBuilder` with no bundled CSS and no `styles.css` export.
- Nested rule groups with AND/OR logic between rules.
- Configurable fields, conditions-by-type, and value editors (text, select,
  multi-select dropdown/toggle, boolean).
- `classNames` API for styling every visual slot from the consuming app.
- `labels` API for accessible action text.
- `features` API (`nestedGroups`).
- `slots` API for icon overrides.
- Radix Select, Popover, and Checkbox primitives for accessible behaviour.
- Helper exports: `createNewRule`, `createNewGroup`, `updateGroupById`,
  `toggleArrayValue`, `normalizeToArray`.
- `DEFAULT_RULE_BUILDER_LABELS` English fallbacks.
- Stable `data-slot` and state attributes.
- Shared class merging via `@publikit/utils`.
- Vitest test suite.
