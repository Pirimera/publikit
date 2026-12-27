import { describe, expect, it } from 'bun:test';
import { buildActivityTimelineRows, formatActivityDay } from '../src';

interface Item {
  id: string;
  at: string;
  event: boolean;
}

const item = (id: string, at: string, event = true): Item => ({ id, at, event });
const options = {
  getId: (entry: Item) => entry.id,
  getDate: (entry: Item) => entry.at,
  isEvent: (entry: Item) => entry.event,
};

describe('buildActivityTimelineRows', () => {
  const items = [
    item('c1', '2026-12-07T09:00:00', false),
    item('e1', '2026-12-07T09:10:00'),
    item('e2', '2026-12-07T09:20:00'),
    item('e3', '2026-12-07T09:30:00'),
    item('c2', '2026-12-07T10:00:00', false),
  ];

  it('folds three or more consecutive events into one run', () => {
    const rows = buildActivityTimelineRows(items, options);
    expect(rows.map((row) => row.kind)).toEqual(['item', 'run', 'item']);
    const run = rows[1];
    expect(run.kind === 'run' && run.items.map((entry) => entry.id)).toEqual(['e1', 'e2', 'e3']);
    expect(run.key).toBe('e1');
  });

  it('keeps short runs and opened runs as single rows', () => {
    expect(buildActivityTimelineRows(items, { ...options, minRun: 4 }).map((row) => row.key)).toEqual([
      'c1',
      'e1',
      'e2',
      'e3',
      'c2',
    ]);
    expect(
      buildActivityTimelineRows(items, { ...options, expanded: new Set(['e1']) }).map((row) => row.key),
    ).toEqual(['c1', 'e1', 'e2', 'e3', 'c2']);
  });

  it('keeps a run open when pagination prepends an event or reverses the view', () => {
    const events = [item('earlier', '2026-12-07T09:01:00'), ...items.slice(1, 4)];
    for (const group of [events, [...events].reverse()]) {
      const rows = buildActivityTimelineRows(group, { ...options, expanded: new Set(['e1']) });
      expect(rows.map((row) => row.key)).toEqual(group.map((entry) => entry.id));
    }
  });

  it('reads short runs only once, even with a large folding threshold', () => {
    const events = Array.from({ length: 80 }, (_, i) => item(String(i), '2026-12-07T09:00:00'));
    let reads = 0;
    const rows = buildActivityTimelineRows(events, {
      ...options, minRun: 100,
      getDate: (entry) => { reads++; return entry.at; },
    });
    expect(rows).toHaveLength(events.length);
    expect(reads).toBeLessThanOrEqual(events.length * 2);
  });

  it('marks the first row of each day and never folds across days', () => {
    const rows = buildActivityTimelineRows(
      [
        item('e1', '2026-12-06T22:00:00'),
        item('e2', '2026-12-06T23:00:00'),
        item('e3', '2026-12-07T01:00:00'),
        item('e4', '2026-12-07T02:00:00'),
      ],
      options,
    );
    expect(rows.map((row) => [row.key, row.kind, row.dayStart])).toEqual([
      ['e1', 'item', true],
      ['e2', 'item', false],
      ['e3', 'item', true],
      ['e4', 'item', false],
    ]);
  });
});

describe('formatActivityDay', () => {
  const now = new Date('2026-12-07T12:00:00');

  it('says today and yesterday in the reader language', () => {
    expect(formatActivityDay('2026-12-07T08:00:00', 'en', now)).toBe('Today');
    expect(formatActivityDay('2026-12-06T23:59:00', 'en', now)).toBe('Yesterday');
    expect(formatActivityDay('2026-12-07T08:00:00', 'tr', now)).toBe('Bugün');
  });

  it('uses the weekday within a week, then the date, with the year only when it differs', () => {
    expect(formatActivityDay('2026-12-04T08:00:00', 'en', now)).toBe('Friday');
    expect(formatActivityDay('2026-11-20T08:00:00', 'en', now)).toBe('November 20');
    expect(formatActivityDay('2025-11-20T08:00:00', 'en', now)).toBe('November 20, 2025');
  });
});
