import {
  byCell,
  createChange,
  createController,
  createGridFocus,
  createReorder,
  createSelection,
  definePrimitive,
  selects,
  reorderMessage,
  type ChangeDetails,
  type GridCell,
  type ReorderDraft,
  type ReorderReason,
} from '@ui-sdk/core';

type PointerMods = { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean };

/** A control inside a cell keeps its own keys and presses. */
const CONTROL = [
  'button', 'a', 'input', 'textarea', 'select', 'label', '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]', '[role="checkbox"]', '[role="switch"]', '[role="combobox"]',
  // Top-layer popups can still be descendants of the cell.
  '[popover]', 'dialog', '[role="dialog"]', '[role="menu"]', '[role="listbox"]', '[role="tree"]',
].join(',');

/** Whether `event` belongs to a control in `cell`, or came through React from a popup outside it. */
function isFromControl(event: Event, cell: EventTarget | null): boolean {
  const { target } = event;
  if (!(target instanceof Element) || !(cell instanceof Element) || target === cell) return false;
  if (!cell.contains(target)) return true;
  const control = target.closest(CONTROL);
  return control !== null && control !== cell && cell.contains(control);
}

type DataTableOptions = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails<'item-press' | 'list-navigation'>) => void;
  order?: string[];
  defaultOrder?: string[];
  onOrderChange?: (value: string[], details: ChangeDetails<ReorderReason>) => void;
  /** Data row ids, in order. The header is not one of them. */
  rowIds?: string[];
  /** How many columns the grid has, header cells included. */
  columnCount?: number;
  label?: string;
  onActivate?: (rowIndex: number) => void;
  reveal?: (cell: GridCell) => void;
  columnLabel?: (id: string) => string | undefined;
  /** What a column move announces. Default: UI SDK's English. */
  reorderText?: (details: Parameters<typeof reorderMessage>[0]) => string;
  /** Grid row of the selected data row, header included. Sets the first tab stop. */
  selectedRow?: number;
  controller?: DataTableController;
};

function createDataTableController() {
  return createController<{
    toggle: (id: string) => void;
    toggleAll: () => void;
    moveColumn: (id: string, index: number) => boolean;
  }>();
}

type DataTableController = ReturnType<typeof createDataTableController>;

const dataTable = definePrimitive({
  name: 'data-table',
  options: {
    value: 'value',
    defaultValue: 'value',
    onValueChange: 'callback',
    order: 'value',
    defaultOrder: 'value',
    onOrderChange: 'callback',
    rowIds: 'value',
    columnCount: 'value',
    label: 'value',
    onActivate: 'callback',
    reveal: 'callback',
    columnLabel: 'action',
    reorderText: 'action',
    selectedRow: 'value',
    controller: 'value',
  },
  controlled: ['value', 'order'],
  state: (options: DataTableOptions) => ({
    value: options.value ?? options.defaultValue ?? [],
    order: options.order ?? options.defaultOrder ?? [],
    active: (options.selectedRow != null && options.selectedRow >= 0
      ? { row: options.selectedRow, col: 0 }
      : null) as GridCell | null,
    draft: null as ReorderDraft | null,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.order === undefined ? {} : { order: options.order }),
  }),
  api: (context) => {
    const change = createChange(context);
    const rowIds = () => context.options().rowIds ?? [];
    const selection = createSelection(context, {
      key: 'value',
      set: (value, details) => {
        if (!context.options().onValueChange) return false;
        return change('value', value, { reason: details.reason, event: details.event });
      },
      order: rowIds,
      multiple: () => true,
    });
    const reorder = createReorder(context, {
      slot: 'columnheader',
      key: 'order',
      draft: 'draft',
      set: (value, details) => change('order', value, details),
      orientation: () => 'horizontal',
      disabled: (item) => item.key === '__select',
      label: (id) => context.options().columnLabel?.(id),
      message: (details) => context.options().reorderText?.(details) ?? reorderMessage(details),
    });
    const grid = createGridFocus(context, {
      key: 'active',
      rows: () => rowIds().length + 1,
      cols: () => context.options().columnCount ?? 0,
      reveal: (cell) => context.options().reveal?.(cell),
      onMove: (cell, details) => {
        if (!details.shift || cell.row < 1 || !context.options().onValueChange) return;
        const id = rowIds()[cell.row - 1];
        if (id) selection.extend(id, { reason: 'list-navigation', event: details.event });
      },
    });
    // Rows or columns can go while one of their cells is active: the tab stop returns to the first cell.
    const shown = (state: { active: GridCell | null }) => {
      const { active } = state;
      return active && (active.row > rowIds().length || active.col >= (context.options().columnCount ?? 0)) ? null : active;
    };
    const tabIndex: typeof grid.tabIndex = (state, cell) =>
      grid.tabIndex(shown(state as { active: GridCell | null }) === null ? { ...state, active: null } : state, cell);
    /** A cell reached with Tab becomes the active one, so the arrow keys start from it. */
    const adopt = (cell: GridCell) => {
      if (!grid.isActive(context.store.get(), cell)) context.store.set({ active: cell });
    };
    const pressRow = (rowIndex: number, mods: PointerMods) => {
      const id = rowIds()[rowIndex];
      if (!id) return;
      if (context.options().onValueChange && (mods.shiftKey || mods.metaKey || mods.ctrlKey)) {
        if (mods.shiftKey) selection.extend(id, { reason: 'item-press', additive: mods.metaKey || mods.ctrlKey });
        else selection.toggle(id, { reason: 'item-press' });
        return;
      }
      if (context.options().onValueChange) {
        if (!context.options().onActivate) {
          selection.toggle(id, { reason: 'item-press' });
          return;
        }
        selection.setAnchor(id);
      }
      context.options().onActivate?.(rowIndex);
    };
    const api = {
      grid,
      tabIndex,
      adopt,
      reorder,
      selection,
      pressRow,
      rows: () => rowIds().length + 1,
      cols: () => context.options().columnCount ?? 0,
      label: () => context.options().label,
      multiple: () => context.options().onValueChange !== undefined,
      toggle(id: string) {
        if (!context.options().onValueChange || !rowIds().includes(id)) return;
        selection.toggle(id, { reason: 'item-press' });
      },
      toggleAll() {
        selection.toggleAll({ reason: 'list-navigation' });
      },
      moveColumn(id: string, index: number) {
        const { order } = context.store.get();
        if (id === '__select' || !order.includes(id) || !Number.isSafeInteger(index) ||
          index < 0 || index >= order.length || order[index] === '__select') return false;
        return reorder.move(id, index);
      },
    };
    return api;
  },
  slots: (slot) => ({
    root: slot<object, object>({
      role: 'grid',
      keys: { none: 'Focus stays on a cell, whose keydown handles them.' },
      attrs: (_state, { api }) => ({
        'aria-label': api.label() ?? undefined,
      }),
    }),
    row: slot<{ value: string; current: boolean }, { selected: boolean }>({
      props: { value: 'string', current: 'boolean' },
      role: 'row',
      state: (_state, part) => ({ selected: part.api.selection.isSelected(part.key) }),
      attrs: (_state, part) => ({
        'aria-selected': part.api.multiple() && part.key !== 'header' ? String(part.api.selection.isSelected(part.key)) : undefined,
        'aria-current': part.props.current ? 'true' : undefined,
        'data-selected': part.props.current ? '' : undefined,
      }),
    }),
    columnheader: slot<{ value: string; col: number }, { dragging: boolean }>({
      props: { value: 'string', col: 'number' },
      role: 'columnheader',
      focus: 'roving',
      keys: [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Home', 'End', 'mod+Home', 'mod+End', 'PageUp', 'PageDown',
        ' ', 'Enter',
      ],
      state: (state, part) => ({ dragging: part.api.reorder.dragging(state, part.key) }),
      attrs: (state, part) => ({
        tabindex: part.api.tabIndex(state, { row: 0, col: part.props.col }),
        'data-dragging': part.api.reorder.dragging(state, part.key) ? '' : undefined,
      }),
      on: {
        focus: (_event, { api, props }) => api.adopt({ row: 0, col: props.col }),
        keydown: (event, { api, key }) => {
          const pressed = (event as KeyboardEvent).key;
          if ((pressed === 'Enter' || pressed === ' ') && isFromControl(event, event.currentTarget)) return;
          if (api.reorder.keydown(event as KeyboardEvent, key)) return;
          api.grid.keydown(event as KeyboardEvent);
        },
        pointerdown: (event, { api, key }) => {
          if (!isFromControl(event, event.currentTarget)) api.reorder.pointerdown(event as PointerEvent, key);
        },
      },
      bind: (el, part) => {
        const releaseGrid = part.api.grid.bind(el, { row: 0, col: part.props.col });
        const releaseReorder = part.api.reorder.bind(el, part);
        return () => {
          releaseGrid();
          releaseReorder();
        };
      },
    }),
    cell: slot<{ value: string; row: number; col: number }, { active: boolean }>({
      props: { value: 'string', row: 'number', col: 'number' },
      role: 'gridcell',
      focus: 'roving',
      selects: selects({ active: byCell }),
      keys: [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Home', 'End', 'mod+Home', 'mod+End', 'PageUp', 'PageDown',
        ' ', 'Enter',
      ],
      state: (state, part) => ({ active: part.api.grid.isActive(state, { row: part.props.row, col: part.props.col }) }),
      attrs: (state, part) => ({
        tabindex: part.api.tabIndex(state, { row: part.props.row, col: part.props.col }),
      }),
      on: {
        keydown: (event, { api, props }) => {
          const keyboard = event as KeyboardEvent;
          if (isFromControl(keyboard, keyboard.currentTarget)) return;

          if (keyboard.key === 'Enter' || keyboard.key === ' ') {
            keyboard.preventDefault();
            api.pressRow(props.row - 1, keyboard);
            return;
          }
          api.grid.keydown(keyboard);
        },
        pointerdown: (event, { api, props }) => {
          if (isFromControl(event, event.currentTarget)) return;
          api.grid.focus({ row: props.row, col: props.col }, { reason: 'item-press', event: event as PointerEvent });
        },
        focus: (_event, { api, props }) => api.adopt({ row: props.row, col: props.col }),
        click: (event, { api, props }) => {
          if (isFromControl(event, event.currentTarget)) return;
          api.pressRow(props.row - 1, event as MouseEvent);
        },
      },
      bind: (el, part) => part.api.grid.bind(el, { row: part.props.row, col: part.props.col }),
    }),
  }),
  agent: { actions: ['toggle', 'toggleAll', 'moveColumn'] },
});

export { createDataTableController, dataTable, type DataTableController, type DataTableOptions };
