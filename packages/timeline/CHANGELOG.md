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

### Fixed

- Keep the visible UTC day consistent across time zones, including Today in short windows. Ignore invalid dates and cancel stale keyboard selections.
- Preserve the full duration in the booking example and keep hidden ends locked. Maintain keyboard focus across virtual rows and rejected saves.
- Keep the label column visible in narrow layouts, mirror edge scrolling in RTL and attach dependency arrows to the correct lanes. Ignore unrelated bars in critical paths.

- The day chart no longer uses `role="grid"`. Bars are buttons, so a grid (which must own rows of cells) was an invalid tree; interactive bars share one tab stop.
- A bar tooltip trigger is named from the bar label (plus milestone and critical-path text when those apply).

### Added

- `createTimelineFormatters(locale)` for Gregorian dates in UTC, Ctrl+Shift+Left/Right to resize the start and Shift+Up/Down for focus when bars can change rows.

- Built-in toolbar **− / +** zoom (`scale` month ↔ week ↔ day); `labels.zoomIn` / `zoomOut`, `onScaleChange`, `adjacentScale` / `TIMELINE_SCALE_STEPS`.
- Exported chart parts: `TimelineChart`, `TimelineChartTrack`, `TimelineChartSpan`.
- `className` / `classNames` on `Timeline` for chrome styling (toolbar, labels, day cells, bars, …).
- `slots.toolbar`: replace the built-in toolbar, or pass `false` to hide it.
- `slots.legend`: trailing chrome on the built-in toolbar (replaces `labels.criticalPathHint`).
- `TimelineRow.name` for the create-button accessible name when `label` is a React node.
- Bar `tone` / `variant` (`default` | `success` | `warning` | `danger` | `info` | `muted` × `solid` | `soft` | `outline`).
- Today vertical line, weekend shading (`nonWorkingDays`, default Sat/Sun), CSS day grid.
- Visible band and marker title labels.
- `scale` (`day` | `week` | `month`) and `dayWidth` (px/day) for zoomed layouts.
- Overlapping bars pack into lanes (UI SDK `stackSpans`); row height grows with `laneHeight`.
- Row virtualization for large grids.
- Imperative handle: `scrollToDate`, `scrollToBar`, `scrollToRow`.
- `kind: 'milestone'` diamonds; `progress` (0–1) fill on bars.
- Collapsible groups with summary bars (`collapsedGroupIds` / `defaultCollapsedGroupIds`).
- Finish-to-start elbow dependency edges with arrowheads.
- `slots.renderBar` and `slots.renderTooltip`.
- Roving tabindex on interactive bars. ArrowUp/Down move focus unless `canMoveRows`.
- `canMoveRows` + `onReschedule(..., { rowId })` for cross-row drag/keys.
- Viewport edge auto-scroll (UI SDK) and date-window pan when scrolled to the end.
- `onRowClick` + `slots.renderRowLabel`; create uses a separate `+` control (no nested buttons).

### Changed

- Built-in toolbar is an internal `DatePicker` range control (week navigation, Today, calendar pick); `TimelineToolbar` is no longer exported — replace or hide via `slots.toolbar`.
- Split layout into `TimelineLabelColumn`, `TimelineDayHeader`, and `TimelineEdges`.
- Cancelled-drag announcements no longer fall back to hardcoded English; set `labels.barPutBack`.
- `computeCriticalPathIds` returns an empty set when there are no in-graph edges or the graph has a cycle (no longer paints the longest lone bar).
- Dependency edges follow live drag/resize draft positions.
- Markers use an exclusive window end (`day >= windowEnd` is out of range).
- A rejected `onReschedule` remounts the chart so a stuck draft clears.

### Removed

- Public `TimelineToolbar` export.
- Unused `lucide-react` peer dependency.
- `labels.criticalPathHint` — use `slots.legend` instead.
