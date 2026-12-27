import { describe, expect, it } from 'bun:test';
import { DEFAULT_FILTERS_BAR_LABELS, formatLabel, resolveFiltersBarLabels } from '../src/labels';

describe('filters bar labels', () => {
  it('merges partial sections over the defaults', () => {
    const labels = resolveFiltersBarLabels({ bar: { clear: 'Reset' }, colors: { red: 'Rot' } });

    expect(labels.bar.clear).toBe('Reset');
    expect(labels.bar.filters).toBe(DEFAULT_FILTERS_BAR_LABELS.bar.filters);
    expect(labels.colors.red).toBe('Rot');
    expect(labels.ruleBuilder).toEqual(DEFAULT_FILTERS_BAR_LABELS.ruleBuilder);
  });

  it('replaces known placeholders and keeps unknown ones', () => {
    expect(formatLabel('Filter by {label}', { label: 'Status' })).toBe('Filter by Status');
    expect(formatLabel('{value}/{max} {x}', { value: 3, max: 5 })).toBe('3/5 {x}');
  });
});
