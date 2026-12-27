import type { AgentAction, AgentItem, AgentPlan, AgentState } from './types';

function unique(items: AgentItem[] | undefined, name: unknown) {
  const found = items?.filter((item) => item.id === name || item.label === name);
  return found?.length === 1 ? found[0] : undefined;
}

export interface AgentMove {
  item: AgentItem;
  target: AgentItem;
  position: number;
}

/**
 * Columns, lists, tree parents and timeline tracks have stable target IDs.
 * The host predicts the exact order (or interval), checks locks and rejects illegal destinations.
 * For a controlled host command supply run. For an SDK board omit run.
 */
export function moveAction(plan: (move: AgentMove, before: AgentState) => AgentPlan | null): AgentAction {
  return {
    enabled: (state) => !!state.items?.length && !!state.targets?.length,
    prepare(before, args) {
      const [name, destination, position] = args;
      const item = unique(before.items, name);
      const target = unique(before.targets, destination);
      if (
        args.length !== 3 ||
        !item ||
        !target ||
        typeof position !== 'number' ||
        !Number.isSafeInteger(position) ||
        position < 0
      )
        return null;
      const step = plan({ item, target, position }, before);
      const after = step?.expected.items?.filter((row) => row.id === item.id);
      if (!step || after?.length !== 1 || after[0].group !== target.id || after[0].position !== position) return null;
      return { ...step, args: [item.id, target.id, position] };
    },
  };
}

/** Only register these for a complete, selectable set. Bulk selection is a separate permission. */
export function selectionActions({ bulk = false } = {}): Record<string, AgentAction> {
  const actions: Record<string, AgentAction> = {
    toggle: {
      enabled: (state) => !!state.items?.length && Array.isArray(state.value),
      prepare(before, args) {
        const row = unique(before.items, args[0]);
        const selected = before.value;
        if (args.length !== 1 || !row || !Array.isArray(selected)) return null;
        const value = selected.includes(row.id) ? selected.filter((key) => key !== row.id) : [...selected, row.id];
        return { expected: { ...before, value }, args: [row.id] };
      },
    },
  };
  if (bulk)
    actions.toggleAll = {
      enabled: (state) =>
        !!state.items?.length &&
        !state.hasMore &&
        Array.isArray(state.value) &&
        (state.total === undefined || state.total === state.items.length),
      prepare(before, args) {
        const selected = before.value;
        if (args.length || !Array.isArray(selected)) return null;
        const ids = before.items?.map((item) => item.id) ?? [];
        const value = ids.every((id) => selected.includes(id)) ? [] : ids;
        return { expected: { ...before, value } };
      },
    };
  return actions;
}
