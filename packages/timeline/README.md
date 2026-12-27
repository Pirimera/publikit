# @publikit/timeline

Day-based timeline / Gantt grid for Publikit hosts (Tasks Gantt, Resource planning, …).

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@ui-sdk/core` | This package | Apache-2.0 | `createSpans`: moving, resizing and drawing bars; same pin as `@publikit/ui` |
| `@ui-sdk/react` | This package | Apache-2.0 | Turns the chart primitive into React parts |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Usage

```tsx
import {
  Timeline,
  createTimelineFormatters,
  defaultTimelineWindow,
  resolveDateSpan,
} from '@publikit/timeline';

const formatters = useMemo(() => createTimelineFormatters(locale), [locale]);
const [range, setRange] = useState(() => defaultTimelineWindow());

<Timeline
  rows={[{ id: 'a', kind: 'item', label: 'Alice' }]}
  bars={[{
    id: 'b1',
    rowId: 'a',
    span: resolveDateSpan({ startDate, dueDate })!,
    label: 'Sprint prep',
  }]}
  windowStart={range.start}
  windowEnd={range.end}
  labels={{ prev: 'Previous', next: 'Next', today: 'Today', columnHeader: 'Name',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out' }}
  formatters={formatters}
  onWindowChange={setRange}
  canDrag
  canMoveRows
  onReschedule={(barId, startDate, dueDate, details) =>
    save(barId, startDate, dueDate, details?.rowId)
  }
  rtl={false}
/>
```

The built-in toolbar includes **− / +** zoom (month → week → day). Pass `labels.zoomIn` / `labels.zoomOut` for accessible names; listen with `onScaleChange` if the host keeps `scale` controlled.

Pass labels and data through props. Dragging, resizing and the bar keys are UI SDK `createSpans` (`@experimental` upstream), wired in `src/timeline-chart-primitive.ts`. Pass `rtl` for Arabic (time flows right-to-left; drag deltas and arrow keys follow the visual direction).

Style chrome with `className` / `classNames`. Replace or hide the toolbar with `slots.toolbar` (`false` hides it); put trailing hints in `slots.legend`. Colour bars with `tone` / `variant` (theme tokens) rather than ad-hoc palette classes. Use `kind: 'milestone'` for diamonds and `progress` (0–1) for completion fills. Collapse groups via `collapsedGroupIds` / `defaultCollapsedGroupIds` (summary bar while collapsed). Customise bar bodies with `slots.renderBar` and rich hovers with `slots.renderTooltip`. Zoom with the toolbar −/+ controls, or set `scale` (`day` / `week` / `month`) / `dayWidth` (px per day). Overlapping bars on a row pack into lanes. Rows virtualize while scrolling. A ref exposes `scrollToDate` / `scrollToBar` / `scrollToRow`. Non-working days default to Sat/Sun (`nonWorkingDays`); pass `[]` to disable. When building a custom chart layout, use the exported parts `TimelineChart`, `TimelineChartTrack`, `TimelineChartSpan`.

## Dates and ownership

The host supplies rows, unique bar IDs, labels and the visible window. Use UTC midnight for days. `createTimelineFormatters(locale)` formats Gregorian dates in UTC even when the device is west of Greenwich. Custom formatters should use UTC too.

| Input or callback | Last day |
| --- | --- |
| `bar.span`, bands, window, `onWindowChange`, `onCreateSpan` | Exclusive |
| `resolveDateSpan({ startDate, dueDate })`, `spanToStartDue`, `onReschedule`, `formatRange` | Inclusive |

For example, a one-day bar on March 8 ends at March 9 UTC. Moving that bar forward one day reports March 9 for both dates. Use `resolveDateSpan({ startDate, dueDate })` to put the result back into the chart. A single date becomes a one-day bar. Invalid dates return `null`. A reversed or invalid window renders the empty state.

The toolbar steps a week at a time. Today keeps the window length and puts today near its start or in the middle of a short range. `defaultTimelineWindow()` gives six weeks starting a week ago. Pass a stable `today` to share a reference day across server and client.

## Interaction

- Enable moves with `canDrag` and `onReschedule`. Drag a bar or one of its ends. Escape cancels. Left / Right move by a day. Shift changes only the end. Ctrl+Shift changes only the start. The arrows follow the visual direction. Hidden ends stay locked during resizing and moving preserves the full duration. Milestones and bars with `draggable: false` stay in place.
- Interactive bars share a tab stop. Up / Down focus the adjacent bar. With `canMoveRows`, they change the row and the callback receives `{ rowId }`. Use Shift+Up / Down for focus in this mode. A rejected save resets the preview. Report errors in your host and propagate the rejection. Set `labels.barPutBack` for cancellation messages.
- Enable creation with `canCreate` and `onCreateSpan`. Click a free day, drag across empty cells or press the row’s + button, extend with Left / Right (Shift moves a week) and press Enter. Escape cancels. Changing the window, hiding the row or disabling creation cancels a pending selection. Supply `labels.createSpan`, `labels.createSpanHint` and a row `name` for non-text labels.
- Use `onRowClick` and `slots.renderRowLabel` for row activation. Keep interactive controls outside the label. Hosts can open a date editor from `onBarClick` for single-tap editing.
- The sticky column uses up to 55% of the viewport. `labelWidth` defaults to 220 px, `minWidth` to 720 px and `rowHeight` to 36 px. Scrolling near the ends while dragging can move the date window. The ref methods respect reduced motion by default.
- Shaded `bands`, vertical `markers` and dependency `edges` are optional. Edges follow the current row and overlap lane. `computeCriticalPathIds` selects the longest connected chain and returns an empty set for cycles or graphs without edges. A milestone is shown only on its start day.

Other pure helpers (`startOfUtcDay`, `addUtcDays`, `daysBetween`, `buildDayTicks`, `shiftSpanByDays`, `clampSpanToWindow`, `percentInWindow`) are exported for hosts that map domain data.
