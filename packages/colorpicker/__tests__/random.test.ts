import { hsvaToHex, parseHsva } from '../src/lib/color-model';
import { describe, expect, it } from 'bun:test';
import { contrastRatioHsva, meetsContrastThreshold } from '../src/lib/contrast';
import { randomContrastSafeHsva, randomHsva } from '../src/lib/random';

const WHITE = { h: 0, s: 0, v: 1, a: 1 };
const BLACK = { h: 0, s: 0, v: 0, a: 1 };

describe('randomHsva', () => {
  it('returns values in range and respects alpha override', () => {
    const color = randomHsva({ alpha: 0.4 });
    expect(color.h).toBeGreaterThanOrEqual(0);
    expect(color.h).toBeLessThan(360);
    expect(color.s).toBeGreaterThanOrEqual(0);
    expect(color.s).toBeLessThanOrEqual(1);
    expect(color.v).toBeGreaterThanOrEqual(0);
    expect(color.v).toBeLessThanOrEqual(1);
    expect(color.a).toBe(0.4);
  });

  it('defaults to opaque', () => {
    expect(randomHsva().a).toBe(1);
  });
});

describe('randomContrastSafeHsva', () => {
  it('does not recommend a failing fallback when the target is impossible', () => {
    expect(randomContrastSafeHsva(WHITE, 'normal-text', 'AA', undefined, { alpha: 0.2 })).toBeNull();
    expect(randomContrastSafeHsva({ ...WHITE, v: 0.5 }, 'normal-text', 'AAA')).toBeNull();
  });

  it('checks the hex value the user receives at fractional opacity', () => {
    for (let i = 0; i < 80; i++) {
      const color = randomContrastSafeHsva(WHITE, 'normal-text', 'AA', undefined, { alpha: 0.65 });
      if (!color) throw new Error('expected a safe color');
      const emitted = parseHsva(hsvaToHex(color));
      if (!emitted) throw new Error('expected a valid color');
      expect(contrastRatioHsva(emitted, WHITE)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('meets AA against white for normal text', () => {
    for (let i = 0; i < 12; i++) {
      const color = randomContrastSafeHsva(WHITE, 'normal-text', 'AA');
      if (!color) throw new Error('expected a safe color');
      const ratio = contrastRatioHsva(color, WHITE);
      expect(meetsContrastThreshold(ratio, 4.5)).toBe(true);
    }
  });

  it('meets AA against black for graphics', () => {
    for (let i = 0; i < 12; i++) {
      const color = randomContrastSafeHsva(BLACK, 'graphics', 'AA');
      if (!color) throw new Error('expected a safe color');
      const ratio = contrastRatioHsva(color, BLACK);
      expect(meetsContrastThreshold(ratio, 3)).toBe(true);
    }
  });
});
