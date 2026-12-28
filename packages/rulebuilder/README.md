# @publikit/rulebuilder

Styled rule builder for custom filters, search builders, and similar UIs.

## Features

- **Styled defaults** — token-driven surfaces built on `@publikit/ui`
- **Slot overrides** — consumers can still override visuals via `classNames`
- **Controlled** — groups and rules managed by the parent
- **Ordered children** — rules and nested groups retain insertion order
- **Nested groups** — AND/OR logic between rules and groups
- **Localized labels** — all built-in text, including AND/OR, is configurable
- **Field types** — text, number, date, select, multi-select, boolean, and tags
- **Publikit UI components** — accessible selects, popovers, checkboxes, inputs, and buttons
- **Helpers** — group/rule CRUD, ordered-child logic, and recursive condition counts
- **Evaluation** — `evaluateRuleGroups` tests items against the groups client-side
- **Read-only mode** — `disabled` shows the rules with every control disabled

## Installation

Install `@publikit/rulebuilder` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles rulebuilder` to list the CSS imports.

Import `@publikit/ui/styles.css` and then `@publikit/rulebuilder/styles.css` once in the app Tailwind v4 stylesheet.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Quick Start

```tsx
import {
  DEFAULT_CONDITIONS_BY_TYPE,
  RuleBuilder,
  createNewGroup,
  useRuleGroups,
  type Field,
} from '@publikit/rulebuilder';

const fields: Field[] = [{ id: 'title', name: 'Title', type: 'text' }];

export function ArticleRules() {
  const state = useRuleGroups(() => [createNewGroup()]);
  return (
    <RuleBuilder {...state} fields={fields} conditionsByType={DEFAULT_CONDITIONS_BY_TYPE} />
  );
}
```

All six mutation callbacks are required. Prefer `useRuleGroups(initial)` for
local state (also returns `onAddGroup`), or `bindRuleGroupHandlers(update)` when
groups live in parent state. Hide the add-nested-group button with
`features={{ nestedGroups: false }}`. Started but incomplete rules get a tinted
row background by default (`highlightIncomplete: false` to turn off). Replace
icons through `slots`. An empty `groups` array shows an empty state; pass
`onAddGroup` (from the hook or your own setter) to seed a top-level group.

## Child Order and Logic

Group IDs must be unique in the tree. Rule IDs must be unique within their
owning group. A rule and a subgroup can share an ID. Editing keeps IDs stable.
Keyboard users land on the new field after adding a row and on a neighbouring
field or the add button after removal.

- `order` records children as inserted, so an added rule appears after existing
  nested groups instead of jumping above them. Groups without `order` fall back
  to rules first, then nested groups.
- `logic[i]` is the operator between ordered child `i` and `i + 1`, which means
  nested groups join their neighbour with AND/OR just like rules do.
- Use `getGroupChildren`, `addRuleToGroup`, `addNestedGroupToGroup`,
  `removeRuleFromGroup`, `removeNestedGroupFromGroup`, `setChildLogic`, and
  `updateRuleInGroup` to keep `order` and `logic` consistent.
- `countGroupConditions` counts rules recursively and is also used by nested
  group summaries.

## Connector Customization

Connector geometry is controlled by CSS custom properties on the root. Override
them through `classNames.root` instead of replacing individual positional
classes:

```tsx
<RuleBuilder
  {...props}
  classNames={{
    root: '[--rb-gutter:5rem] [--rb-row-anchor:1.5rem]',
  }}
/>
```

Available variables: `--rb-gutter`, `--rb-child-gap`, `--rb-row-anchor`,
`--rb-branch-width`, `--rb-branch-offset`, `--rb-connector-tail`, and
`--rb-logic-offset`.

All user-facing strings can be overridden through `labels` (defaults in
`DEFAULT_RULE_BUILDER_LABELS`), including `logicAnd` / `logicOr`,
`conditionLabel(conditionId)`, `groupSummary` (`{group}`, `{count}`,
`{conditions}`), `incompleteRule`, and `removeRuleNamed` (`{name}`).

## Field Types and Values

`Field.type` uses the exported `RuleBuilderFieldType` union:

- `text` stores a string.
- `number` uses a numeric input and stores its serialized string value. The
  `between` condition uses two inputs and stores `[min, max]`.
- `select` stores one option string for equality. Membership operators
  (`is_one_of`, `is_not_one_of`) accept multiple options. Switching back to
  equality clears a list with multiple entries. `optionLabels` maps values to display text.
- `multiSelect` stores `string[]`; use `multiSelectStyle: 'toggle'` for inline
  toggles instead of the default dropdown. Without preset options it accepts freeform tags.
- `boolean` stores `'true'` or `'false'`.
- `date` uses the `@publikit/ui` `DatePicker`. Pass a date-fns locale through the optional `locale` prop to format all date controls, including nested groups. Single dates are stored as
  `YYYY-MM-DD`; `between` automatically opens range mode and stores `[from, to]`.
- `tags` stores `string[]`. With `options`, it uses the multi-select editor (honouring `multiSelectStyle`); without
  `options`, it renders a freeform chip editor supporting Enter, comma, paste,
  blur, and Backspace.

Choosing a field picks its `staticCondition` or the first allowed condition.
A fixed condition overrides a saved operator both when editing and when evaluating
with field metadata. Switching a
condition between single-value and `between` clears the stored value so the
shape stays valid.

```tsx
const fields: Field[] = [
  { id: 'publishedAt', name: 'Published At', type: 'date' },
  { id: 'score', name: 'Score', type: 'number' },
  { id: 'tags', name: 'Tags', type: 'tags' },
];
```

## Evaluating Rules

`evaluateRuleGroups(item, groups, { fields, getFieldValue })` returns whether an
item matches every group (top-level groups are joined with AND).
`normalizeRuleCondition` maps condition ids and aliases (`is`, `eq`, `gt`, …) to
canonical ones (`equals`, `greater_than`, `between`, `includes_any`, …). The
default field accessor reads `field.id` from the item (snake_case falls back to
camelCase) and unwraps `{ code | id | value }` objects. Pass `getFieldValue` for
anything else.

### Evaluation rules

- Empty groups pass.
- Incomplete rules pass by default (missing field, condition, or value —
  including whitespace-only and one-sided `between`). Pass `{ strict: true }`
  to fail incomplete rules instead (JS-only; SQL stays draft-friendly).
- `is_empty` / `is_not_empty` need no value; the value editor is hidden.
- Unknown operators fail even with an empty value. With field metadata, ordered
  comparisons require a number or date, and `before` and `after` require dates.
  Missing values, blank strings and booleans never compare as numeric zero.
- Joins run left to right. Each join skips its right operand if the result
  is already known. Provide a side-effect-free accessor.
- Date comparisons use UTC days. Provide ISO dates, ISO timestamps with an explicit offset, epoch milliseconds or Date objects. A timestamp on the end day
  of a `between` range still matches.
- Domain objects unwrap as `value → id → code` (same as SQL).
- Top-level groups are always AND; `features.nestedGroups: false` only hides
  the add-nested control — existing nested groups still render and evaluate.

Condition ids in `DEFAULT_CONDITIONS_BY_TYPE` use underscores (`starts_with`,
`is_not`, `is_empty`). Spaced aliases still evaluate; the condition select maps
legacy spaced values onto the matching underscore option.

Golden cases: `fixtures/evaluate-cases.json` (also mirrored in Approvals
`approval-engine.json` where relevant).

```ts
const visible = items.filter((item) => evaluateRuleGroups(item, groups, { fields }));
```

## API Reference

`RuleBuilder` works without `classNames`. Use `RuleBuilderClassNames` for
slot-level overrides when a consuming app needs a custom surface.

Key `data-slot` values: `rule-builder`, `rule-group`, `rule-group-child`, `rule`,
`rule-logic`, `select-trigger`, `rule-value-input`, `tag-input`, `rule-add`,
`rule-delete`, `rule-group-add-nested`, `rule-group-remove`.

## Scripts

```bash
bun run typecheck
bun run test
```

## License

MIT
