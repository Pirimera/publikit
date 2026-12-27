import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import {
  Timeline,
  addUtcDays,
  computeCriticalPathIds,
  createTimelineFormatters,
  daysBetween,
  defaultTimelineWindow,
  resolveDateSpan,
  startOfUtcDay,
  type TimelineBand,
  type TimelineBar,
  type TimelineEdge,
  type TimelineFormatters,
  type TimelineLabels,
  type TimelineMarker,
  type TimelineRow,
} from '@publikit/timeline';
import { defineDemo, usePreviewEnv } from '../../kit';

const TODAY = startOfUtcDay(new Date());

/** Day `offset` from today, at UTC midnight. */
function day(offset: number): Date {
  return addUtcDays(TODAY, offset);
}

const LABELS: TimelineLabels = {
  prev: 'Previous week',
  next: 'Next week',
  today: 'Today',
  columnHeader: 'Work item',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
};

/** Formatters for the toolbar locale. The timeline works in UTC days, so they format in UTC too. */
function useFormatters(): TimelineFormatters {
  const { locale } = usePreviewEnv();
  return useMemo(() => createTimelineFormatters(locale), [locale]);
}

function useRtl(): boolean {
  return usePreviewEnv().dir === 'rtl';
}

interface PlanTask {
  id: string;
  rowLabel: string;
  group: 'editorial' | 'design' | 'launch';
  start: number;
  end: number;
}

const GROUP_LABELS: Record<PlanTask['group'], string> = {
  editorial: 'Editorial',
  design: 'Design',
  launch: 'Launch',
};

const PLAN_TASKS: PlanTask[] = [
  { id: 'research', rowLabel: 'Reader research', group: 'editorial', start: -5, end: -1 },
  { id: 'outline', rowLabel: 'Issue outline', group: 'editorial', start: 0, end: 3 },
  { id: 'drafts', rowLabel: 'Feature drafts', group: 'editorial', start: 4, end: 12 },
  { id: 'copyedit', rowLabel: 'Copy edit', group: 'editorial', start: 13, end: 16 },
  { id: 'moodboard', rowLabel: 'Cover moodboard', group: 'design', start: 1, end: 4 },
  { id: 'layout', rowLabel: 'Page layout', group: 'design', start: 10, end: 18 },
  { id: 'cover', rowLabel: 'Cover illustration, three alternative directions', group: 'design', start: 5, end: 9 },
  { id: 'proof', rowLabel: 'Print proof', group: 'launch', start: 19, end: 21 },
  { id: 'newsletter', rowLabel: 'Launch newsletter', group: 'launch', start: 20, end: 20 },
  { id: 'release', rowLabel: 'Release day', group: 'launch', start: 23, end: 23 },
];

const PLAN_EDGES: TimelineEdge[] = [
  { id: 'e1', fromId: 'research', toId: 'outline' },
  { id: 'e2', fromId: 'outline', toId: 'drafts' },
  { id: 'e3', fromId: 'drafts', toId: 'copyedit' },
  { id: 'e4', fromId: 'copyedit', toId: 'proof' },
  { id: 'e5', fromId: 'moodboard', toId: 'cover' },
  { id: 'e6', fromId: 'cover', toId: 'layout' },
  { id: 'e7', fromId: 'layout', toId: 'proof' },
  { id: 'e8', fromId: 'proof', toId: 'release' },
];

function planRows(tasks: PlanTask[]): TimelineRow[] {
  const rows: TimelineRow[] = [];
  for (const group of Object.keys(GROUP_LABELS) as PlanTask['group'][]) {
    rows.push({ id: `group-${group}`, kind: 'group', label: GROUP_LABELS[group] });
    for (const task of tasks.filter((entry) => entry.group === group)) {
      rows.push({ id: `row-${task.id}`, kind: 'item', label: <span className="truncate">{task.rowLabel}</span> });
    }
  }
  return rows;
}

function spanOf(task: PlanTask) {
  // Sample offsets are always valid, so a span always resolves.
  return resolveDateSpan({ startDate: day(task.start), dueDate: day(task.end) }) ?? { start: day(task.start), end: day(task.end + 1) };
}

function ProjectPlan() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => defaultTimelineWindow(TODAY));
  const [tasks, setTasks] = useState(PLAN_TASKS);
  const [selectedId, setSelectedId] = useState<string | null>('drafts');

  const criticalIds = useMemo(() => {
    const durations = Object.fromEntries(
      tasks.map((task) => {
        const span = spanOf(task);
        return [task.id, daysBetween(span.start, span.end)];
      }),
    );
    return computeCriticalPathIds(
      tasks.map((task) => task.id),
      durations,
      PLAN_EDGES,
    );
  }, [tasks]);

  const bars: TimelineBar[] = tasks.map((task) => ({
    id: task.id,
    rowId: `row-${task.id}`,
    span: spanOf(task),
    label: task.rowLabel,
    title: `${task.rowLabel}: ${formatters.formatRange(day(task.start), day(task.end))}`,
    selected: task.id === selectedId,
    critical: criticalIds.has(task.id),
    kind: task.id === 'release' ? 'milestone' : 'bar',
    progress: task.id === 'research' ? 1 : task.id === 'drafts' ? 0.55 : task.id === 'moodboard' ? 0.3 : undefined,
    draggable: task.id !== 'release',
  }));

  const bands: TimelineBand[] = [
    { id: 'freeze', span: { start: day(13), end: day(17) }, title: 'Content freeze' },
  ];
  const markers: TimelineMarker[] = [{ id: 'deadline', at: day(23), title: 'Print deadline' }];

  return (
    <div className="h-full">
      <Timeline
        rows={planRows(tasks)}
        bars={bars}
        bands={bands}
        markers={markers}
        edges={PLAN_EDGES}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={{
          ...LABELS,
          criticalBar: 'on the critical path',
          collapseGroup: 'Collapse',
          expandGroup: 'Expand',
          milestone: 'milestone',
        }}
        formatters={formatters}
        rtl={rtl}
        today={TODAY}
        canDrag
        defaultCollapsedGroupIds={['group-launch']}
        slots={{
          legend: criticalIds.size > 0
            ? <p className="text-xs text-muted-foreground">Red bars are on the critical path</p>
            : undefined,
          renderTooltip: (bar) => (
            <div className="space-y-1">
              <p className="font-medium">{bar.label}</p>
              {bar.progress != null ? <p>{Math.round(bar.progress * 100)}% complete</p> : null}
              {bar.kind === 'milestone' ? <p>Milestone</p> : null}
            </div>
          ),
        }}
        onWindowChange={setTimeWindow}
        onBarClick={setSelectedId}
        onReschedule={(barId, startDate, dueDate) => {
          const offset = (date: Date) => Math.round((date.getTime() - TODAY.getTime()) / 86_400_000);
          setTasks((current) =>
            current.map((task) =>
              task.id === barId ? { ...task, start: offset(startDate), end: offset(dueDate) } : task,
            ),
          );
        }}
      />
    </div>
  );
}

interface Booking {
  id: string;
  rowId: string;
  start: Date;
  endExclusive: Date;
}

const PEOPLE = ['Amara Okafor', 'Jonas Lindqvist', 'Mei Tanaka', 'Rafael Costa', 'Sofia Petrov'];

function CreateByDragging() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => ({ start: day(-3), end: day(18) }));
  const [bookings, setBookings] = useState<Booking[]>([
    { id: 'b1', rowId: 'person-0', start: day(0), endExclusive: day(3) },
    { id: 'b2', rowId: 'person-2', start: day(5), endExclusive: day(7) },
  ]);

  return (
    <div className="h-full">
      <Timeline
        rows={PEOPLE.map((name, index) => ({ id: `person-${index}`, kind: 'item' as const, label: name }))}
        bars={bookings.map((booking, index) => ({
          id: booking.id,
          rowId: booking.rowId,
          span: { start: booking.start, end: booking.endExclusive },
          label: `Leave ${index + 1}`,
        }))}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={{
          ...LABELS,
          columnHeader: 'Person',
          createSpan: 'New leave',
          createSpanHint: 'Arrow keys pick the days, Shift moves a week, Enter creates, Escape cancels.',
        }}
        formatters={formatters}
        rtl={rtl}
        canCreate
        canDrag
        canMoveRows
        onWindowChange={setTimeWindow}
        onCreateSpan={(rowId, start, endExclusive) =>
          setBookings((current) => [...current, { id: `b${current.length + 1}`, rowId, start, endExclusive }])
        }
        onReschedule={(barId, startDate, dueDate, details) => {
          setBookings((current) =>
            current.map((booking) =>
              booking.id === barId
                ? {
                    ...booking,
                    start: startDate,
                    endExclusive: addUtcDays(dueDate, 1),
                    rowId: details?.rowId ?? booking.rowId,
                  }
                : booking,
            ),
          );
        }}
      />
    </div>
  );
}

function ReadOnly() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => defaultTimelineWindow(TODAY));
  const tasks = PLAN_TASKS.slice(0, 5);

  return (
    <div className="h-full">
      <Timeline
        rows={tasks.map((task) => ({ id: `row-${task.id}`, kind: 'item' as const, label: task.rowLabel }))}
        bars={tasks.map((task) => ({
          id: task.id,
          rowId: `row-${task.id}`,
          span: spanOf(task),
          label: task.rowLabel,
          tone: task.id === 'moodboard' ? 'success' : 'default',
        }))}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={LABELS}
        formatters={formatters}
        rtl={rtl}
        onWindowChange={setTimeWindow}
      />
    </div>
  );
}

function Empty() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => defaultTimelineWindow(TODAY));

  return (
    <div className="h-full">
      <Timeline
        rows={[]}
        bars={[]}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={LABELS}
        formatters={formatters}
        rtl={rtl}
        onWindowChange={setTimeWindow}
        emptyState={
          <div className="text-center text-sm text-muted-foreground">
            <CalendarClock className="mx-auto mb-2 h-8 w-8" aria-hidden />
            No scheduled work in this range
          </div>
        }
      />
    </div>
  );
}

const MANY_ROWS: TimelineRow[] = Array.from({ length: 240 }, (_, index) => ({
  id: `row-${index}`,
  kind: 'item',
  label: `Shipment ${String(index + 1).padStart(3, '0')}`,
}));

const MANY_BARS: TimelineBar[] = MANY_ROWS.map((row, index) => {
  const start = (index * 7) % 30;
  return {
    id: `bar-${index}`,
    rowId: row.id,
    span: { start: day(start - 6), end: day(start - 6 + 2 + (index % 6)) },
    label: `Batch ${index + 1}`,
  };
});

function Compact() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => defaultTimelineWindow(TODAY));
  const tasks = PLAN_TASKS.slice(0, 6);

  return (
    <div className="h-full">
      <Timeline
        rows={tasks.map((task) => ({ id: `row-${task.id}`, kind: 'item' as const, label: <span className="truncate">{task.rowLabel}</span> }))}
        bars={tasks.map((task) => ({ id: task.id, rowId: `row-${task.id}`, span: spanOf(task), label: task.rowLabel }))}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={LABELS}
        formatters={formatters}
        rtl={rtl}
        rowHeight={28}
        labelWidth={140}
        minWidth={1200}
        onWindowChange={setTimeWindow}
      />
    </div>
  );
}

function ManyRows() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => defaultTimelineWindow(TODAY));

  return (
    <div className="h-full">
      <Timeline
        rows={MANY_ROWS}
        bars={MANY_BARS}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={{ ...LABELS, columnHeader: 'Shipment' }}
        formatters={formatters}
        rtl={rtl}
        onWindowChange={setTimeWindow}
      />
    </div>
  );
}

function ScalesAndOverlap() {
  const formatters = useFormatters();
  const rtl = useRtl();
  const [timeWindow, setTimeWindow] = useState(() => ({ start: day(-3), end: day(18) }));

  return (
    <div className="h-full">
      <Timeline
        scale="week"
        rows={[
          { id: 'studio', kind: 'item', label: 'Studio A' },
          { id: 'edit', kind: 'item', label: 'Edit bay' },
        ]}
        bars={[
          { id: 'b1', rowId: 'studio', span: { start: day(0), end: day(5) }, label: 'Shoot', tone: 'default' },
          { id: 'b2', rowId: 'studio', span: { start: day(2), end: day(7) }, label: 'Rehearsal', tone: 'warning', variant: 'soft' },
          { id: 'b3', rowId: 'edit', span: { start: day(4), end: day(10) }, label: 'Cut', tone: 'success' },
          { id: 'b4', rowId: 'edit', span: { start: day(6), end: day(9) }, label: 'Colour', tone: 'info', variant: 'soft' },
        ]}
        windowStart={timeWindow.start}
        windowEnd={timeWindow.end}
        labels={{ ...LABELS, columnHeader: 'Resource' }}
        formatters={formatters}
        rtl={rtl}
        today={TODAY}
        onWindowChange={setTimeWindow}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/timeline',
  title: 'Timeline',
  description:
    'A day-based Gantt grid: rows on the left, bars on a window of days. Copy, date formatting and the window are props; the chart reports drags and never stores a schedule.',
  covers: ['Timeline', 'TimelineChart', 'TimelineChartTrack', 'TimelineChartSpan'],
  stories: [
    {
      name: 'Project plan',
      description:
        'Groups (collapsible with summary bars), elbow dependency arrows, critical path, progress fills, a release milestone, rich tooltips, bands/markers, and drag to reschedule.',
      height: 560,
      render: ProjectPlan,
    },
    {
      name: 'Create by dragging',
      description:
        'Press a row’s + and use the arrows to select days. Enter creates and Escape cancels. On a bar, Left and Right move it, Shift adjusts the end and Ctrl+Shift adjusts the start. Up and Down change rows. Add Shift to focus another bar.',
      height: 320,
      render: CreateByDragging,
    },
    {
      name: 'Read-only',
      description: 'No drag, no click handler: bars are plain text, not buttons. One bar uses `tone="success"`.',
      height: 320,
      render: ReadOnly,
    },
    { name: 'Empty', description: 'No rows: the toolbar stays and `emptyState` fills the body.', height: 280, render: Empty },
    {
      name: 'Compact',
      description: '`rowHeight={28}`, `labelWidth={140}`, `minWidth={1200}`: shorter rows, a narrower label column, and the chart scrolls sideways below 1200px.',
      height: 280,
      render: Compact,
    },
    { name: 'Many rows', description: '240 rows with row virtualization in the internal scroller.', height: 560, render: ManyRows },
    {
      name: 'Scales & overlap',
      description: 'Toolbar −/+ zooms month↔week↔day; overlapping bars pack into lanes on the same row.',
      height: 360,
      render: ScalesAndOverlap,
    },
  ],
});
