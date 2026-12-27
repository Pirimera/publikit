import { Badge, Button, type DateLocale } from '@publikit/ui';
import { SlidersHorizontal, X, Pencil, Check } from 'lucide-react';
import { cn } from '@publikit/utils';
import type { CustomFilter } from '../types';
import { CustomFiltersDrawer } from './CustomFiltersDrawer';
import type { Field } from '@publikit/rulebuilder';
import type { FiltersBarLabels } from '../labels';

interface FilterActionsProps {
  customFilters: CustomFilter[];
  /** Applied custom filters, counted on the Filters button. */
  activeCustomFilterIds: string[];
  onToggleCustomFilter: (filterId: string) => void;
  isEditMode: boolean;
  pinnedFilterIds: string[];
  onCustomFiltersOpen: () => void;
  onToggleEditMode?: () => void;
  onClearFilters: () => void;
  onCustomFiltersSave: (filters: CustomFilter[]) => void;
  onTogglePin?: (filter: CustomFilter) => void;
  hasActiveFilters: boolean;
  isCustomFiltersDrawerOpen: boolean;
  onCustomFiltersDrawerOpenChange: (open: boolean) => void;
  fields: Field[];
  locale?: DateLocale;
  labels: Pick<FiltersBarLabels, 'bar' | 'customDrawer' | 'colors' | 'ruleBuilder'>;
}

export function FilterActions({
  customFilters,
  activeCustomFilterIds,
  onToggleCustomFilter,
  isEditMode,
  pinnedFilterIds,
  onCustomFiltersOpen,
  onToggleEditMode,
  onClearFilters,
  onCustomFiltersSave,
  onTogglePin,
  hasActiveFilters,
  isCustomFiltersDrawerOpen,
  onCustomFiltersDrawerOpenChange,
  fields,
  locale,
  labels,
}: FilterActionsProps) {
  const l = labels.bar;
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center gap-1">
        <Button
          variant="outline"
          size="compact"
          className="gap-2 rounded-xl"
          onClick={onCustomFiltersOpen}
        >
          <SlidersHorizontal />
          <span className="@max-md/filters:sr-only">{l.filters}</span>
          {activeCustomFilterIds.length > 0 && (
            <Badge variant="count" className="ms-1 h-4 px-1.5 text-xs">
              {activeCustomFilterIds.length}
            </Badge>
          )}
        </Button>
        <CustomFiltersDrawer
          open={isCustomFiltersDrawerOpen}
          onOpenChange={onCustomFiltersDrawerOpenChange}
          customFilters={customFilters}
          activeFilterIds={activeCustomFilterIds}
          onSave={onCustomFiltersSave}
          onToggleActive={onToggleCustomFilter}
          onTogglePin={onTogglePin}
          pinnedFilterIds={pinnedFilterIds}
          fields={fields}
          locale={locale}
          labels={labels}
        />
      </div>

      {onToggleEditMode && (
        <Button
          variant="ghost"
          size="icon-xs"
          className={cn(
            'border-none transition-opacity duration-200 motion-reduce:transition-none',
            // Always shown on touch; with a mouse it appears on hover over the bar or on keyboard focus.
            !isEditMode &&
              'pointer-fine:opacity-0 pointer-fine:group-hover/filters:opacity-100 pointer-fine:focus-visible:opacity-100',
          )}
          onClick={onToggleEditMode}
          title={isEditMode ? l.doneEditing : l.editFilterBar}
          aria-label={isEditMode ? l.doneEditing : l.editFilterBar}
        >
          {isEditMode ? <Check /> : <Pencil />}
        </Button>
      )}

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 @max-md/filters:w-8 @max-md/filters:px-0 text-muted-foreground hover:text-foreground"
          onClick={onClearFilters}
        >
          <X className="h-3 w-3" />
          <span className="@max-md/filters:sr-only">{l.clear}</span>
        </Button>
      )}
    </div>
  );
}
