# Changelog

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.0

### Patch Changes

- 680e107: Review the 2.x migration guide in `docs/migration.md` inside the installed package. The README lists exact install commands, peer versions and any required Tailwind imports.
- 5639269: Link each package to its source directory, README and shared issue tracker in Pirimera/publikit. Catalogs record the checkout commit.

## 2.0 migration notes

These notes describe changes in the source tree before the first coordinated 2.x release. See the [migration guide](../../docs/migration.md) for upgrade steps.

### Fixed

- `getRelativeTimeParts` / `formatRelativeTimeShort` no longer report zero of a
  unit: "now" lasts up to a minute (45–59s was "0 min"), 30 days is 1 month.
- `formatRelativeTimeShort` returns an empty string for an invalid date instead
  of "NaN yrs".
- `debounce` keeps a call made while the debounced function itself runs; it was
  dropped.
- `formatBytes` moves to the next unit when rounding reaches it ("1 MB", not
  "1024 KB") and no longer prints "512 undefined" for a fraction of a byte.
- `runWithConcurrency` runs one at a time when the pool size is not a number; it
  ran nothing and returned an array of holes.
- `formatDuration` without a `locale` always uses the digits 0–9, not those of
  the machine it runs on.

### Added

- `clamp(value, min, max)`.

### Removed

- `getDateKey` — unused, and its UTC day disagreed with `getDateGroup`'s local day.
- `getItemDate` / `getItemTitle` / `getItemLocation` / `getItemCategory` and
  `groupItems` moved to `@publikit/views`, the package that reads view items.
  `getItemCoordinates` moved to its only user (the map view); `getItemStatus`
  had none.
- `findScrollableParent` / `scrollToTop` moved to their only user (the application shell);
  they depended on a `@publikit/ui` selector.
- `HIDE_NATIVE_SCROLLBAR_CLASS` — use the `no-scrollbar` utility from
  `@publikit/ui` styles, which does the same.
- `formatRelativeTime` — a pass-through to date-fns `formatDistanceToNow`; call
  that directly.

### Changed

- **Breaking:** `getDateGroup` returns the new key `upcoming` for every day after
  today; future dates were `this-week`, however far away. Add a label for it.
- `runWithConcurrency` starts no further item after a rejection. Before, the
  remaining items still ran after the caller had received the error.
- `cn` 0.5, which needs Node 22 or newer. Custom `animate-*` classes are no longer
  merged with each other.
- Number and relative-time formatters are built once per locale and options
  instead of on every call.
- `cn` now re-exports the `cn` package (replaces `clsx` + `tailwind-merge`).

### Packaging

- **Breaking:** subpath exports are removed; import from the package entry.
- **Breaking:** ESM only; the CommonJS build is gone.
- The published package points at `dist/` again (`publishConfig`); the
  workspace keeps using `src/`. Before, a publish would have shipped `src/`
  with no build.
- Tests are type-checked.

## 0.1.0-beta.0 - 2026-06-21

### Added

- `toggleArrayValue` for immutable add/remove of a value in an array, plus the
  `@publikit/utils/array` subpath export. Replaces the copies that lived in
  `@publikit/ui` (MultiSelect), `@publikit/rulebuilder` and the app filters
  feature.

### Changed

- Coordinated beta release: version aligned to `0.1.0-beta.0` across all
  `@publikit/*` packages (pre-1.0.0).
- Published to npm with dist-tag **`beta`**.

## 1.0.1

### Changed

- Republished after standardising the package source layout.

## 1.0.0

### Added

- Initial release of `@publikit/utils` as a Publikit L0 foundation package.
- `cn` for `clsx` + `tailwind-merge` class-name composition.
- `ClassValue` type export for typed class-name composition.
- `debounce` with `cancel()` and `flush()` helpers.
- `getErrorMessage` for safe unknown error extraction.
- `formatBytes` and `calculateUsagePercentage` formatting utilities.
- Subpath exports: `@publikit/utils/cn`, `/async`, `/error`, and `/format`.
- `docs/PUBLISHING.md`.
- Coverage script.

### Changed

- Package metadata now points to `packages/utils`.
- README documents the L0 role and headless L2 usage.
- Test coverage now includes Tailwind conflict merging and additional edge cases.
