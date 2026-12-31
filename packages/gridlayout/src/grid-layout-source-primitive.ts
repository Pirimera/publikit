import {
  announce,
  bindDrag,
  bindDragPreview,
  createAutoScroll,
  definePrimitive,
  dragThreshold,
  isRTL,
  prepareAnnouncements,
  type DragPreview,
} from '@ui-sdk/core';
import type { GridLayoutEntry } from './core/types';
import { createVisit, type Group, type Visit } from './group';
import { DEFAULT_GRID_LAYOUT_LABELS, type GridLayoutLabels } from './labels';

/** An item before it has a place. */
export type GridLayoutNewItem = Omit<GridLayoutEntry, 'x' | 'y'>;

type SourceOptions = {
  /**
   * The item a grid gets, or a function that makes one each time it is picked
   * up, for a source people use more than once. Its `i` has to be new to the grid.
   */
  item: GridLayoutNewItem | (() => GridLayoutNewItem);
  /** Names the item for screen readers. */
  label: string;
  disabled?: boolean;
  /** The grids to go to. `GridLayoutGroup` sets it. */
  group?: Group;
  /** The words for screen readers. */
  words?: GridLayoutLabels;
};

type SourceState = {
  /** What holds the item. */
  held: 'pointer' | 'keyboard' | null;
  disabled: boolean;
};

const arrows: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const gridLayoutSource = definePrimitive({
  name: 'grid-layout-source',
  options: { item: 'value', label: 'string', disabled: 'boolean', group: 'value', words: 'value' },
  state: (options: SourceOptions): SourceState => ({ held: null, disabled: options.disabled === true }),
  sync: (options) => ({ disabled: options.disabled === true }),
  api: (context) => {
    const { store } = context;
    let visit: Visit | undefined;
    let stop: (() => void) | undefined;
    const words = () => context.options().words ?? DEFAULT_GRID_LAYOUT_LABELS;
    const say = (text: string) =>
      announce(text, { priority: 'assertive', doc: context.element('root')?.ownerDocument });

    function start(grab: { x: number; y: number }): Visit | undefined {
      const { group, item, label } = context.options();
      if (!group) return undefined;
      const made = typeof item === 'function' ? item() : item;
      return createVisit(group, { entry: { ...made, x: 0, y: 0 }, label, from: null, grab });
    }
    function finish() {
      visit?.leave();
      visit = undefined;
      stop = undefined;
      store.set({ held: null });
    }
    context.onDestroy(() => {
      stop?.();
      visit?.leave();
    });
    context.onOptions((options) => {
      if (options.disabled && store.get().held) {
        stop?.();
        finish();
      }
    });

    return {
      pointerdown(down: PointerEvent, el: HTMLElement) {
        if (down.button !== 0 || store.get().disabled || store.get().held) return;
        const doc = el.ownerDocument;
        let preview: DragPreview | undefined;
        let last = { x: down.clientX, y: down.clientY };
        const track = () => visit?.point(doc, last.x, last.y);
        const scroll = createAutoScroll({ onScroll: track, ignore: () => preview?.el });
        const letGo = () => {
          scroll.stop();
          preview?.remove();
          preview = undefined;
        };
        const unbind = bindDrag(el, down, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            const rect = el.getBoundingClientRect();
            const across = isRTL(el) ? rect.right - down.clientX : down.clientX - rect.left;
            visit = start({ x: across / (rect.width || 1), y: (down.clientY - rect.top) / (rect.height || 1) });
            if (!visit) return false;
            preview = bindDragPreview(el, last);
            store.set({ held: 'pointer' });
            return undefined;
          },
          onMove: ({ x, y }) => {
            last = { x, y };
            preview?.move(x, y);
            scroll.update(x, y);
            track();
          },
          onEnd: (event, canceled) => {
            letGo();
            if (!canceled) visit?.drop(null, event);
            finish();
          },
        });
        stop = () => {
          unbind();
          letGo();
        };
      },

      grab() {
        if (store.get().disabled || store.get().held) return;
        visit = start({ x: 0, y: 0 });
        // The grid says where the item is.
        if (visit?.next(1) === 'inside') store.set({ held: 'keyboard' });
        else {
          visit = undefined;
          say(words().noGrid(context.options().label));
        }
      },
      drop(event?: Event) {
        const dropped = visit?.drop(null, event) === true;
        finish();
        if (!dropped) say(words().putBack(context.options().label));
      },
      cancel() {
        if (store.get().held !== 'keyboard') return;
        finish();
        say(words().putBack(context.options().label));
      },
      toGrid(direction: 1 | -1) {
        if (visit?.next(direction) === null) say(words().edge(context.options().label));
      },
      arrow(x: number, y: number) {
        const grid = visit?.inside();
        if (grid) grid.moveBy(x, y);
        // The grid changed and let go of it.
        else this.cancel();
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { held: boolean }>({
      state: (state) => ({ held: state.held !== null }),
      attrs: (state) => ({
        type: 'button',
        'aria-pressed': String(state.held === 'keyboard'),
        'data-dragging': state.held === 'pointer' ? '' : undefined,
        'data-grabbed': state.held === 'keyboard' ? '' : undefined,
        disabled: state.disabled ? '' : undefined,
      }),
      bind: (el) => prepareAnnouncements(el.ownerDocument),
      // As on a handle: keydown has Space and Enter, so this hears a screen reader's click.
      press: ({ api, store }, event) => {
        if (event instanceof MouseEvent && event.detail > 0) return;
        if (store.get().held === 'keyboard') api.drop(event);
        else api.grab();
      },
      on: {
        pointerdown: (event, { api, el }) => {
          if (el) api.pointerdown(event, el);
        },
        keydown: (event, { api, store }) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          const { held } = store.get();
          if (held === 'pointer') return;
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            if (event.repeat) return;
            if (held) api.drop(event);
            else api.grab();
            return;
          }
          if (!held) return;
          const arrow = arrows[event.key];
          if (event.key === 'Escape') {
            event.stopPropagation();
            api.cancel();
          } else if (event.key === 'PageDown' || event.key === 'PageUp') api.toGrid(event.key === 'PageDown' ? 1 : -1);
          else if (arrow) api.arrow(arrow[0], arrow[1]);
          else return;
          event.preventDefault();
        },
        // Firefox clicks a button when Space comes up, as on a handle.
        keyup: (event) => {
          if (event.key === ' ') event.preventDefault();
        },
        blur: (_event, { api, el }) => {
          if (el && el.ownerDocument.activeElement !== el) api.cancel();
        },
      },
    }),
  }),
  agent: { actions: [] },
});

export { gridLayoutSource };
