import { describe, expect, it } from 'bun:test';
import type { Field } from '@publikit/rulebuilder';
import type { CustomFilter, FilterGroup } from '../src/types';
import { filterItemsByCustomFilters } from '../src/lib/custom-filters';

const fields: Field[] = [
  { id: 'status', name: 'Status', type: 'select' },
  { id: 'tags', name: 'Tags', type: 'tags' },
];

const createGroup = (rules: FilterGroup['rules']): FilterGroup => ({
  id: 'group',
  rules,
  logic: rules.slice(1).map((): 'AND' => 'AND'),
  order: rules.map((rule) => ({ type: 'rule', id: rule.id })),
});

describe('filterItemsByCustomFilters', () => {
  it('combines multiple active custom filters with AND', () => {
    const filters: CustomFilter[] = [
      {
        id: 'published',
        name: 'Published',
        color: 'blue',
        groups: [
          createGroup([{ id: 'status', field: 'status', condition: 'is', value: 'published' }]),
        ],
      },
      {
        id: 'news',
        name: 'News',
        color: 'green',
        groups: [
          createGroup([{ id: 'tag', field: 'tags', condition: 'contains', value: 'news' }]),
        ],
      },
    ];

    const result = filterItemsByCustomFilters(
      [
        { id: '1', status: 'published', tags: ['news'] },
        { id: '2', status: 'draft', tags: ['news'] },
        { id: '3', status: 'published', tags: ['sports'] },
      ],
      { customFilters: filters, activeCustomFilterIds: filters.map((filter) => filter.id) },
      { fields }
    );

    expect(result.map((item) => item.id)).toEqual(['1']);
  });

  it('returns a copy of all items when no filters are active', () => {
    const items = [{ id: '1' }];
    const result = filterItemsByCustomFilters(items, undefined);
    expect(result).toEqual(items);
    expect(result).not.toBe(items);
  });
});
