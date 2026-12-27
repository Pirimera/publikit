/**
 * WCAG 2.x contrast math and the iso-contrast ("AA") boundary curve
 * drawn across the saturation/value plane.
 */

import { convertColor } from '@ui-sdk/core/color';
import { clamp } from '@publikit/utils';
import { hsvaToColor, type HsvaColor } from './color-model';

/**
 * Contrast target category (WCAG content type).
 * `auto` derives the effective category from {@link ContrastContent}.
 */
export type ContrastCategory = 'auto' | 'large-text' | 'normal-text' | 'graphics';

/** WCAG conformance level. */
export type ContrastLevel = 'AA' | 'AAA';

/**
 * What the picked color will be used for. Lets `auto` resolve from text
 * size/weight (large vs normal text) or fall back to graphics.
 */
export interface ContrastContent {
  type: 'text' | 'graphic';
  /** Rendered font size in CSS px. */
  fontSizePx?: number;
  /** Numeric font weight (700+ counts as bold for the large-text rule). */
  fontWeight?: number;
}

/** WCAG large text: >= 24px, or >= 14pt when bold. */
export function isLargeText(fontSizePx?: number, fontWeight?: number): boolean {
  if (fontSizePx == null) return false;
  const bold = (fontWeight ?? 400) >= 700;
  return bold ? fontSizePx >= (14 * 96) / 72 : fontSizePx >= 24;
}

/** Resolve `auto` against the described content; other categories pass through. */
export function resolveContrastCategory(
  category: ContrastCategory,
  content?: ContrastContent,
): Exclude<ContrastCategory, 'auto'> {
  if (category !== 'auto') return category;
  if (content?.type !== 'text') return 'graphics';
  return isLargeText(content.fontSizePx, content.fontWeight)
    ? 'large-text'
    : 'normal-text';
}

/**
 * WCAG 2.x defines AAA (1.4.6) for text only. Non-text contrast (1.4.11)
 * has a single 3:1 requirement, so AAA is not offered for graphics.
 */
export function supportsContrastLevel(
  category: ContrastCategory,
  level: ContrastLevel,
  content?: ContrastContent,
): boolean {
  if (level === 'AA') return true;
  return resolveContrastCategory(category, content) !== 'graphics';
}

/**
 * Threshold for category + level.
 * - Normal text: AA 4.5 / AAA 7 (1.4.3, 1.4.6)
 * - Large text: AA 3 / AAA 4.5 (1.4.3, 1.4.6)
 * - Graphics: 3 at every level — WCAG defines no AAA tier for non-text (1.4.11)
 */
export function getContrastThreshold(
  category: ContrastCategory,
  level: ContrastLevel,
  content?: ContrastContent,
): number {
  const effective = resolveContrastCategory(category, content);
  switch (effective) {
    case 'normal-text':
      return level === 'AA' ? 4.5 : 7;
    case 'large-text':
      return level === 'AA' ? 3 : 4.5;
    case 'graphics':
      return 3;
    default: {
      const _exhaustive: never = effective;
      return _exhaustive;
    }
  }
}

type Rgb = [number, number, number];

function rgb(color: HsvaColor): Rgb {
  const [r, g, b] = convertColor(hsvaToColor(color), 'srgb').coords;
  return [clamp(r ?? 0, 0, 1), clamp(g ?? 0, 0, 1), clamp(b ?? 0, 0, 1)];
}

// WCAG 2.2 relative luminance uses these exact sRGB coefficients.
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
function linear(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(r: number, g: number, b: number) {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Composite in sRGB over the host's opaque background before linearizing. */
function composite(fg: Rgb, bg: Rgb, alpha: number, value = 1) {
  const scale = alpha * value;
  return luminance(
    fg[0] * scale + bg[0] * (1 - alpha),
    fg[1] * scale + bg[1] * (1 - alpha),
    fg[2] * scale + bg[2] * (1 - alpha),
  );
}

export function contrastRatioHsva(fg: HsvaColor, bg: HsvaColor): number {
  const background = rgb(bg);
  const back = luminance(...background);
  const front = composite(rgb(fg), background, fg.a);
  return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
}

export function meetsContrastThreshold(ratio: number, threshold: number): boolean {
  return ratio >= threshold;
}

export function meetsContrast(
  ratio: number,
  category: ContrastCategory = 'normal-text',
  level: ContrastLevel = 'AA',
  content?: ContrastContent,
): boolean {
  return meetsContrastThreshold(ratio, getContrastThreshold(category, level, content));
}

/** At each saturation the failing interval lies between these two brightness values. */
export interface AaCurve {
  lower: number[];
  upper: number[];
}

/**
 * Brightness multiplies all three sRGB channels. Luminance is monotone along
 * each column, but contrast can pass at both ends and fail in the middle.
 * Solve the two luminance cutoffs independently, clipping to the visible plane.
 */
export function buildAaCurve(h: number, bg: HsvaColor, threshold = 4.5, alpha = 1, steps = 96): AaCurve {
  const background = rgb(bg);
  const base = luminance(...background) + 0.05;
  const dark = base / threshold - 0.05;
  const light = base * threshold - 0.05;
  const lower: number[] = [];
  const upper: number[] = [];
  const pure = rgb({ h, s: 1, v: 1, a: 1 });
  const minimum = composite(pure, background, alpha, 0);

  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const full: Rgb = [1 - s + s * pure[0], 1 - s + s * pure[1], 1 - s + s * pure[2]];
    const maximum = composite(full, background, alpha);
    const boundary = (target: number) => {
      if (target <= minimum) return 0;
      if (target >= maximum) return 1;
      let lo = 0;
      let hi = 1;
      // Subpixel precision even at 3x display density.
      for (let j = 0; j < 14; j++) {
        const mid = (lo + hi) / 2;
        if (composite(full, background, alpha, mid) < target) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    };
    lower.push(boundary(dark));
    upper.push(boundary(light));
  }
  return { lower, upper };
}

/** Linear interpolation between adjacent saturation samples, in constant time. */
export function sampleAaCurve(samples: number[], s: number): number {
  const last = samples.length - 1;
  const t = clamp(s, 0, 1) * last;
  const i = Math.floor(t);
  return samples[i] + (samples[Math.min(last, i + 1)] - samples[i]) * (t - i);
}
