import {
  createSpans,
  definePrimitive,
  isRTL,
  spansMessage,
  stackSpans,
  type Span,
  type SpanAction,
  type SpansDraft,
  type SpansMessage,
} from '@ui-sdk/core';

/** A bar on the chart, in days from the window's first day. `end` is exclusive. */
type TimelineChartSpan = Span & {
  /** Stays where it is. */
  locked?: boolean;
  clippedStart?: boolean;
  clippedEnd?: boolean;
};

/** The id of the span being drawn, until its owner adds a bar for it. */
const DRAWN_SPAN_ID = 'timeline-chart-drawn';

type TimelineChartOptions = {
  /** The bars in view. The owner changes them: the chart only asks. */
  value?: TimelineChartSpan[];
  /** How many days the tracks run. */
  days?: number;
  /** Bars can be moved and resized. */
  canMove?: boolean;
  /**
   * Bars may change track (row) by drag or ArrowUp/Down.
   * When false, drafts keep their original track and Up/Down are left to the host (roving focus).
   */
  canMoveRows?: boolean;
  /** Dragging on an empty stretch of a track draws a span. */
  canDraw?: boolean;
  /** Asks for a bar's new days (and optional track), after a drag or an arrow key. */
  onSpanMove?: (span: { id: string; start: number; end: number; track: string }) => void;
  /** Asks for a new bar on `track`, after it was drawn. */
  onSpanDraw?: (span: { track: string; start: number; end: number }) => void;
  /** What screen readers call a bar, like `"Layout, 3 Dec – 9 Dec"`. */
  spanLabel?: (span: TimelineChartSpan) => string | undefined;
  /** The text screen readers hear for each change. Defaults to English. */
  message?: (message: SpansMessage<TimelineChartSpan>) => string;
  /**
   * When `canMoveRows` is false, ArrowUp/Down ask the host to move focus to another bar
   * (`before` = up, `after` = down).
   */
  onNavigateBars?: (fromId: string, direction: 'before' | 'after') => void;
};

type TimelineChartState = {
  value: TimelineChartSpan[];
  draft: SpansDraft<TimelineChartSpan> | null;
};

/**
 * The bars to render. When row moves are off, a dragged bar keeps its original track
 * however far the pointer strays; when on, the draft track is shown live.
 */
function shownSpans(state: TimelineChartState, lockTrack: boolean): TimelineChartSpan[] {
  const { draft, value } = state;
  if (!draft) return value;
  if (draft.action === 'draw') return draft.spans;
  if (!lockTrack) return draft.spans;
  const track = value.find((span) => span.id === draft.id)?.track;
  return draft.spans.map((span) =>
    span.id === draft.id && track !== undefined && span.track !== track ? { ...span, track } : span,
  );
}

const timelineChart = definePrimitive({
  name: 'timeline-chart',
  options: {
    value: 'value',
    days: 'number',
    canMove: 'boolean',
    canMoveRows: 'boolean',
    canDraw: 'boolean',
    onSpanMove: 'callback',
    onSpanDraw: 'callback',
    spanLabel: 'action',
    message: 'action',
    onNavigateBars: 'callback',
  },
  state: (options: TimelineChartOptions): TimelineChartState => ({
    value: options.value ?? [],
    draft: null,
  }),
  sync: (options) => ({ value: options.value ?? [] }),
  api: (context) => {
    // Slot event/state/attrs contexts do not carry `options` — expose getters on api.
    const canMoveRows = () => context.options().canMoveRows === true;
    // All mounted slots share the same projection and stacking for a snapshot.
    let previous: TimelineChartState | undefined;
    let lockTrack = false;
    let projected: TimelineChartSpan[] = [];
    let byId = new Map<string, TimelineChartSpan>();
    let stack: ReturnType<typeof stackSpans> | undefined;
    const shown = (state: TimelineChartState) => {
      if (state !== previous || lockTrack !== !canMoveRows()) {
        previous = state;
        lockTrack = !canMoveRows();
        projected = shownSpans(state, lockTrack);
        byId = new Map(projected.map((span) => [span.id, span]));
        stack = undefined;
      }
      return projected;
    };
    const spans = createSpans<TimelineChartState, TimelineChartSpan>(context, {
      key: 'value',
      draft: 'draft',
      axis: 'x',
      min: () => 0,
      max: () => Math.max(1, context.options().days ?? 1),
      step: () => 1,
      // A click on an empty day draws that day.
      size: () => 1,
      // Viewport edge pan while dragging (ScrollArea / ancestors with overflow).
      createAutoScroll: { edge: 40, speed: 20 },
      set: (value, { id, action }) => {
        const options = context.options();
        const next = value.find((span) => span.id === id);
        if (!next) return false;
        if (action === 'draw') {
          // The owner adds the bar, often after a form: nothing is on the chart yet.
          if (!options.canDraw) return false;
          options.onSpanDraw?.({ track: next.track, start: next.start, end: next.end });
          return false;
        }
        const before = context.store.get().value.find((span) => span.id === id);
        if (!before || !options.canMove || before.locked || !options.onSpanMove) return false;
        // A drag can cross another track even when only its dates may change.
        const track = canMoveRows() ? next.track : before.track;
        if (before.start === next.start && before.end === next.end && before.track === track) return false;
        options.onSpanMove({ id, start: next.start, end: next.end, track });
        return true;
      },
      create: (span) => (context.options().canDraw ? { ...span, id: DRAWN_SPAN_ID } : null),
      disabled: (span) => context.options().canMove !== true || span.locked === true,
      label: (span) => context.options().spanLabel?.(span) ?? `${span.start} to ${span.end}`,
      message: (message) => (context.options().message ?? spansMessage)(message),
    });
    return {
      spans,
      canMoveRows,
      geometry: (state: TimelineChartState, id: string) => {
        const value = shown(state);
        stack ??= stackSpans(value);
        return { span: byId.get(id), stacked: stack.get(id) };
      },
      along: (event: KeyboardEvent, id: string) => {
        const state = context.store.get();
        const span = state.value.find((entry) => entry.id === id);
        if (!span || span.locked || !context.options().canMove || event.defaultPrevented) return;
        if (event.shiftKey && event.ctrlKey && !event.altKey && !event.metaKey) {
          event.preventDefault();
          if (span.clippedStart || state.draft) return;
          const rtl = event.target instanceof Element && isRTL(event.target);
          const delta = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : -1;
          spans.update(id, { start: span.start + delta });
          return;
        }
        if (event.shiftKey && span.clippedEnd) return;
        spans.keydown(event, id);
      },
      shownSpans: shown,
      navigateBars: (fromId: string, direction: 'before' | 'after') => {
        context.options().onNavigateBars?.(fromId, direction);
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { spans: TimelineChartSpan[]; drawing: boolean }>({
      state: (state, { api }) => ({
        spans: api.shownSpans(state),
        drawing: state.draft?.action === 'draw',
      }),
    }),
    track: slot<{ value: string }>({
      props: { value: 'string' },
      bind: (el, { api, key }) => api.spans.bindTrack(el, key),
      on: {
        pointerdown: (event, { api, key }) => api.spans.trackPointerdown(event as PointerEvent, key),
      },
    }),
    span: slot<{ value: string }, { action: SpanAction | null }>({
      props: { value: 'string' },
      state: (state, { api, key }) => ({ action: api.spans.action(state, key) ?? null }),
      attrs: (state, { api, key }) => {
        const { span, stacked } = api.geometry(state, key);
        const lane = stacked && stacked.lanes > 1 ? stacked : undefined;
        return {
          ...api.spans.spanAttrs(state, key),
          style: span ? api.spans.spanStyle(span, lane) : undefined,
        };
      },
      bind: (el, { api, key }) => api.spans.bindSpan(el, key),
      on: {
        pointerdown: (event, { api, key }) => api.spans.spanPointerdown(event as PointerEvent, key),
        keydown: (event, { api, key }) => {
          const { key: pressed } = event as KeyboardEvent;
          if (pressed === 'ArrowLeft' || pressed === 'ArrowRight') {
            api.along(event as KeyboardEvent, key);
            return;
          }
          if (pressed !== 'ArrowUp' && pressed !== 'ArrowDown') return;
          const keyboard = event as KeyboardEvent;
          if (keyboard.defaultPrevented || keyboard.metaKey || keyboard.altKey || keyboard.ctrlKey) return;
          if (api.canMoveRows() && !keyboard.shiftKey && api.spans.keydown(keyboard, key)) return;
          // Roving focus between bars (host moves tabindex / DOM focus).
          event.preventDefault();
          api.navigateBars(key, pressed === 'ArrowDown' ? 'after' : 'before');
        },
      },
    }),
  }),
  agent: { actions: [] },
});

export {
  DRAWN_SPAN_ID,
  timelineChart,
  type TimelineChartOptions,
  type TimelineChartSpan,
};
