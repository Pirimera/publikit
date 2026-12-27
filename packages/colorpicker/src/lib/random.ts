import { hsvaToHex, parseHsva, type HsvaColor } from './color-model';
import {
  contrastRatioHsva,
  getContrastThreshold,
  meetsContrastThreshold,
  type ContrastCategory,
  type ContrastContent,
  type ContrastLevel,
} from './contrast';

export interface RandomHsvaOptions {
  /** Keep this alpha instead of randomising / forcing opaque. */
  alpha?: number;
}

/** Uniform random solid color in HSVA. Alpha defaults to 1 unless overridden. */
export function randomHsva(options?: RandomHsvaOptions): HsvaColor {
  return {
    h: Math.random() * 360,
    s: Math.random(),
    v: Math.random(),
    a: options?.alpha ?? 1,
  };
}

/** Extremes bound every channel after compositing at fixed opacity. */
export function contrastFallback(bg: HsvaColor, threshold: number, alpha: number): HsvaColor | null {
  for (const v of [0, 1]) {
    const candidate = { h: 0, s: 0, v, a: alpha };
    if (meetsContrastThreshold(contrastRatioHsva(candidate, bg), threshold)) return candidate;
  }
  return null;
}

/** Check the actual eight-bit output. Never send a failing color as a safe result. */
export function randomContrastSafeHsva(
  bg: HsvaColor,
  category: ContrastCategory = 'normal-text',
  level: ContrastLevel = 'AA',
  content?: ContrastContent,
  options?: RandomHsvaOptions & { maxAttempts?: number },
): HsvaColor | null {
  const threshold = getContrastThreshold(category, level, content);
  const alpha = Math.round((options?.alpha ?? 1) * 255) / 255;
  const fallback = contrastFallback(bg, threshold, alpha);
  if (!fallback) return null;
  const maxAttempts = options?.maxAttempts ?? 48;
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = parseHsva(hsvaToHex(randomHsva({ alpha })));
    if (candidate && meetsContrastThreshold(contrastRatioHsva(candidate, bg), threshold)) return candidate;
  }
  return fallback;
}
