import { describe, expect, it, vi } from 'bun:test';
import { applyFilterOrder, layoutToFilterItems, sortFilterItems } from '../src/lib/filter-items';
import type { FilterBarItem } from '../src/types';

describe('layoutToFilterItems', () => {
  it('numbers items from 1 in layout order and skips configs without a field', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const items = layoutToFilterItems(
      [
        { fieldId: 'status', filterType: 'select', order: 10 },
        { fieldId: 'missing', filterType: 'search', order: 5 },
        { fieldId: 'title', filterType: 'search', order: 2 },
      ],
      [
        { id: 'title', name: 'Title', type: 'text', allowedFilterTypes: ['search'] },
        { id: 'status', name: 'Status', type: 'select', allowedFilterTypes: ['select'] },
      ],
    );
    expect(items.map(({ fieldId, order }) => `${fieldId}${order}`)).toEqual(['title1', 'status2']);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('keeps nested options for tree filters', () => {
    const [item] = layoutToFilterItems(
      [{ fieldId: 'category', filterType: 'treeSelect', order: 1 }],
      [
        {
          id: 'category',
          name: 'Category',
          type: 'select',
          allowedFilterTypes: ['treeSelect'],
          options: [
            {
              value: 'news',
              label: 'News',
              children: [{ value: 'politics', label: 'Politics' }],
            },
            { value: 'sports', label: 'Sports' },
          ],
        },
      ],
    );

    expect(item.options).toEqual([
      { value: 'news', label: 'News', children: [{ value: 'politics', label: 'Politics' }] },
      { value: 'sports', label: 'Sports' },
    ]);
  });
});

const item = (id: string, order: number) =>
  ({ id, fieldId: id, label: id, type: 'search', order }) as unknown as FilterBarItem;

// Stored out of display order on purpose: the bar follows `order`, not the array index.
const items = [item('c', 3), item('a', 1), item('b', 2)];
const summary = (list: FilterBarItem[]) => list.map(({ id, order }) => `${id}${order}`).join(' ');

describe('sortFilterItems', () => {
  it('sorts by order', () => {
    expect(summary(sortFilterItems(items))).toBe('a1 b2 c3');
  });
});

describe('applyFilterOrder', () => {
  it('follows the order the list reports and renumbers from 1', () => {
    expect(summary(applyFilterOrder(items, ['b', 'c', 'a']))).toBe('b1 c2 a3');
  });

  it('keeps an item the order leaves out after the ones it names', () => {
    expect(summary(applyFilterOrder(items, ['c', 'a']))).toBe('c1 a2 b3');
  });
});
