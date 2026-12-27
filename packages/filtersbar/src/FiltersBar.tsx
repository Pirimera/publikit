import { useMemo } from 'react';
import { cn } from '@publikit/utils';
import { Button, Separator, SortableList, SortableListItem } from '@publikit/ui';
import { Plus } from 'lucide-react';
import type { FiltersBarProps } from './types';
import { useFiltersBar } from './useFiltersBar';
import { applyFilterOrder, sortFilterItems } from './lib/filter-items';
import { appFieldsToRuleBuilderFields } from './lib/custom-filters';
import { hasActiveFilters } from './lib/filter-state';
import { FilterItem } from './components/FilterItem';
import { AddFilterDrawer } from './components/AddFilterDrawer';
import { FilterActions } from './components/FilterActions';
import { AppliedCustomFilters } from './components/AppliedCustomFilters';
import { resolveFiltersBarLabels } from './labels';

/**
 * Configurable filter bar. Host-agnostic: copy, locale and pin state come in
 * as props (see the app adapter for routing / i18n wiring).
 */
export function FiltersBar(props: FiltersBarProps) {
  return <FiltersBarContent key={props.config?.appId} {...props} />;
}

function FiltersBarContent(props: FiltersBarProps) {
  const { labels: labelsInput, locale, pinnedFilterIds = [], onTogglePin } = props;
  const labels = useMemo(() => resolveFiltersBarLabels(labelsInput), [labelsInput]);
  const {
    filters,
    customFilters,
    activeCustomFilterIds,
    isCustomFiltersDrawerOpen,
    isEditMode,
    filterBarItems,
    isFilterDrawerOpen,
    editingFilterItem,
    filterFormSession,
    searchReset,
    appFields,
    updateFilters,
    clearFilters,
    toggleCustomFilter,
    toggleEditMode,
    handleAddFilter,
    handleEditFilter,
    handleSaveFilterItem,
    handleRemoveFilter,
    handleCustomFiltersSave,
    setFilterBarItems,
    setIsCustomFiltersDrawerOpen,
    setIsFilterDrawerOpen,
  } = useFiltersBar(props);

  const usedFieldIds = filterBarItems.map((item) => item.fieldId);
  const customFilterFields = useMemo(
    () => appFieldsToRuleBuilderFields(appFields),
    [appFields],
  );

  const dateGranularity = props.config?.dateGranularity;

  const sortedFilterItems = sortFilterItems(filterBarItems);
  const canAdd = appFields.some((field) => field.allowedFilterTypes.length && !usedFieldIds.includes(field.id));
  const hasFieldConfig = filterBarItems.length > 0 || canAdd;

  return (
    <div
      className={cn(
        'group/filters @container/filters flex min-w-0 items-center gap-2 border-b border-border bg-foreground/5 px-1.5 py-0.5',
        props.className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
        {hasFieldConfig ? (
          <>
            {/* Grips show in edit mode only: they pick a filter up and move it along the bar. */}
            <SortableList
              orientation="horizontal"
              value={sortedFilterItems.map((item) => item.id)}
              onValueChange={(ids) => setFilterBarItems(applyFilterOrder(filterBarItems, ids))}
              disabled={!isEditMode}
              itemLabel={(id) => filterBarItems.find((item) => item.id === id)?.label}
              aria-label={labels.bar.filters}
              className="flex shrink-0 items-center gap-2"
            >
              {sortedFilterItems.map((item, index) => (
                <SortableListItem
                  key={item.id}
                  value={item.id}
                  className="flex shrink-0 items-center gap-2 data-[dragging]:opacity-70 data-[grabbed]:rounded-md data-[grabbed]:ring-2 data-[grabbed]:ring-ring/50"
                >
                  <FilterItem
                    item={item}
                    searchReset={searchReset}
                    field={appFields.find((f) => f.id === item.fieldId)}
                    filters={filters}
                    onUpdateFilters={updateFilters}
                    onEdit={() => handleEditFilter(item)}
                    onRemove={() => handleRemoveFilter(item.id)}
                    isEditMode={isEditMode}
                    dateGranularity={dateGranularity}
                    labels={labels}
                    locale={locale}
                  />
                  {index < sortedFilterItems.length - 1 && (
                    <Separator orientation="vertical" className="mx-0.5 h-5 bg-border" />
                  )}
                </SortableListItem>
              ))}
            </SortableList>

            {isEditMode && canAdd && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="size-7 shrink-0 p-0"
                onClick={handleAddFilter}
                title={labels.bar.addFilter}
                aria-label={labels.bar.addFilter}
              >
                <Plus className="h-3 w-3" />
              </Button>
            )}

            <AddFilterDrawer
              open={isFilterDrawerOpen}
              onOpenChange={setIsFilterDrawerOpen}
              fields={appFields}
              usedFieldIds={usedFieldIds}
              onSave={handleSaveFilterItem}
              editingItem={editingFilterItem}
              session={filterFormSession}
              localeCode={locale?.code}
              labels={labels}
            />
          </>
        ) : (
          <div className="text-sm text-muted-foreground">
            {labels.bar.noFiltersConfigured}
          </div>
        )}

        <AppliedCustomFilters
          filters={customFilters.filter((filter) => activeCustomFilterIds.includes(filter.id))}
          onUnapply={toggleCustomFilter}
          labels={labels.bar}
        />
      </div>

      <div className="flex-shrink-0">
        <FilterActions
          customFilters={customFilters}
          activeCustomFilterIds={activeCustomFilterIds}
          onToggleCustomFilter={toggleCustomFilter}
          isEditMode={isEditMode}
          pinnedFilterIds={pinnedFilterIds}
          onCustomFiltersOpen={() => setIsCustomFiltersDrawerOpen(true)}
          onToggleEditMode={hasFieldConfig ? toggleEditMode : undefined}
          locale={locale}
          onClearFilters={clearFilters}
          onCustomFiltersSave={handleCustomFiltersSave}
          onTogglePin={onTogglePin}
          hasActiveFilters={hasActiveFilters(filters)}
          isCustomFiltersDrawerOpen={isCustomFiltersDrawerOpen}
          onCustomFiltersDrawerOpenChange={setIsCustomFiltersDrawerOpen}
          fields={customFilterFields}
          labels={labels}
        />
      </div>
    </div>
  );
}
