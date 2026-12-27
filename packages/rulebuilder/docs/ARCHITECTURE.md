# @publikit/rulebuilder Architecture

`@publikit/rulebuilder` provides a controlled editor and client-side evaluator for filters and search.
It composes components from `@publikit/ui` and helpers from `@publikit/utils`.

## Package Contract

The package owns:

- rule, condition, and value editor composition;
- ordered rule and nested-group rendering;
- AND/OR controls between ordered children;
- token-driven default styles;
- state helpers (`useRuleGroups`, `bindRuleGroupHandlers`, CRUD helpers);
- client-side evaluation (`evaluateRuleGroup(s)`, `strict`, golden fixtures);
- configurable labels, feature flags, class names, and icon slots.

The consumer owns:

- controlled `groups` state (or `useRuleGroups`);
- field and condition configuration;
- persistence and any SQL / server-side query generation;
- locale-specific labels and optional visual overrides.

Import `@publikit/ui/styles.css` followed by `@publikit/rulebuilder/styles.css`
in the Tailwind v4 stylesheet. The second import registers the package sources.
Narrow groups put the operator above the row to preserve editing space.

## Data Model

Each `RuleGroup` stores:

- `rules`: direct rules owned by the group;
- `groups`: direct nested groups;
- `order`: references to rules and groups in insertion order;
- `logic`: operators between adjacent ordered children.

`logic[i]` joins ordered child `i` to child `i + 1`. This single model handles
rule-to-rule, rule-to-group, and group-to-group relationships.

For legacy data without `order`, `getGroupChildren` falls back to rules first
and then nested groups. Consumers should use the exported helpers rather than
mutating arrays directly:

- `addRuleToGroup`
- `addNestedGroupToGroup`
- `removeRuleFromGroup`
- `removeNestedGroupFromGroup`
- `setChildLogic`
- `updateRuleInGroup`
- `countGroupConditions`
- `updateGroupById`

## Rendering Structure

`RuleBuilder` resolves labels, features, and default class names once, then
recursively renders `GroupEditor`.

`GroupEditor`:

1. resolves ordered children with `getGroupChildren`;
2. renders one `rule-group-child` wrapper per child;
3. renders the leading AND/OR control for every child after the first;
4. renders either `RuleEditor` or another `GroupEditor`;
5. exposes add-rule and add-group actions.

Hosts should wire mutations through `useRuleGroups` (local state) or
`bindRuleGroupHandlers` (parent-owned groups) instead of hand-rolling the six
callbacks. `DEFAULT_CONDITIONS_BY_TYPE` is the underscore condition catalog;
an empty `groups` array renders `EmptyState` (with optional `onAddGroup`).
Started-but-incomplete rules get a tinted row background, `data-incomplete` /
`aria-invalid`, and an `sr-only` description (`features.highlightIncomplete`,
default on). `useRuleGroups` also returns `onAddGroup` for the empty-state CTA.

`RuleEditor` composes field, condition, and value controls. `ValueEditor`
selects the appropriate UI component for the typed field contract:

- text and single-value number use `Input`; number `between` uses two inputs;
- single-choice select and boolean use `SelectField`;
- membership selectors, multi-select and option-backed tags use `MultiSelect` / `MultiToggle`;
- date uses `DatePicker`; `between` opens range mode automatically;
- `is_empty` / `is_not_empty` hide the value editor;
- freeform tags and multi-select fields without options use `TagInput`.

Date values use locale-neutral `YYYY-MM-DD` strings; date and number ranges use
an ordered string array. Tags always use `string[]`. This keeps the controlled
`Rule.value` shape serializable and evaluator-friendly. Evaluation treats
incomplete rules (including a one-sided range) as matching unless `strict`,
compares dates at day granularity, and unwraps domain objects as
`value → id → code`. Golden cases live in `fixtures/evaluate-cases.json`.

## Connector Layout

The default connector layout uses CSS custom properties declared on the
`rule-builder` root instead of duplicating positional constants:

- `--rb-gutter`: space reserved for connectors and logic controls;
- `--rb-child-gap`: vertical gap between ordered children;
- `--rb-row-anchor`: vertical connection point for each child;
- `--rb-branch-width` / `--rb-branch-offset`: horizontal branch geometry;
- `--rb-connector-tail`: continuation from one child to the next;
- `--rb-logic-offset`: horizontal position of the AND/OR control.

Consumers can override these variables through `classNames.root` while keeping
the connector relationships intact. Multi-line rules and nested groups use the
same fixed top anchor, so their changing height does not move the join point.

## Customization

- `labels` localizes all user-facing text, including AND/OR.
- `features` toggles optional behaviour such as nested groups.
- `classNames` extends semantic visual slots while retaining defaults.
- `slots` replaces action and multi-select icons.

Cross-feature UI or hooks must not be imported into this package. New optional
capabilities should be expressed through configuration, callbacks, feature
flags, or slots.

## Accessibility

Publikit UI controls provide keyboard and focus behaviour. Icon-only delete
actions have accessible labels, and selects receive names from their configured
labels. Consumers must provide translated labels when the interface locale is
not English.

## Verification

The package quality gates are:

```bash
bun run typecheck
bun run test
```

Tests cover child ordering, logic changes, nested groups, helper invariants,
labels, date serialization, freeform tag interactions, and core rendering. New
field editors should add interaction tests for their value shape and accessible
controls.
