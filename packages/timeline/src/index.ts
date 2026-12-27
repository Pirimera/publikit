/**
 * @publikit/timeline — day-based timeline / Gantt grid.
 *
 * Props-only: copy via `labels`, date formatting via `formatters`.
 * Hosts wire i18n and domain mapping (tasks, resources, …).
 *
 * @packageDocumentation
 */

export { createTimelineFormatters } from './formatters';
export { Timeline } from './Timeline';
export type { TimelineProps, TimelineHandle } from './Timeline';
export type { TimelineScale } from './layout';
export {
  DEFAULT_DAY_WIDTH,
  DEFAULT_LANE_HEIGHT,
  TIMELINE_SCALE_STEPS,
  adjacentScale,
  buildRowLayouts,
  laneCountsFromStack,
  resolveDayWidth,
} from './layout';
export {
  TimelineChart,
  TimelineChartTrack,
  TimelineChartSpan,
} from './TimelineChart';
export type {
  TimelineChartProps,
  TimelineChartTrackProps,
  TimelineChartSpanProps,
} from './TimelineChart';

export {
  startOfUtcDay,
  addUtcDays,
  resolveDateSpan,
  daysBetween,
  buildDayTicks,
  clampSpanToWindow,
  percentInWindow,
  computeCriticalPathIds,
  shiftSpanByDays,
  spanToStartDue,
  defaultTimelineWindow,
} from './math';
export type { TimelineSpan } from './math';

export type {
  TimelineRow,
  TimelineBar,
  TimelineBarTone,
  TimelineBarVariant,
  TimelineBarKind,
  TimelineBarRenderContext,
  TimelineRowLabelContext,
  TimelineRescheduleDetails,
  TimelineBand,
  TimelineMarker,
  TimelineEdge,
  TimelineLabels,
  TimelineFormatters,
  TimelineClassNames,
  TimelineSlots,
} from './types';

export {
  filterCollapsedRows,
  groupChildIds,
  groupSummarySpan,
  clampProgress,
} from './groupModel';

export { elbowPath } from './edgePath';
export { interactiveBarOrder, adjacentBarId } from './focus';
export { windowPanDelta } from './windowPan';

export { timelineBarToneClass, timelineBarClassName, CREATE_PREVIEW_CLASS } from './barStyles';
export {
  DEFAULT_NON_WORKING_DAYS,
  dayGridBackground,
  todayDayIndex,
} from './chartChrome';
