import { describe, expect, it } from 'bun:test';
import {
  colorListIncludes,
  harmonyColors,
  normalizePresets,
  tintShadeColors,
  toggleFavoriteColor,
} from '../src/lib/palette';

const RED = { h: 0, s: 1, v: 1, a: 1 };

describe('palette', () => {
  it('builds complementary and triad harmonies from the seed hue', () => {
    expect(harmonyColors(RED, 'complementary')).toEqual(['#00ffff']);
    expect(harmonyColors(RED, 'triad')).toEqual(['#00ff00', '#0000ff']);
  });

  it('builds a shade → base → tint ladder with the base in the middle', () => {
    const ladder = tintShadeColors(RED, 2);
    expect(ladder).toHaveLength(5);
    expect(ladder[2]).toBe('#ff0000');
    // Mixed toward black first, toward white last.
    expect(ladder[0] < ladder[1]).toBe(true);
    expect(ladder[4]).toMatch(/^#ff[0-9a-f]{4}$/);
    expect(new Set(ladder).size).toBe(5);
  });

  it('keeps a translucent seed translucent in every derived swatch', () => {
    const half = { ...RED, a: 0.5 };
    expect(harmonyColors(half, 'complementary')).toEqual(['#00ffff80']);
    for (const color of tintShadeColors(half, 2)) expect(color).toMatch(/80$/);
  });

  it('normalizes flat presets into a single unlabeled group', () => {
    expect(normalizePresets(['#fff', '#000'])).toEqual([
      { label: '', colors: ['#fff', '#000'] },
    ]);
  });

  it('keeps labeled groups and drops empty ones', () => {
    expect(
      normalizePresets([
        { label: 'Brand', colors: ['#2563eb'] },
        { label: 'Empty', colors: [] },
      ]),
    ).toEqual([{ label: 'Brand', colors: ['#2563eb'] }]);
  });

  it('toggles favorites case-insensitively and respects max length', () => {
    expect(toggleFavoriteColor([], '#AABBCC')).toEqual(['#AABBCC']);
    expect(toggleFavoriteColor(['#aabbcc'], '#AABBCC')).toEqual([]);
    expect(toggleFavoriteColor(['#1', '#2'], '#3', 2)).toEqual(['#3', '#1']);
  });

  it('checks membership case-insensitively', () => {
    expect(colorListIncludes(['#AaBbCc'], '#aabbcc')).toBe(true);
    expect(colorListIncludes(['#000'], '#fff')).toBe(false);
  });
});
