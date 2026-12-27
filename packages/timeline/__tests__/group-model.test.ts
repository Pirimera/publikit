import { describe, expect, it } from 'bun:test';
import {
  clampProgress,
  filterCollapsedRows,
  groupChildIds,
  groupSummarySpan,
} from '../src/groupModel';
import { elbowPath } from '../src/edgePath';
import { addUtcDays, startOfUtcDay } from '../src/math';

const DAY = startOfUtcDay(new Date(Date.UTC(2026, 11, 1)));

describe('groupChildIds', () => {
  it('maps items to the preceding group', () => {
    const map = groupChildIds([
      { id: 'g1', kind: 'group', label: 'A' },
      { id: 'i1', kind: 'item', label: '1' },
      { id: 'i2', kind: 'item', label: '2' },
      { id: 'g2', kind: 'group', label: 'B' },
      { id: 'i3', kind: 'item', label: '3' },
    ]);
    expect(map.get('g1')).toEqual(['i1', 'i2']);
    expect(map.get('g2')).toEqual(['i3']);
  });
});

describe('filterCollapsedRows', () => {
  it('hides children of collapsed groups', () => {
    const rows = [
      { id: 'g1', kind: 'group' as const, label: 'A' },
      { id: 'i1', kind: 'item' as const, label: '1' },
      { id: 'g2', kind: 'group' as const, label: 'B' },
      { id: 'i2', kind: 'item' as const, label: '2' },
    ];
    expect(filterCollapsedRows(rows, new Set(['g1'])).map((row) => row.id)).toEqual(['g1', 'g2', 'i2']);
  });
});

describe('groupSummarySpan', () => {
  it('unions child bar spans', () => {
    const span = groupSummarySpan(
      ['a', 'b'],
      [
        { id: '1', rowId: 'a', span: { start: DAY, end: addUtcDays(DAY, 3) }, label: 'x' },
        { id: '2', rowId: 'b', span: { start: addUtcDays(DAY, 2), end: addUtcDays(DAY, 5) }, label: 'y' },
      ],
    );
    expect(span?.start.toISOString()).toBe(DAY.toISOString());
    expect(span?.end.toISOString()).toBe(addUtcDays(DAY, 5).toISOString());
  });
});

describe('clampProgress', () => {
  it('clamps to 0..1', () => {
    expect(clampProgress(-1)).toBe(0);
    expect(clampProgress(0.4)).toBe(0.4);
    expect(clampProgress(2)).toBe(1);
    expect(clampProgress(undefined)).toBeNull();
  });
});

describe('elbowPath', () => {
  it('routes finish-to-start with a vertical bend', () => {
    expect(elbowPath(10, 5, 40, 25)).toBe('M 10 5 H 11.5 V 25 H 40');
  });

  it('uses a straight horizontal when rows align and the successor is later', () => {
    expect(elbowPath(10, 5, 40, 5)).toBe('M 10 5 H 40');
  });
});
