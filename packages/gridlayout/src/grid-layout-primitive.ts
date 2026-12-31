import {
  announce,
  bindDrag,
  createAutoScroll,
  createChange,
  css,
  definePrimitive,
  dragThreshold,
  elements,
  isRTL,
  live,
  prepareAnnouncements,
  settleDraft,
  type ChangeDetails,
} from '@ui-sdk/core';
import { arrangeLayout, changeItem } from './core/change';
import { verticalCompactor } from './core/compact';
import { limitPosition, limitSize, sizeRange } from './core/constraints';
import { clamp, layoutRows, samePlaces } from './core/geometry';
import { cellsToPixels, pixelsToCells } from './core/pixels';
import type {
  GridLayoutAxis,
  GridLayoutBox,
  GridLayoutCompactor,
  GridLayoutConstraint,
  GridLayoutEntry,
  GridLayoutMetrics,
  GridLayoutValue,
} from './core/types';
import { createGlide } from './glide';
import { DEFAULT_GRID_LAYOUT_LABELS, messageFrom } from './labels';

/** Why a layout changed: a pointer moved or resized an item, or a key did. */
export type GridLayoutReason = 'drag' | 'resize' | 'move-key' | 'resize-key';

/** A move or a resize that is going on. */
export type GridLayoutDraft = {
  /** The item that moves. */
  item: string;
  action: 'move' | 'resize';
  /** The layout as it would be if it ended now. */
  layout: GridLayoutValue;
};

/** What happened, for the text screen readers hear. Columns and rows count from 1. */
export type GridLayoutMessage = {
  type: 'grab' | 'move' | 'drop' | 'cancel' | 'resize' | 'edge';
  key: string;
  label: string;
  column: number;
  row: number;
  columns: number;
  rows: number;
};

export type GridLayoutOptions = {
  /** Where every item is. Pass it with `onValueChange` to control it. */
  value?: GridLayoutValue;
  defaultValue?: GridLayoutValue;
  /** Runs once when a move or a resize ends, with the whole layout and the `item` a person changed. */
  onValueChange?: (value: GridLayoutValue, details: ChangeDetails<GridLayoutReason> & { item: string }) => void;
  /** Runs as a move or a resize starts, on each cell it reaches, and with `null` when it ends. */
  onDraftChange?: (draft: GridLayoutDraft | null) => void;
  /** Defaults to 12. */
  cols?: number;
  /** The height of a row in pixels. Defaults to 150. */
  rowHeight?: number;
  /** Pixels between items, or between columns and between rows. Defaults to 10. */
  gap?: number | readonly [number, number];
  /** Rows an item may reach. Defaults to no limit. */
  maxRows?: number;
  /** How items close up. Defaults to `verticalCompactor`. */
  compactor?: GridLayoutCompactor;
  /** Limits on top of the grid's edges and each item's own sizes. */
  constraints?: readonly GridLayoutConstraint[];
  /** Whether items move. An item's `isDraggable` wins. Defaults to true. */
  canMove?: boolean;
  /** Whether items resize. An item's `isResizable` wins. Defaults to true. */
  canResize?: boolean;
  /** The edges and corners that resize an item. Defaults to `['se']`. */
  resizeHandles?: readonly GridLayoutAxis[];
  /**
   * Where a mouse or a pen can start a move: on a `GridLayoutHandle`, or
   * anywhere on the item but its controls. Defaults to `handle`.
   */
  dragFrom?: 'handle' | 'item';
  /** How many pixels a pointer moves before a press becomes a drag. Defaults to 3. */
  dragThreshold?: number;
  /** Nothing moves or resizes, whatever an item says. */
  disabled?: boolean;
  /** The text screen readers hear for each step. Defaults to English. */
  message?: (message: GridLayoutMessage) => string;
};

type ItemProps = {
  /** The item's key: the `i` of its entry in the layout. */
  value: string;
  /** Names the item, its move button and its resize control. */
  label?: string;
  /** Limits for this item, after the grid's. */
  constraints?: readonly GridLayoutConstraint[];
};

type Active = {
  key: string;
  action: 'move' | 'resize';
  by: 'pointer' | 'keyboard';
  /** The item's box when the change started. */
  origin: GridLayoutEntry;
  layout: GridLayoutValue;
  /** Dropped, and shown until the owner passes the new layout. */
  dropped?: boolean;
};

/** How far the pointer took the item from its cell, in pixels, and its size while it resizes. */
type Offset = { x: number; y: number; w?: number; h?: number };

type State = {
  value: GridLayoutValue;
  cols: number;
  rowHeight: number;
  gap: readonly [number, number];
  maxRows: number;
  compactor: GridLayoutCompactor;
  canMove: boolean;
  canResize: boolean;
  resizeHandles: readonly GridLayoutAxis[];
  dragFrom: 'handle' | 'item';
  disabled: boolean;
  active: Active | null;
  offset: Offset | null;
};

const defaultMessage = messageFrom(DEFAULT_GRID_LAYOUT_LABELS);
const DEFAULT_HANDLES: readonly GridLayoutAxis[] = ['se'];

/** Each layout's items by key. The parts of every item look theirs up on each step. */
const indexes = new WeakMap<GridLayoutValue, Map<string, GridLayoutEntry>>();

function find(layout: GridLayoutValue, key: string): GridLayoutEntry | undefined {
  let index = indexes.get(layout);
  if (!index) indexes.set(layout, (index = new Map(layout.map((item) => [item.i, item]))));
  return index.get(key);
}

/** What keeps its own press when the whole item can be dragged. */
const CONTROLS =
  'a[href],button,input,select,textarea,label,summary,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="slider"],[role="textbox"],[data-no-drag]';

const count = (value: number | undefined, fallback: number) =>
  value !== undefined && value >= 1 ? Math.floor(value) : fallback;

function settings(options: GridLayoutOptions): Omit<State, 'value' | 'active' | 'offset'> {
  const { gap = 10 } = options;
  return {
    cols: count(options.cols, 12),
    rowHeight: options.rowHeight ?? 150,
    gap: typeof gap === 'number' ? [gap, gap] : gap,
    maxRows: count(options.maxRows, Infinity),
    compactor: options.compactor ?? verticalCompactor,
    canMove: options.canMove !== false,
    canResize: options.canResize !== false,
    resizeHandles: options.resizeHandles ?? DEFAULT_HANDLES,
    dragFrom: options.dragFrom ?? 'handle',
    disabled: options.disabled === true,
  };
}

const place = ({ x, y, w, h }: GridLayoutBox) =>
  css({ 'grid-column': `${x + 1} / span ${w}`, 'grid-row': `${y + 1} / span ${h}` });

const arrows: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const gridLayout = definePrimitive({
  name: 'grid-layout',
  options: {
    value: 'value',
    defaultValue: 'value',
    onValueChange: 'callback',
    onDraftChange: 'callback',
    cols: 'number',
    rowHeight: 'number',
    gap: 'value',
    maxRows: 'number',
    compactor: 'value',
    constraints: 'value',
    canMove: 'boolean',
    canResize: 'boolean',
    resizeHandles: 'value',
    dragFrom: 'string',
    dragThreshold: 'number',
    disabled: 'boolean',
    message: 'action',
  },
  controlled: ['value'],
  live: ['offset'],
  state: (options: GridLayoutOptions): State => ({
    ...settings(options),
    value: options.value ?? options.defaultValue ?? [],
    active: null,
    offset: null,
  }),
  sync: (options) => ({
    ...settings(options),
    ...(options.value === undefined ? {} : { value: options.value }),
  }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);

    // Every part of a snapshot reads the same arranged layout.
    let arrangedFrom: State | undefined;
    let arranged: GridLayoutValue = [];
    const settled = (state: State): GridLayoutValue => {
      const from = arrangedFrom;
      if (
        !from ||
        from.value !== state.value ||
        from.cols !== state.cols ||
        from.maxRows !== state.maxRows ||
        from.compactor !== state.compactor
      ) {
        arranged = arrangeLayout(state.value, state);
        arrangedFrom = state;
      }
      return arranged;
    };
    const shown = (state: State) => state.active?.layout ?? settled(state);
    const entry = (state: State, key: string) => find(shown(state), key);

    const movable = (state: State, key: string) => {
      const item = entry(state, key);
      return item !== undefined && !state.disabled && !item.static && (item.isDraggable ?? state.canMove);
    };
    const resizable = (state: State, key: string) => {
      const item = entry(state, key);
      return item !== undefined && !state.disabled && !item.static && (item.isResizable ?? state.canResize);
    };

    const items = () => elements<{ value: string }>(context, 'item').map(({ el, key }) => ({ el, key }));
    const glide = createGlide(items);
    const following = () => {
      const { active } = store.get();
      return active?.by === 'pointer' && !active.dropped ? active.key : null;
    };

    let stopDrag: (() => void) | undefined;
    let stopSettling: (() => void) | undefined;
    context.onDestroy(() => {
      stopDrag?.();
      stopSettling?.();
      glide.stop();
    });

    const say = (type: GridLayoutMessage['type'], key: string, item = entry(store.get(), key)) => {
      if (!item) return;
      const message: GridLayoutMessage = {
        type,
        key,
        label: context.props<ItemProps>('item', key)?.label ?? key,
        column: item.x + 1,
        row: item.y + 1,
        columns: item.w,
        rows: item.h,
      };
      announce((context.options().message ?? defaultMessage)(message), {
        priority: 'assertive',
        doc: context.element('root')?.ownerDocument,
      });
    };

    /** The grid's constraints, then the item's own. */
    const constraintsOf = (key: string) => [
      ...(context.options().constraints ?? []),
      ...(context.props<ItemProps>('item', key)?.constraints ?? []),
    ];

    /** The grid in its own pixels, which a zoomed parent shows larger or smaller. */
    const measure = (layout: GridLayoutValue) => {
      const { cols, maxRows, rowHeight, gap } = store.get();
      const root = context.element('root');
      const style = root?.ownerDocument.defaultView?.getComputedStyle(root);
      const inset = (...sides: string[]) => sides.reduce((sum, side) => sum + (parseFloat(side) || 0), 0);
      const metrics: GridLayoutMetrics = {
        cols,
        maxRows,
        rowHeight,
        gap,
        width: Math.max(0, (root?.clientWidth ?? 0) - inset(style?.paddingLeft ?? '', style?.paddingRight ?? '')),
        height: Math.max(0, (root?.clientHeight ?? 0) - inset(style?.paddingTop ?? '', style?.paddingBottom ?? '')),
        layout,
      };
      const scale = root?.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
      return { root, metrics, scale: scale || 1, rtl: root ? isRTL(root) : false };
    };

    const draftOf = ({ key, action, layout }: Active): GridLayoutDraft => ({ item: key, action, layout });

    function begin(key: string, action: Active['action'], by: Active['by']): Active | undefined {
      const state = store.get();
      const origin = entry(state, key);
      if (!origin || !(action === 'move' ? movable : resizable)(state, key)) return undefined;
      stopSettling?.();
      const active: Active = { key, action, by, origin, layout: shown(state) };
      store.set({ active });
      context.options().onDraftChange?.(draftOf(active));
      return active;
    }

    /** Shows the layout a step makes. A step the grid has no room for changes nothing. */
    function step(start: GridLayoutValue, box: GridLayoutBox): boolean {
      const { active } = store.get();
      if (!active) return false;
      const layout = changeItem(start, active.key, box, store.get());
      if (!layout || samePlaces(layout, active.layout)) return false;
      glide.capture(following);
      const next = { ...active, layout };
      store.set({ active: next });
      context.options().onDraftChange?.(draftOf(next));
      return true;
    }

    function end(start: GridLayoutValue, commit: boolean, reason: GridLayoutReason, event?: Event) {
      const { active, offset } = store.get();
      if (!active || active.dropped) return;
      const { key, layout } = active;
      glide.capture(following, offset ? { key, x: offset.x, y: offset.y } : undefined);
      const before = store.get().value;
      const changed = commit && !samePlaces(layout, start);
      context.options().onDraftChange?.(null);
      if (!changed || !change('value', layout, { reason, event, item: key })) {
        store.set({ active: null, offset: null });
        return;
      }
      const dropped: Active = { ...active, dropped: true };
      store.set({ active: dropped, offset: null });
      stopSettling = settleDraft(
        store,
        () => store.get().value,
        before,
        () => {
          if (store.get().active === dropped) store.set({ active: null });
        },
      );
    }

    // The layout a keyboard move started from.
    let grabbedFrom: GridLayoutValue = [];
    const grabbed = (state: State, key?: string) => {
      const { active } = state;
      return active?.by === 'keyboard' && !active.dropped && (key === undefined || active.key === key);
    };

    function cancelMove() {
      const { active } = store.get();
      if (!active || !grabbed(store.get())) return;
      end(grabbedFrom, false, 'move-key');
      say('cancel', active.key);
    }

    // An owner that swaps the layout, or stops moves, ends the one going on.
    context.onOptions((_options, synced) => {
      const state = store.get();
      const next = { ...state, ...synced };
      if (state.active && !state.active.dropped) {
        const { key, action } = state.active;
        const allowed = action === 'move' ? movable : resizable;
        const moved = next.value !== state.value && !samePlaces(next.value, state.value);
        if (moved || next.cols !== state.cols || !allowed({ ...next, active: null }, key)) {
          stopDrag?.();
          if (store.get().active) end(state.active.layout, false, 'drag');
        }
      } else if (next.value !== state.value || next.compactor !== state.compactor) {
        glide.capture(following);
      }
    });

    return {
      shown,
      entry,
      movable,
      resizable,
      grabbed,

      /** Where an item sits: its first cell while a pointer drags it, else its cell in the layout shown. */
      placeOf(state: State, key: string) {
        const { active } = state;
        const item = active?.key === key && active.by === 'pointer' && !active.dropped ? active.origin : entry(state, key);
        return item ? place(item) : undefined;
      },

      /** Follows a press on a handle, or on the item, and moves or resizes it. */
      pointerdown(event: PointerEvent, key: string, action: Active['action'], axis: GridLayoutAxis = 'se') {
        const el = context.element('item', key);
        const { active } = store.get();
        if (!el || event.button !== 0 || event.defaultPrevented || (active && !active.dropped)) return;
        stopDrag?.();
        const reason = action === 'move' ? 'drag' : 'resize';
        let start: GridLayoutValue = [];
        let from: { x: number; y: number } | undefined;
        let last = { x: event.clientX, y: event.clientY };
        let grid = measure(start);

        // Measured from the grid's corner where rows start, so scrolling counts as moving.
        const local = ({ x, y }: { x: number; y: number }) => {
          const rect = grid.root?.getBoundingClientRect();
          if (!rect) return { x: 0, y: 0 };
          return { x: (grid.rtl ? rect.right - x : x - rect.left) / grid.scale, y: (y - rect.top) / grid.scale };
        };

        const track = () => {
          const { active: now } = store.get();
          if (!now || now.dropped || !from) return;
          const { metrics } = grid;
          const { origin } = now;
          const at = local(last);
          const dx = at.x - from.x;
          const dy = at.y - from.y;
          const box = cellsToPixels(origin, metrics);
          const constraints = constraintsOf(key);
          const across = (value: number) => (grid.rtl ? -value : value);
          if (action === 'move') {
            store.set({ offset: { x: across(dx), y: dy } });
            const to = pixelsToCells({ ...box, x: box.x + dx, y: box.y + dy }, metrics);
            step(start, { ...limitPosition(origin, to, constraints, metrics), w: origin.w, h: origin.h });
            return;
          }
          const range = sizeRange(origin, axis, metrics);
          const least = cellsToPixels({ ...origin, w: range.minW, h: range.minH }, metrics);
          const most = cellsToPixels({ ...origin, w: range.maxW, h: range.maxH }, metrics);
          const growX = axis.includes('e') ? dx : axis.includes('w') ? -dx : 0;
          const growY = axis.includes('s') ? dy : axis.includes('n') ? -dy : 0;
          const width = clamp(box.width + growX, least.width, most.width);
          const height = clamp(box.height + growY, least.height, most.height);
          store.set({
            offset: {
              x: axis.includes('w') ? across(box.width - width) : 0,
              y: axis.includes('n') ? box.height - height : 0,
              w: width,
              h: height,
            },
          });
          step(start, limitSize(origin, axis, pixelsToCells({ ...box, width, height }, metrics), constraints, metrics));
        };

        const scroll = createAutoScroll({ onScroll: track, ignore: () => el });
        const unbind = bindDrag(el, event, {
          threshold: context.options().dragThreshold ?? dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            const begun = begin(key, action, 'pointer');
            if (!begun) return false;
            start = begun.layout;
            grid = measure(start);
            from = local({ x: event.clientX, y: event.clientY });
            return undefined;
          },
          onMove: ({ x, y }) => {
            last = { x, y };
            scroll.update(x, y);
            track();
          },
          onEnd: (up, canceled) => {
            scroll.stop();
            stopDrag = undefined;
            if (from) end(start, !canceled, reason, up);
          },
        });
        stopDrag = () => {
          stopDrag = undefined;
          unbind();
          scroll.stop();
          if (from) end(start, false, reason);
        };
      },

      grab(key: string) {
        const { active } = store.get();
        if (active && !active.dropped) return false;
        const begun = begin(key, 'move', 'keyboard');
        if (!begun) return false;
        grabbedFrom = begun.layout;
        say('grab', key);
        return true;
      },

      drop(event?: Event) {
        const { active } = store.get();
        if (!active || !grabbed(store.get())) return;
        const item = entry(store.get(), active.key);
        end(grabbedFrom, true, 'move-key', event);
        say('drop', active.key, item);
      },

      cancelMove,

      /** Moves the picked-up item to the next place in a direction, past cells that change nothing. */
      moveBy(x: number, y: number) {
        const state = store.get();
        const { active } = state;
        if (!active || !grabbed(state)) return;
        const item = entry(state, active.key);
        if (!item) return;
        const { metrics } = measure(grabbedFrom);
        const constraints = constraintsOf(active.key);
        // Below every item one row is like the next.
        const rows = Math.max(layoutRows(active.layout), layoutRows(grabbedFrom)) + item.h + 1;
        const furthest = x ? (x < 0 ? item.x : metrics.cols - item.x - item.w) : y < 0 ? item.y : rows - item.y;
        for (let far = 1; far <= furthest; far++) {
          const to = limitPosition(item, { x: item.x + x * far, y: item.y + y * far }, constraints, metrics);
          const layout = changeItem(grabbedFrom, active.key, { ...to, w: item.w, h: item.h }, state);
          const landed = layout?.find((other) => other.i === active.key);
          if (!landed || (landed.x - item.x) * x + (landed.y - item.y) * y <= 0) continue;
          step(grabbedFrom, { ...to, w: item.w, h: item.h });
          say('move', active.key);
          return;
        }
        say('edge', active.key);
      },

      /** Moves the edges of an item by whole cells, in one change. */
      resizeBy(key: string, axis: GridLayoutAxis, x: number, y: number, event?: Event) {
        const { active } = store.get();
        if (active && !active.dropped) return;
        const begun = begin(key, 'resize', 'keyboard');
        if (!begun) return;
        const { origin, layout: start } = begun;
        const to = {
          w: origin.w + (axis.includes('e') ? x : axis.includes('w') ? -x : 0),
          h: origin.h + (axis.includes('s') ? y : axis.includes('n') ? -y : 0),
        };
        const moved = step(start, limitSize(origin, axis, to, constraintsOf(key), measure(start).metrics));
        const item = entry(store.get(), key);
        end(start, moved, 'resize-key', event);
        say(moved ? 'resize' : 'edge', key, item);
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { layout: GridLayoutValue; active: string | null }>({
      role: 'list',
      state: (state, { api }) => ({
        layout: api.shown(state),
        active: state.active && !state.active.dropped ? state.active.key : null,
      }),
      attrs: (state) => ({
        'data-active': state.active && !state.active.dropped ? state.active.action : undefined,
        style: css({
          display: 'grid',
          'grid-template-columns': `repeat(${state.cols}, minmax(0, 1fr))`,
          'grid-auto-rows': `${state.rowHeight}px`,
          'column-gap': `${state.gap[0]}px`,
          'row-gap': `${state.gap[1]}px`,
        }),
      }),
      bind: (el) => prepareAnnouncements(el.ownerDocument),
    }),
    item: slot<
      ItemProps,
      { dragging: boolean; resizing: boolean; grabbed: boolean; resizeHandles: readonly GridLayoutAxis[] }
    >({
      role: 'listitem',
      props: { value: 'string', label: 'string', constraints: 'value' },
      state: (state, { api, key }) => {
        const active = state.active?.key === key && !state.active.dropped ? state.active : null;
        return {
          dragging: active?.by === 'pointer' && active.action === 'move',
          resizing: active?.by === 'pointer' && active.action === 'resize',
          grabbed: api.grabbed(state, key),
          resizeHandles: api.resizable(state, key)
            ? (api.entry(state, key)?.resizeHandles ?? state.resizeHandles)
            : [],
        };
      },
      attrs: (state, { api, key, props }) => {
        const active = state.active?.key === key && !state.active.dropped ? state.active : null;
        return {
          'aria-label': props.label,
          'data-dragging': active?.by === 'pointer' && active.action === 'move' ? '' : undefined,
          'data-resizing': active?.by === 'pointer' && active.action === 'resize' ? '' : undefined,
          'data-grabbed': active?.by === 'keyboard' && active.action === 'move' ? '' : undefined,
          'data-static': api.entry(state, key)?.static ? '' : undefined,
          'data-drag-from': state.dragFrom === 'item' && api.movable(state, key) ? 'item' : undefined,
          style: api.placeOf(state, key),
        };
      },
      live: live((state, { key }) => {
        const { active, offset } = state;
        if (active?.key !== key || active.dropped || !offset) return {};
        return {
          style: css({
            '--grid-layout-x': `${offset.x}px`,
            '--grid-layout-y': `${offset.y}px`,
            '--grid-layout-w': offset.w === undefined ? undefined : `${offset.w}px`,
            '--grid-layout-h': offset.h === undefined ? undefined : `${offset.h}px`,
          }),
        };
      }),
      on: {
        pointerdown: (event, { api, key, el, store }) => {
          const { target } = event;
          // Touch scrolls the page from the item and drags from a handle.
          if (store.get().dragFrom !== 'item' || event.pointerType === 'touch' || !(target instanceof Element)) return;
          const control = target.closest(CONTROLS);
          if (control && el?.contains(control) && control !== el) return;
          if (target.closest('[data-slot="grid-layout-item"]') !== el) return;
          api.pointerdown(event, key, 'move');
        },
      },
    }),
    handle: slot<{ value?: string }, { grabbed: boolean }>({
      props: { value: { kind: 'string', from: 'item', required: true } },
      state: (state, { api, key }) => ({ grabbed: api.grabbed(state, key) }),
      attrs: (state, { api, key }) => ({
        type: 'button',
        'aria-pressed': String(api.grabbed(state, key)),
        'data-grabbed': api.grabbed(state, key) ? '' : undefined,
        disabled: api.movable(state, key) ? undefined : '',
      }),
      // Space and Enter are handled in keydown, so this only hears a click
      // without a pointer: a screen reader's activation.
      press: ({ api, key, store }, event) => {
        if (event instanceof MouseEvent && event.detail > 0) return;
        if (api.grabbed(store.get(), key)) api.drop(event);
        else api.grab(key);
      },
      on: {
        pointerdown: (event, { api, key }) => api.pointerdown(event, key, 'move'),
        keydown: (event, { api, key, store, el }) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          const up = api.grabbed(store.get(), key);
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            if (event.repeat) return;
            if (up) api.drop(event);
            else api.grab(key);
            return;
          }
          if (!up) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            api.cancelMove();
            return;
          }
          const arrow = arrows[event.key];
          if (!arrow || !el) return;
          event.preventDefault();
          api.moveBy(isRTL(el) ? -arrow[0] : arrow[0], arrow[1]);
          keepInView(el);
        },
        // Firefox clicks a button when Space comes up even though its keydown
        // was handled: without this, Space would pick the item up and drop it.
        keyup: (event) => {
          if (event.key === ' ') event.preventDefault();
        },
        // Focus went elsewhere in the page: put the item back. Another window
        // leaves the handle the page's active element.
        blur: (_event, { api, key, store, el }) => {
          if (el && el.ownerDocument.activeElement !== el && api.grabbed(store.get(), key)) api.cancelMove();
        },
      },
    }),
    resizer: slot<{ value?: string; axis: GridLayoutAxis }>({
      props: { id: 'string', value: { kind: 'string', from: 'item', required: true }, axis: 'string' },
      attrs: (_state, { props }) => ({ type: 'button', 'data-axis': props.axis }),
      on: {
        pointerdown: (event, { api, props }) => api.pointerdown(event, props.value ?? '', 'resize', props.axis),
        keydown: (event, { api, props, el }) => {
          const arrow = arrows[event.key];
          if (!arrow || !el || event.altKey || event.ctrlKey || event.metaKey) return;
          event.preventDefault();
          api.resizeBy(props.value ?? '', props.axis, isRTL(el) ? -arrow[0] : arrow[0], arrow[1], event);
          keepInView(el);
        },
      },
    }),
    placeholder: slot({
      present: (state) => state.active?.by === 'pointer' && !state.active.dropped,
      attrs: (state, { api }) => {
        const item = state.active ? api.entry(state, state.active.key) : undefined;
        return { 'aria-hidden': 'true', style: item ? place(item) : undefined };
      },
    }),
  }),
  agent: { actions: [] },
});

/** Scrolls a control that a key moved back into view, once the move rendered. */
function keepInView(el: HTMLElement): void {
  el.ownerDocument.defaultView?.requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
}

export { gridLayout };
