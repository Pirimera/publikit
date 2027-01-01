# Changelog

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

- Add optional `scopeKey` to dispose of peeks, toast fallbacks and old callbacks on account changes. Register the presenter before mount effects.
- Track overlapping activity and countdown publishers separately. Bound long countdown timers and ignore invalid dates.
- Preserve the active peek during queue overflow, update waiting duplicates in place and release pauses when a trigger disappears.
- Fit toast content to the available width and keep keyboard focus visible.

- Upsert activities/countdowns in place so equal-priority updates keep publish order (no remove+re-add on every content change).
- Pause peek advancement while any `expandPanel` activity is present; resume remaining time when it clears.
- Reset the peek timer when the current peek is re-shown with the same `id`.
- Flush queued peeks to the toast fallback when the last presenter unmounts.
- Add `pausePeek` / `resumePeek` for hover/focus (WCAG 2.2.1).
- Keep countdowns for `LIVE_COUNTDOWN_GRACE_MS` after `startsAt`, then drop via a store timer; accept epoch ms for `startsAt`.
- Replace `LucideIcon` with generic `LiveActivityIcon`; drop the `lucide-react` peer dependency.
- Fix the package directory and homepage metadata.
- Expand store/hook/PeekToastCard coverage (including axe).

## 0.1.0-beta.0

- Extracted the live activity bus into its own package.
