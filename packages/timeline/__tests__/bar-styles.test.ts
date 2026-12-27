import { describe, expect, it } from 'bun:test';
import { timelineBarToneClass } from '../src/barStyles';
import { dayGridBackground, todayDayIndex } from '../src/chartChrome';
import { addUtcDays, startOfUtcDay } from '../src/math';

describe('timelineBarToneClass', () => {
  it('uses theme tokens for soft warning', () => {
    const classes = timelineBarToneClass('warning', 'soft');
    expect(classes).toContain('bg-warning/20');
    expect(classes).toContain('text-warning');
  });

  it('keeps critical start edge without forcing danger when tone is set', () => {
    const classes = timelineBarToneClass('success', 'solid', true);
    expect(classes).toContain('bg-success');
    expect(classes).toContain('border-s-4');
    expect(classes).not.toContain('bg-destructive/90');
  });

  it('paints default critical bars as danger', () => {
    const classes = timelineBarToneClass('default', 'solid', true);
    expect(classes).toContain('bg-destructive/90');
  });
});

describe('chartChrome', () => {
  it('flips the day-grid gradient for rtl', () => {
    expect(dayGridBackground(10, false)).toContain('to right');
    expect(dayGridBackground(10, true)).toContain('to left');
  });

  it('returns -1 when today is on the exclusive window end', () => {
    const start = startOfUtcDay(new Date(Date.UTC(2026, 11, 1)));
    const end = addUtcDays(start, 7);
    expect(todayDayIndex(end, start, end)).toBe(-1);
    expect(todayDayIndex(start, start, end)).toBe(0);
  });
});
