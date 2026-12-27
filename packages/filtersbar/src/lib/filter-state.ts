import type { FilterState } from '../types';
import { getActiveCustomFilters } from './custom-filters';

/** Compare the bar's value shapes without relying on object identity or key order. */
export function sameFilterValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && Object.is(a.getTime(), b.getTime());
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) &&
      a.length === b.length && a.every((item, i) => sameFilterValue(item, b[i]));
  }
  const entries = Object.entries(a);
  return entries.length === Object.keys(b).length && entries.every(([key, value]) =>
    Object.prototype.hasOwnProperty.call(b, key) && sameFilterValue(value, (b as FilterState)[key])
  );
}

const hasValue = (value: unknown): boolean => {
  if (value === undefined || value === null || value === '' || value === 'all') return false;
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(hasValue);
  }
  if (typeof value === 'boolean') return value;
  return true;
};

/** Whether anything narrows the list: a control value or an applied custom filter (saved definitions alone don't). */
export function hasActiveFilters(filters: FilterState): boolean {
  const { customFilters: _definitions, activeCustomFilterIds: _activeIds, ...values } = filters;
  return Object.values(values).some(hasValue) || getActiveCustomFilters(filters).length > 0;
}

/** Clears every control value and applied filter; saved custom filter definitions stay. */
export function clearFilterValues(filters: FilterState): FilterState {
  return filters.customFilters ? { customFilters: filters.customFilters } : {};
}
