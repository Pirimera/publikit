import { useId } from 'react';
import { stackSpans } from '@ui-sdk/core';
import { elbowPath } from './edgePath';
import type { TimelineRowLayout } from './layout';
import type { TimelineChartSpan } from './timeline-chart-primitive';
import type { TimelineBar, TimelineEdge } from './types';

interface TimelineEdgesProps {
  edges: TimelineEdge[];
  barsById: Map<string, TimelineBar>;
  spans: TimelineChartSpan[];
  dayWidth: number;
  layoutById: Map<string, TimelineRowLayout>;
  chartHeight: number;
}

export function TimelineEdges({
  edges, barsById, spans, dayWidth, layoutById, chartHeight,
}: TimelineEdgesProps) {
  const markerId = useId();
  const criticalMarkerId = useId();
  if (edges.length === 0) return null;

  const byId = new Map(spans.map((span) => [span.id, span]));
  const stack = stackSpans(spans);
  function center(id: string) {
    const span = byId.get(id);
    const layout = span && layoutById.get(span.track);
    const lane = stack.get(id);
    if (!layout || !lane) return null;
    return layout.top + layout.height * (lane.lane + 0.5) / lane.lanes;
  }

  return (
    <svg
      height={chartHeight}
      className="absolute inset-0 w-full h-full pointer-events-none rtl:-scale-x-100"
      aria-hidden
    >
      <defs>
        <marker
          id={markerId}
          markerWidth="5"
          markerHeight="5"
          refX="4"
          refY="2.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L5,2.5 L0,5 Z" fill="hsl(var(--muted-foreground))" fillOpacity="0.7" />
        </marker>
        <marker
          id={criticalMarkerId}
          markerWidth="5"
          markerHeight="5"
          refX="4"
          refY="2.5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L5,2.5 L0,5 Z" fill="hsl(var(--destructive))" fillOpacity="0.9" />
        </marker>
      </defs>
      {edges.map((edge) => {
        const from = byId.get(edge.fromId);
        const to = byId.get(edge.toId);
        const y1 = center(edge.fromId);
        const y2 = center(edge.toId);
        if (!from || !to || y1 == null || y2 == null) return null;
        const x1 = from.end * dayWidth;
        const x2 = to.start * dayWidth;
        const onCritical = barsById.get(edge.fromId)?.critical && barsById.get(edge.toId)?.critical;

        return (
          <path
            key={edge.id}
            d={elbowPath(x1, y1, x2, y2, 10)}
            fill="none"
            stroke={onCritical ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))'}
            strokeWidth={onCritical ? 2 : 1.25}
            vectorEffect="non-scaling-stroke"
            strokeOpacity={onCritical ? 0.9 : 0.55}
            markerEnd={`url(#${onCritical ? criticalMarkerId : markerId})`}
          />
        );
      })}
    </svg>
  );
}
