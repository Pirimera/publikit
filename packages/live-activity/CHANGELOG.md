# Changelog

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
