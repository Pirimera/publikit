import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  FiltersBarProps,
  FilterState,
  FilterBarItem,
  FilterBarLayout,
  CustomFilter,
} from './types';
import { filterItemsToLayout, layoutToFilterItems } from './lib/filter-items';
import { getActiveCustomFilters } from './lib/custom-filters';
import { clearFilterValues, sameFilterValue } from './lib/filter-state';

const activeIdsKey = (ids: readonly string[] | undefined) => JSON.stringify(ids ?? []);

export function useFiltersBar({
  config,
  activeCustomFilterIds: controlledActiveIds,
  onActiveCustomFilterIdsChange,
}: FiltersBarProps) {
  const [ownFilters, setOwnFilters] = useState<FilterState>({ ...config?.initialFilters });
  const filters = useMemo<FilterState>(
    () =>
      controlledActiveIds ? { ...ownFilters, activeCustomFilterIds: controlledActiveIds } : ownFilters,
    [controlledActiveIds, ownFilters],
  );
  // Named rule filters live in the filter state, so `initialFilters.customFilters` seeds them.
  const customFilters = useMemo(() => filters.customFilters ?? [], [filters.customFilters]);
  const activeCustomFilterIds = useMemo(
    () => getActiveCustomFilters(filters).map((filter) => filter.id),
    [filters],
  );
  const [isCustomFiltersDrawerOpen, setIsCustomFiltersDrawerOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [layoutDraft, setLayoutDraft] = useState<{
    source: FilterBarLayout | undefined;
    layout: FilterBarLayout;
  } | null>(null);
  const [searchReset, setSearchReset] = useState(0);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [editingFilterItem, setEditingFilterItem] = useState<FilterBarItem | null>(null);
  const [filterFormSession, setFilterFormSession] = useState(0);

  const initialFilters = config?.initialFilters;
  const [seenInitialFilters, setSeenInitialFilters] = useState(initialFilters);
  // Inline configs often allocate fresh arrays and dates. Only changed seeds should
  // replace a user's edits, even when the host updates a different field.
  if (!sameFilterValue(seenInitialFilters, initialFilters)) {
    setSeenInitialFilters(initialFilters);
    const changes = Object.entries(initialFilters ?? {}).filter(
      ([key, value]) => !sameFilterValue(seenInitialFilters?.[key], value)
    );
    if (changes.length) setOwnFilters((prev) => ({ ...prev, ...Object.fromEntries(changes) }));
  }

  // Updates build on the latest state, so two in one tick (a debounced search and a
  // select) don't overwrite each other.
  const latestFilters = useRef(filters);
  useLayoutEffect(() => {
    latestFilters.current = filters;
  });

  const onFiltersChange = config?.onFiltersChange;
  // Applied ids the host changed from outside (a pinned chip) reach `onFiltersChange` too.
  const notifiedActiveKey = useRef(activeIdsKey(filters.activeCustomFilterIds));
  useEffect(() => {
    const key = activeIdsKey(filters.activeCustomFilterIds);
    if (key === notifiedActiveKey.current) return;
    notifiedActiveKey.current = key;
    onFiltersChange?.(filters);
  }, [filters, onFiltersChange]);

  const commitFilters = (next: FilterState) => {
    const activeChanged =
      activeIdsKey(next.activeCustomFilterIds) !== activeIdsKey(latestFilters.current.activeCustomFilterIds);
    latestFilters.current = next;
    notifiedActiveKey.current = activeIdsKey(next.activeCustomFilterIds);
    setOwnFilters(next);
    onFiltersChange?.(next);
    if (activeChanged) onActiveCustomFilterIdsChange?.(next.activeCustomFilterIds ?? []);
  };

  const updateFilters = (updates: Partial<FilterState>) => {
    commitFilters({ ...latestFilters.current, ...updates });
  };

  const appFields = useMemo(() => config?.fields || [], [config?.fields]);
  const layoutSource = config?.initialLayout ?? config?.defaultFilters;
  // Keep only serializable layout choices in state. Labels, options and icons
  // always come from the latest fields, including after a reorder.
  const draftIsCurrent = layoutDraft && sameFilterValue(layoutDraft.source, layoutSource);
  if (layoutDraft && !draftIsCurrent) setLayoutDraft(null);
  const layout = draftIsCurrent ? layoutDraft.layout : layoutSource;
  const filterBarItems = useMemo(
    () => layoutToFilterItems(layout ?? [], appFields),
    [layout, appFields],
  );

  const setFilterBarItems = (items: FilterBarItem[]) => {
    const next = filterItemsToLayout(items, appFields, layout ?? []);
    setLayoutDraft({ source: layoutSource, layout: next });
    config?.onLayoutChange?.(next);
  };

  const dropFilterValue = (key: string) => {
    const current = latestFilters.current;
    if (!Object.prototype.hasOwnProperty.call(current, key)) return;
    const next = { ...current };
    delete next[key];
    commitFilters(next);
  };

  const clearFilters = () => {
    setSearchReset((version) => version + 1);
    commitFilters(clearFilterValues(latestFilters.current));
  };

  const toggleCustomFilter = (filterId: string) => {
    const current = latestFilters.current.activeCustomFilterIds ?? [];
    updateFilters({
      activeCustomFilterIds: current.includes(filterId)
        ? current.filter((id) => id !== filterId)
        : [...current, filterId],
    });
  };

  // Edits made in an earlier edit session stay: entering edit mode never resets the items.
  const toggleEditMode = () => {
    setIsEditMode((editing) => !editing);
  };

  const handleAddFilter = () => {
    setEditingFilterItem(null);
    setFilterFormSession((n) => n + 1);
    setIsFilterDrawerOpen(true);
  };

  const handleEditFilter = (item: FilterBarItem) => {
    setEditingFilterItem(item);
    setFilterFormSession((n) => n + 1);
    setIsFilterDrawerOpen(true);
  };

  const handleSaveFilterItem = (item: Omit<FilterBarItem, 'id' | 'order'>) => {
    if (editingFilterItem) {
      const updatedItems = filterBarItems.map((i) =>
        i.id === editingFilterItem.id
          ? { ...item, id: editingFilterItem.id, order: i.order }
          : i,
      );
      setFilterBarItems(updatedItems);
      if (editingFilterItem.type !== item.type) dropFilterValue(editingFilterItem.key);
    } else {
      const newItem: FilterBarItem = {
        ...item,
        id: `filter-${item.fieldId}-0`,
        order: filterBarItems.length + 1,
      };
      setFilterBarItems([...filterBarItems, newItem]);
    }
    setEditingFilterItem(null);
  };

  const handleRemoveFilter = (id: string) => {
    const removed = filterBarItems.find((item) => item.id === id);
    if (!removed) return;
    const remaining = filterBarItems.filter((item) => item.id !== id);
    setFilterBarItems(remaining);
    if (!remaining.some((item) => item.key === removed.key)) dropFilterValue(removed.key);
  };

  // A newly created filter is applied right away; a deleted one stops applying.
  const handleCustomFiltersSave = (newFilters: CustomFilter[]) => {
    const previous = latestFilters.current;
    const previousIds = new Set((previous.customFilters ?? []).map((filter) => filter.id));
    const nextIds = new Set(newFilters.map((filter) => filter.id));
    updateFilters({
      customFilters: newFilters,
      activeCustomFilterIds: [
        ...(previous.activeCustomFilterIds ?? []).filter((id) => nextIds.has(id)),
        ...newFilters.filter((filter) => !previousIds.has(filter.id)).map((filter) => filter.id),
      ],
    });
  };

  return {
    appFields,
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
  };
}
