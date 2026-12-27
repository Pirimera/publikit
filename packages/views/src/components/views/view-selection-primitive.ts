import { createChange, createController, createSelection, definePrimitive } from '@ui-sdk/core';

type ViewSelectionOptions = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: { reason: 'item-press' | 'list-navigation' }) => void;
  /** Item ids in the order a Shift range and select-all walk. */
  order?: string[];
  controller?: ViewSelectionController;
};

type PointerMods = { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean };

/** What a press did: open the item, or only change the selection. */
type ViewSelectionPress = 'open' | 'selection';

function createViewSelectionController() {
  return createController<{
    press: (id: string, mods: PointerMods) => ViewSelectionPress;
    toggle: (id: string) => void;
    toggleAll: () => void;
    clear: () => void;
  }>();
}

type ViewSelectionController = ReturnType<typeof createViewSelectionController>;

const viewSelection = definePrimitive({
  name: 'view-selection',
  options: {
    value: 'value',
    defaultValue: 'value',
    onValueChange: 'callback',
    order: 'value',
    controller: 'value',
  },
  controlled: ['value'],
  state: (options: ViewSelectionOptions) => ({
    value: options.value ?? options.defaultValue ?? [],
  }),
  sync: (options) => (options.value === undefined ? {} : { value: options.value }),
  api: (context) => {
    const change = createChange(context);
    const selection = createSelection(context, {
      key: 'value',
      set: (value, details) => change('value', value, { reason: details.reason, event: details.event }),
      order: () => context.options().order ?? [],
      multiple: () => true,
    });
    const api = {
      press(id: string, mods: PointerMods): ViewSelectionPress {
        if (mods.shiftKey) {
          selection.extend(id, { reason: 'item-press', additive: mods.metaKey || mods.ctrlKey });
          return 'selection';
        }
        if (mods.metaKey || mods.ctrlKey) {
          selection.toggle(id, { reason: 'item-press' });
          return 'selection';
        }
        selection.setAnchor(id);
        return 'open';
      },
      toggle(id: string) {
        if (!context.options().order?.includes(id)) return;
        selection.toggle(id, { reason: 'item-press' });
      },
      toggleAll() {
        selection.toggleAll({ reason: 'list-navigation' });
      },
      clear() {
        change('value', [], { reason: 'item-press' });
      },
    };
    return api;
  },
  slots: (slot) => ({
    root: slot<object, { selected: string[] }>({
      state: (state) => ({ selected: state.value }),
    }),
  }),
  agent: { actions: ['toggle', 'toggleAll', 'clear'] },
});

export { createViewSelectionController, viewSelection, type ViewSelectionController, type ViewSelectionPress };
