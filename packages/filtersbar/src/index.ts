/**
 * @publikit/filtersbar - Configurable filter bar with custom rule filters
 *
 * Props-only: copy comes from `labels`, date formatting from `locale`, and
 * pinning from `pinnedFilterIds` / `onTogglePin`. Hosts wire i18n, routing,
 * and persistence around it.
 *
 * @packageDocumentation
 */

export { FiltersBar } from './FiltersBar';

export type * from './types';

export {
  DEFAULT_FILTERS_BAR_LABELS,
  resolveFiltersBarLabels,
  formatLabel,
} from './labels';
export type {
  FiltersBarLabels,
  FiltersBarLabelsInput,
  FiltersBarChromeLabels,
  FiltersBarInputLabels,
  FiltersBarAddDrawerLabels,
  FiltersBarCustomDrawerLabels,
} from './labels';

export {
  appFieldsToRuleBuilderFields,
  filterColors,
  filterConditions,
  filterItemsByCustomFilters,
  getActiveCustomFilters,
  isCustomFilterSavable,
} from './lib/custom-filters';
export type { CustomFilterSelection } from './lib/custom-filters';
export { filterItemsToLayout } from './lib/filter-items';
