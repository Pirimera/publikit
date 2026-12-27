import { Button, SortableListHandle, type DateLocale } from '@publikit/ui';
import { Pencil, X, GripVertical } from 'lucide-react';
import type { AppFieldDefinition, FilterBarItem, FilterState, DateGranularity } from '../types';
import { formatLabel, type FiltersBarLabels } from '../labels';
import { FilterControl } from './FilterControl';

interface FilterItemProps {
  item: FilterBarItem;
  field: AppFieldDefinition | undefined;
  filters: FilterState;
  onUpdateFilters: (updates: Partial<FilterState>) => void;
  onEdit: () => void;
  onRemove: () => void;
  /** Shows the move, edit and remove controls. */
  isEditMode?: boolean;
  searchReset: number;
  dateGranularity?: DateGranularity;
  labels: Pick<FiltersBarLabels, 'bar' | 'inputs'>;
  locale?: DateLocale;
}

export function FilterItem({
  item,
  field,
  filters,
  onUpdateFilters,
  onEdit,
  onRemove,
  isEditMode = false,
  searchReset,
  dateGranularity,
  labels,
  locale,
}: FilterItemProps) {
  const input = (
    <FilterControl
      key={item.type === 'search' ? searchReset : item.type}
      item={item}
      field={field}
      value={filters[item.key]}
      onChange={(value) => onUpdateFilters({ [item.key]: value })}
      labels={labels.inputs}
      locale={locale}
      dateGranularity={dateGranularity}
    />
  );

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {isEditMode && (
        <>
          <SortableListHandle
            value={item.id}
            aria-label={formatLabel(labels.bar.moveFilter, { label: item.label })}
            title={formatLabel(labels.bar.moveFilter, { label: item.label })}
            className="flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <GripVertical className="size-3.5" aria-hidden />
          </SortableListHandle>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="shrink-0 text-primary"
            onClick={onEdit}
            aria-label={formatLabel(labels.bar.editFilter, { label: item.label })}
            title={formatLabel(labels.bar.editFilter, { label: item.label })}
          >
            <Pencil aria-hidden />
          </Button>
        </>
      )}
      {input}
      {isEditMode && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="shrink-0 text-destructive hover:text-destructive"
          onClick={onRemove}
          aria-label={formatLabel(labels.bar.removeFilter, { label: item.label })}
          title={formatLabel(labels.bar.removeFilter, { label: item.label })}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
