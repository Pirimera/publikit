import type { ComponentProps } from 'react';
import { createParts } from '@ui-sdk/react/primitive';
import { timelineChart } from './timeline-chart-primitive';

const parts = createParts(timelineChart, { root: 'div', track: 'div', span: 'div' });

export type TimelineChartProps = ComponentProps<typeof parts.Root>;
export type TimelineChartTrackProps = ComponentProps<typeof parts.Track>;
export type TimelineChartSpanProps = ComponentProps<typeof parts.Span>;

/** Root of the day chart: holds spans, pointer draw and keyboard move/resize. */
function TimelineChart(props: TimelineChartProps) {
  return <parts.Root {...props} />;
}

/** One item row track that accepts drawn spans and hosts bars. */
function TimelineChartTrack(props: TimelineChartTrackProps) {
  return <parts.Track {...props} />;
}

/** A bar (or draw preview) on a track. */
function TimelineChartSpan(props: TimelineChartSpanProps) {
  return <parts.Span {...props} />;
}

export { TimelineChart, TimelineChartTrack, TimelineChartSpan };
