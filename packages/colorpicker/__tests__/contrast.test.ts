import { describe, expect, it } from 'bun:test';
import { parseHsva, type HsvaColor } from '../src/lib/color-model';
import {
  buildAaCurve,
  contrastRatioHsva,
  getContrastThreshold,
  isLargeText,
  meetsContrast,
  resolveContrastCategory,
  sampleAaCurve,
  supportsContrastLevel,
} from '../src/lib/contrast';

const WHITE = { h: 0, s: 0, v: 1, a: 1 };
const BLACK = { h: 0, s: 0, v: 0, a: 1 };

function mustParse(input: string): HsvaColor {
  const color = parseHsva(input);
  if (!color) throw new Error(`expected a parseable color: ${input}`);
  return color;
}

describe('contrast', () => {
  it('measures the 21:1 extreme and 1:1 against itself', () => {
    expect(contrastRatioHsva(BLACK, WHITE)).toBeCloseTo(21, 5);
    expect(contrastRatioHsva(WHITE, WHITE)).toBeCloseTo(1, 5);
  });

  it('uses WCAG sRGB coefficients and never rounds a miss into a pass', () => {
    expect(contrastRatioHsva(mustParse('red'), BLACK)).toBeCloseTo(5.252, 8);
    expect(meetsContrast(4.5 - 1e-10)).toBe(false);
    expect(contrastRatioHsva({ ...BLACK, a: 0 }, WHITE)).toBe(1);
  });

  it('builds the curve fast enough to follow a hue drag', () => {
    const start = performance.now();
    buildAaCurve(210, WHITE);
    expect(performance.now() - start).toBeLessThan(100);
  });

  it('composites translucent foregrounds before measuring', () => {
    const half = mustParse('#00000080');
    const ratio = contrastRatioHsva(half, WHITE);
    expect(ratio).toBeGreaterThan(1);
    expect(ratio).toBeLessThan(contrastRatioHsva(BLACK, WHITE));
  });

  it('maps category + level to WCAG thresholds', () => {
    expect(getContrastThreshold('normal-text', 'AA')).toBe(4.5);
    expect(getContrastThreshold('normal-text', 'AAA')).toBe(7);
    expect(getContrastThreshold('large-text', 'AA')).toBe(3);
    expect(getContrastThreshold('large-text', 'AAA')).toBe(4.5);
  });

  it('keeps graphics at 3:1 because WCAG defines no AAA tier for non-text', () => {
    expect(getContrastThreshold('graphics', 'AA')).toBe(3);
    expect(getContrastThreshold('graphics', 'AAA')).toBe(3);
    expect(supportsContrastLevel('graphics', 'AAA')).toBe(false);
    expect(supportsContrastLevel('graphics', 'AA')).toBe(true);
    expect(supportsContrastLevel('normal-text', 'AAA')).toBe(true);
  });

  it('resolves auto from the described content', () => {
    expect(resolveContrastCategory('auto')).toBe('graphics');
    expect(resolveContrastCategory('auto', { type: 'graphic' })).toBe('graphics');
    expect(resolveContrastCategory('auto', { type: 'text', fontSizePx: 16 })).toBe(
      'normal-text',
    );
    expect(resolveContrastCategory('auto', { type: 'text', fontSizePx: 24 })).toBe(
      'large-text',
    );
    expect(
      resolveContrastCategory('auto', { type: 'text', fontSizePx: 19, fontWeight: 700 }),
    ).toBe('large-text');
    expect(resolveContrastCategory('normal-text', { type: 'graphic' })).toBe('normal-text');
  });

  it('applies the large-text bold rule', () => {
    expect(isLargeText(24)).toBe(true);
    expect(isLargeText(18.66, 700)).toBe(false);
    expect(isLargeText(14 * 96 / 72, 700)).toBe(true);
    expect(isLargeText(18.66, 400)).toBe(false);
    expect(isLargeText(undefined)).toBe(false);
  });

  it('checks a ratio against category thresholds', () => {
    expect(meetsContrast(4.6, 'normal-text', 'AA')).toBe(true);
    expect(meetsContrast(4.4, 'normal-text', 'AA')).toBe(false);
    expect(meetsContrast(3.1, 'graphics', 'AAA')).toBe(true);
  });

  it('interpolates the dark and light limits and clamps saturation at the ends', () => {
    const { lower, upper } = buildAaCurve(210, WHITE, 4.5, 1, 24);
    expect(lower).toHaveLength(25);
    expect(upper.every((v) => v === 1)).toBe(true);
    expect(sampleAaCurve(lower, 4 / 24)).toBeCloseTo(lower[4], 6);
    expect(sampleAaCurve(lower, 4.5 / 24)).toBeCloseTo((lower[4] + lower[5]) / 2, 6);
    expect(sampleAaCurve(lower, -1)).toBe(lower[0]);
    expect(sampleAaCurve(lower, 2)).toBe(lower[24]);
  });

  it('finds both passing ends on mid-grey and marks the whole plane when neither passes', () => {
    const bg = mustParse('#757575');
    const { lower, upper } = buildAaCurve(0, bg, 4.5);
    expect(lower[0]).toBeGreaterThan(0);
    expect(upper[0]).toBeLessThan(1);
    expect(lower[0]).toBeLessThan(upper[0]);
    const impossible = buildAaCurve(0, bg, 7);
    expect(impossible.lower.every(v => v === 0)).toBe(true);
    expect(impossible.upper.every(v => v === 1)).toBe(true);
  });

  it('agrees with direct compositing across dark, light and mid-tone surfaces at different opacities', () => {
    let mismatches = 0;
    for (const bg of [WHITE, BLACK, mustParse('#757575'), mustParse('#13557e')]) {
      for (const a of [0, 0.25, 0.75, 1]) {
        for (const h of [0, 120, 215, 359]) {
          const { lower, upper } = buildAaCurve(h, bg, 3, a, 12);
          for (let i = 0; i <= 12; i++) {
            for (let j = 0; j < 20; j++) {
              const v = (j + 0.5) / 20;
              const ratio = contrastRatioHsva({ h, s: i / 12, v, a }, bg);
              const inBand = v > lower[i] && v < upper[i];
              if (Math.abs(ratio - 3) > 0.001 && inBand !== (ratio < 3)) mismatches++;
            }
          }
        }
      }
    }
    expect(mismatches).toBe(0);
  });
});
