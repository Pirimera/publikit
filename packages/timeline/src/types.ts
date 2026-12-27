import type { ReactNode } from 'react';
import type { TimelineSpan } from './math';

export interface TimelineRow {
  id: string;
  kind: 'group' | 'item';
  /** Sticky left-column content. */
  label: ReactNode;
  /**
   * Accessible name for the create button when `canCreate` is on.
   * Required when `label` is not a plain string (ReactNode).
   */
  name?: string;
  /**
   * Group rows only. When false, the group cannot collapse.
   * Default true for groups when the timeline allows collapsing.
   */
  collapsible?: boolean;
}

/** Semantic colour for a bar; maps to theme tokens (not raw Tailwind palette colours). */
export type TimelineBarTone = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'muted';

/** Fill style for a bar. Soft/outline suit status overlays (leave, tentative). */
export type TimelineBarVariant = 'solid' | 'soft' | 'outline';

/** `milestone` paints a diamond on the span start; `bar` is the default range. */
export type TimelineBarKind = 'bar' | 'milestone';

export interface TimelineBar {
  id: string;
  /** Must match a row with `kind: 'item'`. */
  rowId: string;
  span: TimelineSpan;
  label: string;
  title?: string;
  /** Replaces `label` for screen readers. */
  ariaLabel?: string;
  /** Theme tone. Default `default`. Prefer this over ad-hoc `className` colours. */
  tone?: TimelineBarTone;
  /** Fill style. Default `solid`. */
  variant?: TimelineBarVariant;
  /** Default `bar`. */
  kind?: TimelineBarKind;
  /** Completion from 0 to 1 (clamped). Ignored for milestones. */
  progress?: number;
  className?: string;
  selected?: boolean;
  /** Critical-path emphasis (thick start border); independent of `tone`. */
  critical?: boolean;
  /** When false, the bar is not draggable even if the chart allows drag. */
  draggable?: boolean;
}

export interface TimelineBand {
  id: string;
  span: TimelineSpan;
  title?: string;
  className?: string;
}

export interface TimelineMarker {
  id: string;
  at: Date;
  title?: string;
  className?: string;
}

/** Finish-to-start dependency (from bar finishes before to bar starts). */
export interface TimelineEdge {
  id: string;
  fromId: string;
  toId: string;
}

export interface TimelineLabels {
  prev: string;
  next: string;
  today: string;
  columnHeader: string;
  /** Accessible name for the toolbar zoom-in control (toward day scale). */
  zoomIn?: string;
  /** Accessible name for the toolbar zoom-out control (toward month scale). */
  zoomOut?: string;
  /** Read after a critical bar's name by screen readers (critical bars also get a thick start border). */
  criticalBar?: string;
  /** Read when a drag is cancelled and the bar goes back; gets the bar's name and days. */
  barPutBack?: (label: string) => string;
  /** Name of an item row's create button when `canCreate` (the row name follows, e.g. "New span: Layout"). */
  createSpan?: string;
  /** Read when keyboard creation starts: how to pick days, confirm and cancel. */
  createSpanHint?: string;
  /** Accessible name for collapsing a group (group name is appended). */
  collapseGroup?: string;
  /** Accessible name for expanding a group (group name is appended). */
  expandGroup?: string;
  /** Read after a milestone's name by screen readers. */
  milestone?: string;
}

export interface TimelineFormatters {
  /** Short day number in the header (e.g. "3"). */
  formatDay: (date: Date) => string;
  /** Month name in the header's month row (one cell per month, spanning its days). */
  formatMonth: (date: Date) => string;
  /** Inclusive range label in the toolbar. */
  formatRange: (start: Date, endInclusive: Date) => string;
}

export interface TimelineClassNames {
  root?: string;
  toolbar?: string;
  zoom?: string;
  zoomIn?: string;
  zoomOut?: string;
  empty?: string;
  scrollArea?: string;
  content?: string;
  labelColumn?: string;
  labelHeader?: string;
  labelRow?: string;
  labelRowButton?: string;
  chart?: string;
  dayHeader?: string;
  monthCell?: string;
  dayCell?: string;
  band?: string;
  marker?: string;
  dayGrid?: string;
  nonWorkingDay?: string;
  todayLine?: string;
  groupRow?: string;
  groupSummary?: string;
  track?: string;
  bar?: string;
  milestone?: string;
  createPreview?: string;
}

export interface TimelineBarRenderContext {
  interactive: boolean;
  draggable: boolean;
}

export interface TimelineRowLabelContext {
  creating: boolean;
  collapsed?: boolean;
}

export interface TimelineRescheduleDetails {
  /** Row the bar sits on after the change (may differ when `canMoveRows` is on). */
  rowId: string;
}

export interface TimelineSlots {
  /**
   * Replaces the built-in window toolbar (DatePicker range + optional legend).
   * Pass `false` to hide it.
   */
  toolbar?: ReactNode | false;
  /**
   * Shown on the trailing side of the built-in toolbar (e.g. critical-path hint).
   * Ignored when `toolbar` is replaced or hidden.
   */
  legend?: ReactNode;
  /** Replaces the default bar body (label / progress / milestone diamond). */
  renderBar?: (bar: TimelineBar, context: TimelineBarRenderContext) => ReactNode;
  /** Rich hover content; when set, the native `title` tooltip is not used. */
  renderTooltip?: (bar: TimelineBar) => ReactNode;
  /**
   * Label-column content for a row. Prefer non-interactive nodes here and use
   * `onRowClick` / the create control so the column never nests buttons.
   */
  renderRowLabel?: (row: TimelineRow, context: TimelineRowLabelContext) => ReactNode;
}
