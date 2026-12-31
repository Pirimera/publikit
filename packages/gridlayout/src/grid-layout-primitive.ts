import {
  announce,
  bindDrag,
  bindDragPreview,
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
  type DragPreview,
} from '@ui-sdk/core';
import { addItem, arrangeLayout, changeItem, placeItem, removeItem } from './core/change';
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
import { createVisit, type Group, type Member, type Visit, type Visitor } from './group';
import { DEFAULT_GRID_LAYOUT_LABELS, messageFrom } from './labels';

/**
 * Why a layout changed: a pointer moved or resized an item, a key did, an item
 * went to or came from elsewhere in the group, or the browser dropped something.
 */
export type GridLayoutReason = 'drag' | 'resize' | 'move-key' | 'resize-key' | 'transfer' | 'drop';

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
  type: 'grab' | 'move' | 'drop' | 'cancel' | 'resize' | 'edge' | 'enter';
  key: string;
  label: string;
  /** The name of the grid an item enters. */
  grid?: string;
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
  /** Nothing moves or resizes, whatever an item says, and nothing comes in. */
  disabled?: boolean;
  /** The grid's key in its `GridLayoutGroup`. Items go to and come from the other grids there that have one. */
  name?: string;
  /**
   * Whether an item from the group may come in. `from` is the `name` of its
   * grid, or `null` for a `GridLayoutSource`. Defaults to every item.
   */
  canAccept?: (item: GridLayoutEntry, from: string | null) => boolean;
  /**
   * Takes what the browser drags over the grid, like files or an element with
   * `draggable`. Return the item it becomes, with an `i` of its own, or
   * `null` to refuse it. Runs as a drag comes in, when only the types of its
   * data are known. Read the data from the `event` of `onValueChange`.
   */
  dropItem?: (event: DragEvent) => Omit<GridLayoutEntry, 'x' | 'y'> | null;
  /** The grids to share items with. `GridLayoutGroup` sets it. */
  group?: Group;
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
  /** From another grid, a source or the browser, so no item of this grid shows it. */
  foreign?: Visitor;
  /** A copy over the page follows the pointer, so the item itself only keeps the place. */
  floating?: boolean;
  /** Another grid shows it now. The layout is the one without it. */
  away?: boolean;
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
    name: 'string',
    canAccept: 'action',
    dropItem: 'action',
    group: 'value',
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
    /** The item's entry. One that another grid shows keeps its own, so its handle stays usable. */
    const entry = (state: State, key: string) => {
      const { active } = state;
      return find(shown(state), key) ?? (active?.away && active.key === key ? active.origin : undefined);
    };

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
    /** The item on its way through the other grids. */
    let visit: Visit | undefined;

    let stopDrag: (() => void) | undefined;
    let stopSettling: (() => void) | undefined;
    context.onDestroy(() => {
      stopDrag?.();
      visit?.leave();
      stopSettling?.();
      glide.stop();
    });

    const say = (type: GridLayoutMessage['type'], key: string, item = entry(store.get(), key), named?: string) => {
      if (!item) return;
      const message: GridLayoutMessage = {
        type,
        key,
        label: named ?? store.get().active?.foreign?.label ?? context.props<ItemProps>('item', key)?.label ?? key,
        ...(type === 'enter' ? { grid: gridName() } : {}),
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

    /** What screen readers call the grid. */
    const gridName = () => {
      const root = context.element('root');
      const by = root?.getAttribute('aria-labelledby')?.split(' ') ?? [];
      const named = by.map((id) => root?.ownerDocument.getElementById(id)?.textContent ?? '').join(' ');
      return named.trim() || (root?.getAttribute('aria-label') ?? context.options().name ?? '');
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
      const rtl = root ? isRTL(root) : false;
      return {
        root,
        metrics,
        scale: scale || 1,
        rtl,
        /** From the border of the grid to its first cell. */
        inset: {
          x: rtl
            ? inset(style?.paddingRight ?? '', style?.borderRightWidth ?? '')
            : inset(style?.paddingLeft ?? '', style?.borderLeftWidth ?? ''),
          y: inset(style?.paddingTop ?? '', style?.borderTopWidth ?? ''),
        },
      };
    };

    /** A point on the screen from the grid's corner where rows start, so scrolling counts as moving. */
    const localTo = ({ root, rtl, scale }: ReturnType<typeof measure>, { x, y }: { x: number; y: number }) => {
      const rect = root?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return { x: (rtl ? rect.right - x : x - rect.left) / scale, y: (y - rect.top) / scale };
    };

    const draftOf = ({ key, action, layout }: Active): GridLayoutDraft => ({ item: key, action, layout });

    function begin(key: string, action: Active['action'], by: Active['by'], floating?: boolean): Active | undefined {
      const state = store.get();
      const origin = entry(state, key);
      if (!origin || !(action === 'move' ? movable : resizable)(state, key)) return undefined;
      stopSettling?.();
      const active: Active = { key, action, by, origin, layout: shown(state), floating };
      store.set({ active });
      context.options().onDraftChange?.(draftOf(active));
      return active;
    }

    /** Shows the layout a step makes. A step the grid has no room for changes nothing. */
    function step(start: GridLayoutValue, box: GridLayoutBox): boolean {
      const { active } = store.get();
      if (!active) return false;
      // Back from another grid, a step without room still brings the item home.
      const layout = changeItem(start, active.key, box, store.get()) ?? (active.away ? start : null);
      if (!layout || (samePlaces(layout, active.layout) && !active.away)) return false;
      show({ ...active, layout, away: false });
      return true;
    }

    function show(next: Active) {
      glide.capture(following);
      store.set({ active: next });
      context.options().onDraftChange?.(draftOf(next));
    }

    /** Closes up the place of an item that another grid shows now. */
    function sendAway(start: GridLayoutValue) {
      const { active } = store.get();
      if (!active || active.away) return;
      show({ ...active, layout: removeItem(start, active.key, store.get()), away: true });
    }

    /** Ends the change going on. Returns whether the layout has it now. */
    function end(
      start: GridLayoutValue,
      commit: boolean,
      reason: GridLayoutReason,
      event?: Event,
      lifted?: { x: number; y: number },
    ): boolean {
      const { active, offset } = store.get();
      if (!active || active.dropped) return false;
      if (!active.foreign) {
        visit?.leave();
        visit = undefined;
      }
      const { key, layout } = active;
      const at = lifted ?? offset;
      glide.capture(following, at ? { key, x: at.x, y: at.y } : undefined);
      const before = store.get().value;
      const changed = commit && !samePlaces(layout, start);
      context.options().onDraftChange?.(null);
      if (!changed || !change('value', layout, { reason, event, item: key })) {
        store.set({ active: null, offset: null });
        return false;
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
      return true;
    }

    // The layout a keyboard move started from.
    let grabbedFrom: GridLayoutValue = [];
    const grabbed = (state: State, key?: string) => {
      const { active } = state;
      return active?.by === 'keyboard' && !active.dropped && (key === undefined || active.key === key);
    };

    function cancelMove() {
      const { active } = store.get();
      if (!active || active.foreign || !grabbed(store.get())) return;
      end(grabbedFrom, false, 'move-key');
      say('cancel', active.key);
    }

    /** A way through the other grids, for an item that may leave this one. */
    function startVisit(item: GridLayoutEntry, grab: Visitor['grab'], el?: HTMLElement): Visit | undefined {
      const { group, name } = context.options();
      if (!group || name === undefined || item.isBounded) return undefined;
      const label = context.props<ItemProps>('item', item.i)?.label ?? item.i;
      return createVisit(group, { entry: item, label, from: name, grab }, el, member);
    }

    /** Drops an item in the grid it visits, and takes it out of this one. */
    function dropAway(start: GridLayoutValue, event?: Event): boolean {
      const { active } = store.get();
      if (!active || !visit) return false;
      const el = context.element('item', active.key);
      const focused = el?.contains(el.ownerDocument.activeElement) === true;
      const target = visit.inside();
      const went = visit.drop(active.layout, event);
      end(start, went, 'transfer', event);
      if (went && focused) target?.focus(active.key);
      return went;
    }

    const isVisitor = (key: string) => {
      const { active } = store.get();
      return active?.foreign !== undefined && active.key === key && !active.dropped;
    };
    const leave = () => {
      const { active } = store.get();
      if (active?.foreign && !active.dropped) end(settled(store.get()), false, 'transfer');
    };

    /** Shows an item that isn't part of the grid. */
    function welcome(visitor: Visitor, by: Active['by'], layout: GridLayoutValue): boolean {
      const { active } = store.get();
      const { i } = visitor.entry;
      const origin = find(layout, i);
      if (!origin) return false;
      if (active && isVisitor(i)) {
        if (!samePlaces(layout, active.layout)) show({ ...active, layout });
        return true;
      }
      stopSettling?.();
      show({ key: i, action: 'move', by, origin, layout, foreign: visitor });
      return true;
    }

    /** The visitor in the size it gets here. */
    const sized = ({ entry: item }: Visitor): GridLayoutEntry => {
      const { cols, maxRows } = store.get();
      return { ...item, w: clamp(item.w, 1, cols), h: clamp(item.h, 1, Math.max(1, maxRows)) };
    };
    const free = (key: string) => {
      const state = store.get();
      if (state.disabled) return false;
      return isVisitor(key) || ((!state.active || state.active.dropped === true) && !entry(state, key));
    };

    function hover(visitor: Visitor, x: number, y: number): boolean {
      const state = store.get();
      const start = settled(state);
      const grid = measure(start);
      const item = sized(visitor);
      const size = cellsToPixels({ ...item, x: 0, y: 0 }, grid.metrics);
      const at = localTo(grid, { x, y });
      const to = pixelsToCells(
        {
          ...size,
          x: at.x - grid.inset.x - visitor.grab.x * size.width,
          y: at.y - grid.inset.y - visitor.grab.y * size.height,
        },
        grid.metrics,
      );
      const place = limitPosition({ ...item, x: to.x, y: to.y }, to, context.options().constraints ?? [], grid.metrics);
      const layout = placeItem(start, { ...item, ...place }, state);
      return layout !== null && welcome(visitor, 'pointer', layout);
    }

    const member: Member = {
      element: () => context.element('root'),
      name: () => context.options().name,
      takes: (visitor) =>
        context.options().name !== undefined &&
        free(visitor.entry.i) &&
        (isVisitor(visitor.entry.i) || (context.options().canAccept?.(visitor.entry, visitor.from) ?? true)),
      holds: isVisitor,
      hover,
      enter(visitor) {
        const state = store.get();
        const start = settled(state);
        const item = sized(visitor);
        const { metrics } = measure(start);
        const place = limitPosition(item, item, context.options().constraints ?? [], metrics);
        let layout = placeItem(start, { ...item, ...place }, state);
        if (!layout) {
          // No room in that cell: the first free one.
          const { x: _x, y: _y, ...rest } = item;
          layout = addItem(start, rest, state);
          if (layoutRows(layout) > state.maxRows) return false;
        }
        if (!welcome(visitor, 'keyboard', layout)) return false;
        grabbedFrom = layout;
        say('enter', visitor.entry.i);
        reveal();
        return true;
      },
      moveBy(x, y) {
        const root = context.element('root');
        moveBy(root && isRTL(root) ? -x : x, y);
        reveal();
      },
      leave,
      layout: () => shown(store.get()),
      drop(event) {
        const { active } = store.get();
        if (!active?.foreign) return false;
        const item = entry(store.get(), active.key);
        // Said before the drop, while the visitor's name is known.
        const announceDrop = active.by === 'keyboard' ? () => say('drop', active.key, item, active.foreign?.label) : undefined;
        const kept = end(settled(store.get()), true, 'transfer', event);
        if (kept) announceDrop?.();
        return kept;
      },
      focus(key) {
        const view = context.element('root')?.ownerDocument.defaultView;
        // The host renders the item in its own time.
        let tries = 30;
        const look = () => {
          const handle = context.element('handle', key);
          const doc = handle?.ownerDocument;
          if (handle && doc) {
            // Unless the person moved on.
            if (!doc.activeElement || doc.activeElement === doc.body) handle.focus({ preventScroll: true });
            keepInView(handle);
          } else if (tries-- > 0) view?.requestAnimationFrame(look);
        };
        look();
      },
    };

    /** Scrolls the cells of a visitor into view. It has no control here that could have the focus. */
    function reveal() {
      const view = context.element('root')?.ownerDocument.defaultView;
      view?.requestAnimationFrame(() =>
        context.element('placeholder')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
      );
    }

    /** Moves the picked-up item to the next place in a direction, past cells that change nothing. */
    function moveBy(x: number, y: number) {
      const state = store.get();
      const { active } = state;
      if (!active || !grabbed(state)) return;
      const item = entry(state, active.key);
      if (!item) return;
      const { metrics } = measure(grabbedFrom);
      const constraints = active.foreign ? (context.options().constraints ?? []) : constraintsOf(active.key);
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
    }

    // What the browser drags over the grid. It tells where, and its data only at the end.
    let carried: Visitor | undefined;
    const stopCarrying = () => {
      if (carried) leave();
      carried = undefined;
    };

    // An owner that swaps the layout, or stops moves, ends the one going on.
    context.onOptions((_options, synced) => {
      const state = store.get();
      const next = { ...state, ...synced };
      if (state.active && !state.active.dropped) {
        const { key, action, foreign } = state.active;
        const allowed = foreign ? () => !next.disabled : action === 'move' ? movable : resizable;
        const moved = next.value !== state.value && !samePlaces(next.value, state.value);
        if (moved || next.cols !== state.cols || !allowed({ ...next, active: null }, key)) {
          stopDrag?.();
          if (store.get().active) end(state.active.layout, false, 'drag');
        }
      }
    });

    return {
      shown,
      entry,
      movable,
      resizable,
      /** Whether this grid's item is up from the keyboard. */
      grabbed: (state: State, key: string) => grabbed(state, key) === true && state.active?.foreign === undefined,

      join: () => context.options().group?.join(member),

      dragover(event: DragEvent) {
        const { dropItem } = context.options();
        // An inner grid that takes it said so.
        if (!dropItem || event.defaultPrevented) return stopCarrying();
        if (!carried) {
          const given = store.get().disabled ? null : dropItem(event);
          if (!given || !free(given.i)) return undefined;
          carried = { entry: { ...given, x: 0, y: 0 }, label: given.i, from: null, grab: { x: 0.5, y: 0.5 } };
        }
        if (free(carried.entry.i) && hover(carried, event.clientX, event.clientY)) event.preventDefault();
        else leave();
        return undefined;
      },
      dragleave(event: DragEvent) {
        const root = context.element('root');
        if (event.relatedTarget instanceof Node && root?.contains(event.relatedTarget)) return;
        stopCarrying();
      },
      dragdrop(event: DragEvent) {
        if (!carried || event.defaultPrevented) return stopCarrying();
        if (isVisitor(carried.entry.i)) {
          event.preventDefault();
          end(settled(store.get()), true, 'drop', event);
        }
        carried = undefined;
        return undefined;
      },

      /** Where an item sits: its first cell while it follows a pointer, else its cell in the layout shown. */
      placeOf(state: State, key: string) {
        const { active } = state;
        const follows = active?.key === key && active.by === 'pointer' && !active.dropped && !active.floating;
        const item = follows ? active.origin : entry(state, key);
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
        let preview: DragPreview | undefined;
        const local = (point: { x: number; y: number }) => localTo(grid, point);

        const track = () => {
          const { active: now } = store.get();
          if (!now || now.dropped || !from) return;
          if (visit?.point(el.ownerDocument, last.x, last.y)) return sendAway(start);
          const { metrics } = grid;
          const { origin } = now;
          const at = local(last);
          const dx = at.x - from.x;
          const dy = at.y - from.y;
          const box = cellsToPixels(origin, metrics);
          const constraints = constraintsOf(key);
          const across = (value: number) => (grid.rtl ? -value : value);
          if (action === 'move') {
            if (!now.floating) store.set({ offset: { x: across(dx), y: dy } });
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
            const item = entry(store.get(), key);
            if (!item || !(action === 'move' ? movable : resizable)(store.get(), key)) return false;
            const rect = el.getBoundingClientRect();
            const across = isRTL(el) ? rect.right - event.clientX : event.clientX - rect.left;
            const grab = { x: across / (rect.width || 1), y: (event.clientY - rect.top) / (rect.height || 1) };
            const way = action === 'move' ? startVisit(item, grab, el) : undefined;
            // Over the page, so no grid or scroll area cuts it off on its way to another.
            if (way) preview = bindDragPreview(el, { x: event.clientX, y: event.clientY });
            const begun = begin(key, action, 'pointer', way !== undefined);
            if (!begun) {
              preview?.remove();
              return false;
            }
            visit = way;
            start = begun.layout;
            grid = measure(start);
            from = local({ x: event.clientX, y: event.clientY });
            return undefined;
          },
          onMove: ({ x, y }) => {
            last = { x, y };
            preview?.move(x, y);
            scroll.update(x, y);
            track();
          },
          onEnd: (up, canceled) => {
            scroll.stop();
            stopDrag = undefined;
            const lifted = letGo();
            if (!from) return;
            if (!canceled && store.get().active?.away) dropAway(start, up);
            else end(start, !canceled, reason, up, lifted);
          },
        });
        /** Takes the copy away. Returns how far it was from the item, which slides the rest of the way. */
        const letGo = () => {
          if (!preview) return undefined;
          const copy = preview.el.getBoundingClientRect();
          const rect = el.getBoundingClientRect();
          preview.remove();
          preview = undefined;
          return { x: (copy.left - rect.left) / grid.scale, y: (copy.top - rect.top) / grid.scale };
        };
        stopDrag = () => {
          stopDrag = undefined;
          unbind();
          scroll.stop();
          letGo();
          if (from) end(start, false, reason);
        };
      },

      grab(key: string) {
        const { active } = store.get();
        if (active && !active.dropped) return false;
        const begun = begin(key, 'move', 'keyboard');
        if (!begun) return false;
        grabbedFrom = begun.layout;
        visit = startVisit(begun.origin, { x: 0, y: 0 }, context.element('item', key));
        say('grab', key);
        return true;
      },

      drop(event?: Event) {
        const { active } = store.get();
        if (!active || active.foreign || !grabbed(store.get())) return;
        if (active.away) {
          if (!dropAway(grabbedFrom, event)) say('cancel', active.key);
          return;
        }
        const item = entry(store.get(), active.key);
        end(grabbedFrom, true, 'move-key', event);
        say('drop', active.key, item);
      },

      cancelMove,

      /** Takes the picked-up item to the next or the previous grid of the group. */
      toGrid(direction: 1 | -1) {
        const { active } = store.get();
        if (!active || active.foreign || !grabbed(store.get())) return;
        const went = visit?.next(direction) ?? null;
        if (went === 'inside') sendAway(grabbedFrom);
        else if (went === 'home') {
          show({ ...active, layout: grabbedFrom, away: false });
          say('enter', active.key);
        } else say('edge', active.key, active.origin);
      },

      /** Moves the picked-up item, in the grid it is in now. `x` is as on the screen. */
      arrow(x: number, y: number, rtl: boolean) {
        const { active } = store.get();
        if (!active || active.foreign) return;
        if (!active.away) {
          moveBy(rtl ? -x : x, y);
          return;
        }
        const target = visit?.inside();
        if (target) target.moveBy(x, y);
        // That grid changed and let go of it.
        else {
          visit?.leave();
          show({ ...active, layout: grabbedFrom, away: false });
          say('enter', active.key);
        }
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
      bind: (el, { api }) => {
        prepareAnnouncements(el.ownerDocument);
        return api.join();
      },
      on: {
        dragenter: (event, { api }) => api.dragover(event),
        dragover: (event, { api }) => api.dragover(event),
        dragleave: (event, { api }) => api.dragleave(event),
        drop: (event, { api }) => api.dragdrop(event),
      },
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
        const own = state.active?.key === key && !state.active.foreign ? state.active : null;
        return {
          'aria-label': props.label,
          // Only there to keep the pointer and the focus: a copy or another grid shows it.
          'data-floating': own?.floating && !own.dropped ? '' : undefined,
          'data-away': own?.away ? '' : undefined,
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
          if (event.key === 'PageDown' || event.key === 'PageUp') {
            event.preventDefault();
            api.toGrid(event.key === 'PageDown' ? 1 : -1);
            if (!store.get().active?.away && el) keepInView(el);
            return;
          }
          const arrow = arrows[event.key];
          if (!arrow || !el) return;
          event.preventDefault();
          api.arrow(arrow[0], arrow[1], isRTL(el));
          if (!store.get().active?.away) keepInView(el);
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
    background: slot({
      attrs: ({ cols, rowHeight, gap }) => {
        const across = `calc((100% + ${gap[0]}px) / ${cols})`;
        // The mask cuts the gaps out of one filled box, however many cells there are.
        const mask = [
          `repeating-linear-gradient(to right, #000 0 calc(${across} - ${gap[0]}px), transparent 0 ${across})`,
          `repeating-linear-gradient(to bottom, #000 0 ${rowHeight}px, transparent 0 ${rowHeight + gap[1]}px)`,
        ].join(', ');
        return {
          'aria-hidden': 'true',
          // From the first cell to the edge below the last row.
          style: css({
            position: 'absolute',
            inset: '0',
            'grid-column': '1 / -1',
            'grid-row': '1 / auto',
            'mask-image': mask,
            'mask-composite': 'intersect',
          }),
        };
      },
    }),
    placeholder: slot({
      present: (state) =>
        state.active !== null &&
        !state.active.dropped &&
        !state.active.away &&
        (state.active.by === 'pointer' || state.active.foreign !== undefined),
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
