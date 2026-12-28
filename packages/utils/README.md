# @publikit/utils

Framework-agnostic utility functions for Publikit packages and applications.

- **No React peer dependency** — safe for scripts, edge workers, and non-UI code
- **Tree-shakeable** — one ESM entry, `sideEffects: false`
- **L0 foundation** — shared helpers for L2 packages and consumer apps

## Installation

Install `@publikit/utils` from npm. Pin all direct Publikit dependencies to the same version.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `cn` | This package | MIT | Joins class names and resolves Tailwind conflicts |
| `date-fns` | This package | MIT | Calendar-correct time differences |

## Exports

| Export | Description |
|--------|-------------|
| `cn` | Merge Tailwind classes (conditional join + conflict resolution) |
| `ClassValue` | Type accepted by `cn` |
| `toggleArrayValue` | Immutably add or remove a value in an array |
| `debounce` | Debounce function calls (returned function has `cancel` / `flush`) |
| `runWithConcurrency` | Map async work over items with a fixed concurrency pool; results keep input order. A rejection stops the run: nothing further starts |
| `getErrorMessage` | Extract message from unknown errors |
| `formatBytes` | Human-readable byte sizes; pass `locale` for its decimal separator |
| `formatNumber` / `formatCompactNumber` | Locale number formatting (`1,234`, `1.2K`) via `Intl`; non-finite values format as 0. Pass `locale` when rendering on a server, or its own locale is used |
| `formatDuration` | Elapsed seconds as `m:ss` / `h:mm:ss`; pass `locale` for its digits |
| `calculateUsagePercentage` | Percentage capped at 100 |
| `clamp` | Keep a number within `[min, max]` |
| `formatRelativeTimeShort` | Compact relative time ("2 hr", "2 sa.") via `Intl` for `locale`, `style: 'short' \| 'narrow'`, overridable labels; empty for an invalid date |
| `getRelativeTimeParts` | Locale-agnostic `{ value, unit, tense }` for custom rendering |
| `getDateGroup` | Semantic bucket key: `upcoming`, `today`, `yesterday`, `this-week` (past 7 days), `this-month` (past 30 days), `older` |
| `getLocalizedText` | Text from a `{ lang: text }` locale map: requested language → `en` → first non-empty value → `fallback` |
| `localeCode` | Language code of a locale tag (`tr-TR` → `tr`, empty → `en`); use when writing a locale map key |
| `pseudoRandom` / `pseudoRandomBars` | Deterministic 0–1 values / bar heights from a seed for decorative visuals (keeps renders pure) |

### Dates and i18n

`getDateGroup` returns stable keys (not display strings) so consumers own the
labels and translations. `formatRelativeTimeShort` formats with `Intl` for the
given `locale` (English by default; partial `labels` override single units), and
`getRelativeTimeParts` exposes the raw `{ value, unit, tense }` when you need
full control:

```ts
const parts = getRelativeTimeParts(date); // { value: 2, unit: 'hour', tense: 'past' }
const label = formatRelativeTimeShort(date, { locale: 'tr' }); // "2 sa."
```

## Usage

```ts
import { cn, debounce, getErrorMessage, formatBytes } from '@publikit/utils';

const className = cn('px-4', isActive && 'bg-primary');
const onResize = debounce(() => measure(), 150);
const message = getErrorMessage(error, 'Something went wrong');
const size = formatBytes(1_048_576); // "1 MB"
```

## Role in Headless L2 Packages

Headless L2 modules use `cn` to merge consumer-provided `classNames` with
conditional state classes. Non-Tailwind consumers can ignore that merge behavior
and style stable `data-slot` attributes instead.

`formatBytes`, `calculateUsagePercentage`, and `getErrorMessage` are app-level
convenience utilities; they are kept framework-agnostic so they can be reused in
applications, scripts and workers.

## Related packages

- [`@publikit/hooks`](../hooks) — generic React hooks
- [`@publikit/ui`](../ui) — shared UI parts and components

## License

MIT
