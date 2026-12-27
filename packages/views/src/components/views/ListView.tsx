import { ListRows, type GroupedRows } from './ListRows';
import type { BaseViewProps } from './viewProps';
import { DEFAULT_LIST_LABELS, type ListViewLabels } from './listLabels';

export interface ListViewProps<T extends { id: string }> extends BaseViewProps<T>, GroupedRows<T> {
  labels?: Partial<ListViewLabels>;
  groupLabel?: (id: string) => string;
}

export function ListView<T extends { id: string }>({ renderItem, labels, ...list }: ListViewProps<T>) {
  return (
    <ListRows {...list} labels={{ ...DEFAULT_LIST_LABELS, ...labels }}>
      {(item, state) => (
        <div
          data-view-item={item.id}
          data-slot="list-view-item"
          data-selected={state.selected ? '' : undefined}
          className="relative min-w-0 pb-2"
        >
          {renderItem(item, state)}
        </div>
      )}
    </ListRows>
  );
}
