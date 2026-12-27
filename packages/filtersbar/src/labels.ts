import {
  DEFAULT_RULE_BUILDER_LABELS,
  type RuleBuilderLabels,
} from '@publikit/rulebuilder';
import type { FilterBarItemType, FilterColor } from './types';

export interface FiltersBarChromeLabels {
  addFilter: string;
  noFiltersConfigured: string;
  filters: string;
  editFilterBar: string;
  /** Leaves filter bar edit mode; layout changes are reported as they happen. */
  doneEditing: string;
  clear: string;
  /** `{label}` is replaced with the filter label. */
  editFilter: string;
  /** `{label}` is replaced with the filter label. */
  removeFilter: string;
  /** Name of a filter's grip, which moves it by pointer drag or with the keyboard. `{label}` is replaced. */
  moveFilter: string;
  /** Group name of the applied custom filter chips. */
  appliedFilters: string;
  /** Chip button that stops applying a custom filter. `{name}` is replaced. */
  unapplyFilter: string;
}

export interface FiltersBarInputLabels {
  search: string;
  select: string;
  selectItems: string;
  /** Shown when typing in a multi-select matches no option. */
  noMatches: string;
  typeAndPressEnter: string;
  previous: string;
  next: string;
  /** `{tag}` is replaced. */
  removeTag: string;
  /** `{value}` and `{max}` are replaced. */
  rateOutOf: string;
  /** `{count}` is replaced. */
  selectedCount: string;
  /** Accessible name of the clear button on `select` and `multiSelect` filters. */
  clearFilter: string;
}

export interface FiltersBarAddDrawerLabels {
  titleAdd: string;
  titleEdit: string;
  descriptionAdd: string;
  descriptionEdit: string;
  field: string;
  selectField: string;
  /** `{types}` is replaced with the field's filter types as a localized list. */
  allowedFilterTypes: string;
  filterType: string;
  selectFilterType: string;
  label: string;
  /** `{name}` is replaced with the field name. */
  labelHint: string;
  placeholder: string;
  placeholderText: string;
  cancel: string;
  addFilter: string;
  saveChanges: string;
}

export interface FiltersBarCustomDrawerLabels {
  title: string;
  description: string;
  createNewFilter: string;
  editFilter: string;
  filterName: string;
  filterNamePlaceholder: string;
  color: string;
  filterRules: string;
  cancel: string;
  createFilter: string;
  saveChanges: string;
  savedFilters: string;
  noFiltersCreated: string;
  createFirstFilter: string;
  /** Templates below replace `{name}` with the filter name. */
  applyFilter: string;
  pinFilter: string;
  unpinFilter: string;
  editFilterNamed: string;
  deleteFilter: string;
  confirmDelete: string;
  confirmDeleteAction: string;
  close: string;
}

export interface FiltersBarLabels {
  bar: FiltersBarChromeLabels;
  inputs: FiltersBarInputLabels;
  addDrawer: FiltersBarAddDrawerLabels;
  customDrawer: FiltersBarCustomDrawerLabels;
  filterTypes: Record<FilterBarItemType, string>;
  colors: Record<FilterColor, string>;
  ruleBuilder: Required<RuleBuilderLabels>;
}

export type FiltersBarLabelsInput = {
  [K in keyof FiltersBarLabels]?: Partial<FiltersBarLabels[K]>;
};

export const DEFAULT_FILTERS_BAR_LABELS: FiltersBarLabels = {
  bar: {
    addFilter: 'Add filter',
    noFiltersConfigured: 'No filters configured',
    filters: 'Filters',
    editFilterBar: 'Edit filter bar',
    doneEditing: 'Done',
    clear: 'Clear',
    editFilter: 'Edit filter: {label}',
    removeFilter: 'Remove filter: {label}',
    moveFilter: 'Move filter: {label}',
    appliedFilters: 'Applied filters',
    unapplyFilter: 'Stop applying {name}',
  },
  inputs: {
    search: 'Search...',
    select: 'Select...',
    selectItems: 'Select items...',
    noMatches: 'No results',
    typeAndPressEnter: 'Type and press Enter',
    previous: 'Previous period',
    next: 'Next period',
    removeTag: 'Remove {tag}',
    rateOutOf: 'Rate {value} out of {max}',
    selectedCount: '{count} selected',
    clearFilter: 'Clear filter',
  },
  addDrawer: {
    titleAdd: 'Add Filter',
    titleEdit: 'Edit Filter',
    descriptionAdd: 'Select a field and filter type to add a new filter',
    descriptionEdit: 'Modify the filter configuration',
    field: 'Field',
    selectField: 'Select a field',
    allowedFilterTypes: 'Available types: {types}',
    filterType: 'Filter Type',
    selectFilterType: 'Select a filter type',
    label: 'Label (optional)',
    labelHint: 'Leave empty to use “{name}”',
    placeholder: 'Placeholder (optional)',
    placeholderText: 'Enter placeholder text',
    cancel: 'Cancel',
    addFilter: 'Add Filter',
    saveChanges: 'Save Changes',
  },
  customDrawer: {
    title: 'Custom Filters',
    description: 'Create and manage custom filters with advanced conditions and nested logic.',
    createNewFilter: 'Create New Filter',
    editFilter: 'Edit Filter',
    filterName: 'Filter Name',
    filterNamePlaceholder: 'Enter filter name',
    color: 'Color',
    filterRules: 'Filter Rules',
    cancel: 'Cancel',
    createFilter: 'Create Filter',
    saveChanges: 'Save Changes',
    savedFilters: 'Saved Filters',
    noFiltersCreated: 'No filters created yet',
    createFirstFilter: 'Create your first custom filter above to get started',
    applyFilter: 'Apply {name}',
    pinFilter: 'Pin {name}',
    unpinFilter: 'Unpin {name}',
    editFilterNamed: 'Edit {name}',
    deleteFilter: 'Delete {name}',
    confirmDelete: 'Delete “{name}”? This can’t be undone.',
    confirmDeleteAction: 'Delete',
    close: 'Close',
  },
  filterTypes: {
    search: 'Search',
    dateRange: 'Date range',
    dateSingle: 'Date',
    pill: 'Pill',
    select: 'Single select',
    chips: 'Chips',
    multiSelect: 'Multi select',
    rating: 'Rating',
    cascadeSelect: 'Cascade select',
    treeSelect: 'Tree select',
  },
  colors: {
    blue: 'Blue',
    green: 'Green',
    purple: 'Purple',
    orange: 'Orange',
    red: 'Red',
    pink: 'Pink',
  },
  ruleBuilder: DEFAULT_RULE_BUILDER_LABELS,
};

export function resolveFiltersBarLabels(labels?: FiltersBarLabelsInput): FiltersBarLabels {
  const defaults = DEFAULT_FILTERS_BAR_LABELS;
  return {
    bar: { ...defaults.bar, ...labels?.bar },
    inputs: { ...defaults.inputs, ...labels?.inputs },
    addDrawer: { ...defaults.addDrawer, ...labels?.addDrawer },
    customDrawer: { ...defaults.customDrawer, ...labels?.customDrawer },
    filterTypes: { ...defaults.filterTypes, ...labels?.filterTypes },
    colors: { ...defaults.colors, ...labels?.colors },
    ruleBuilder: { ...defaults.ruleBuilder, ...labels?.ruleBuilder },
  };
}

export { formatLabel } from '@publikit/rulebuilder';
