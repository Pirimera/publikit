import {
  createChange,
  createController,
  createTransfer,
  definePrimitive,
  transferMessage,
  type ChangeDetails,
  type TransferDraft,
  type TransferLists,
  type TransferMessage,
  type TransferReason,
} from '@ui-sdk/core';

/** A card that changed place: its key, the columns it left and reached, and its index there. */
type KanbanBoardMove = { key: string; from: string; to: string; index: number };

type KanbanBoardController = ReturnType<typeof createKanbanBoardController>;

/** A handle that moves a card from outside the board, like a "Move to Done" menu item. */
function createKanbanBoardController() {
  return createController<{
    /** Moves a card to `index` in `column` at once. Returns whether it went through. */
    move: (key: string, column: string, index: number) => boolean;
  }>();
}

type KanbanBoardOptions = {
  /** Every column's card keys in order, by column key. */
  value?: TransferLists;
  defaultValue?: TransferLists;
  onValueChange?: (value: TransferLists, details: ChangeDetails<TransferReason>) => void;
  /** Runs after a drop went through, with what moved. */
  onItemMove?: (move: KanbanBoardMove) => void;
  /** The columns in reading order. */
  order?: string[];
  /** No card moves: not by dragging, not through the controller. */
  disabled?: boolean;
  itemLabel?: (key: string) => string | undefined;
  columnLabel?: (column: string) => string | undefined;
  /** The text screen readers hear for each step of a drag. Defaults to English. */
  message?: (message: TransferMessage) => string;
  controller?: KanbanBoardController;
};

const kanbanBoard = definePrimitive({
  name: 'kanban-board',
  options: {
    value: 'value',
    defaultValue: 'value',
    onValueChange: 'callback',
    onItemMove: 'callback',
    order: 'value',
    disabled: 'boolean',
    itemLabel: 'action',
    columnLabel: 'action',
    message: 'action',
    controller: 'value',
  },
  controlled: ['value'],
  state: (options: KanbanBoardOptions) => ({
    value: options.value ?? options.defaultValue ?? {},
    disabled: options.disabled === true,
    moving: null as TransferDraft | null,
  }),
  sync: (options) => ({disabled: options.disabled === true,...(options.value === undefined ? {} : { value: options.value })}),
  api: (context) => {
    const change = createChange(context);
    const order = () => context.options().order ?? Object.keys(context.store.get().value);
    const transfer = createTransfer(context, {
      key: 'value',
      draft: 'moving',
      set: (value, { reason, event, key, from, to, index }) => {
        const allowed = order();
        if (!allowed.includes(from) || !allowed.includes(to)) return false;
        const changed = change('value', value, { reason, event });
        if (changed) context.options().onItemMove?.({ key, from, to, index });
        return changed;
      },
      order,
      disabled: () => context.options().disabled === true,
      label: (key) => context.options().itemLabel?.(key),
      listLabel: (column) => context.options().columnLabel?.(column),
      message: (message) => (context.options().message ?? transferMessage)(message),
    });
    return {
      transfer,
      items: () => order().flatMap(column => (context.store.get().value[column] ?? []).flatMap(value => {
        const label = context.options().itemLabel?.(value);
        return label ? [{ value, label }] : [];
      })),
      // `disabled` means no card moves, so it covers moves from code too.
      move: (key: string, column: string, index: number) => {
        if (context.options().disabled || !Number.isSafeInteger(index) || index < 0) return false;
        const lists = context.store.get().value;
        const visible = order();
        if (!visible.includes(column) || !visible.some(id => lists[id]?.includes(key))) return false;
        return !!lists[column] && index <= lists[column].filter(id => id !== key).length &&
          transfer.move(key, column, index);
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { columns: TransferLists; moving: string | null }>({
      state: (state, { api }) => ({
        columns: api.transfer.lists(state),
        moving: state.moving?.key ?? null,
      }),
    }),
    column: slot<{ value: string }, { over: boolean }>({
      props: { value: 'string' },
      state: (state, part) => ({ over: isOver(state.moving, part.api.transfer.lists(state), part.key) }),
      attrs: (state, part) => ({
        'data-over': isOver(state.moving, part.api.transfer.lists(state), part.key) ? '' : undefined,
      }),
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    item: slot<{ value: string }, { dragging: boolean }>({
      props: { value: 'string' },
      state: (state, part) => ({ dragging: part.api.transfer.dragging(state, part.key) }),
      attrs: (state, part) => ({
        'data-dragging': part.api.transfer.dragging(state, part.key) ? '' : undefined,
      }),
      on: {
        pointerdown: (event, { api, key }) => api.transfer.pointerdown(event as PointerEvent, key),
      },
      bind: (el, { api, key }) => api.transfer.bindItem(el, key),
    }),
  }),
  agent: { actions: ['move'], items: (api) => api.items() },
});

/** Whether the card being dragged sits in `column` now. */
function isOver(moving: TransferDraft | null, columns: TransferLists, column: string): boolean {
  return moving !== null && (columns[column] ?? []).includes(moving.key);
}

export {
  createKanbanBoardController,
  kanbanBoard,
  type KanbanBoardController,
  type KanbanBoardMove,
  type KanbanBoardOptions,
};
