import { describe, expect, it, vi, afterEach } from 'bun:test';
import { dateGroupId, flattenGroups, groupByKey } from '../src/utils/group-items';

afterEach(() => {
  vi.useRealTimers();
});

describe('groupByKey', () => {
  it('keeps groups in the order their ids first appear', () => {
    const items = [
      { id: 'a', desk: 'news' },
      { id: 'b', desk: 'sport' },
      { id: 'c', desk: 'news' },
    ];
    expect(groupByKey(items, (item) => item.desk)).toEqual([
      { id: 'news', items: [items[0], items[2]] },
      { id: 'sport', items: [items[1]] },
    ]);
  });

  it('buckets dates and treats a missing date as undated', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-14T12:00:00'));
    expect(dateGroupId(new Date('2026-10-14T08:00:00'))).toBe('today');
    expect(dateGroupId(new Date('2026-10-13T08:00:00'))).toBe('yesterday');
    expect(dateGroupId(new Date('2026-11-14T08:00:00'))).toBe('upcoming');
    expect(dateGroupId(null)).toBe('undated');
    expect(dateGroupId(new Date('not a date'))).toBe('undated');
  });

  it('omits the items of a collapsed group and keeps its header', () => {
    const items = [
      { id: 'a', desk: 'news' },
      { id: 'b', desk: 'sport' },
    ];
    expect(flattenGroups(items, (item) => item.desk, ['news'])).toEqual([
      { kind: 'header', id: 'news', count: 1 },
      { kind: 'header', id: 'sport', count: 1 },
      { kind: 'item', item: items[1] },
    ]);
  });
});
