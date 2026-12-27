import type { PreviewEnv } from 'publikit-catalog/env';

/** What the compare control cycles through. `off` is one frame. */
export const COMPARE_MODES = ['off', 'theme', 'direction'] as const;

export type CompareMode = (typeof COMPARE_MODES)[number];

export interface ComparePane {
  /** Empty when a single frame is showing. */
  label: string;
  env: PreviewEnv;
}

/** The two frames a comparison shows, or the one frame the toolbar is already driving. */
export function comparePanes(env: PreviewEnv, mode: CompareMode): ComparePane[] {
  if (mode === 'theme') {
    return [
      { label: 'Light', env: { ...env, theme: 'light' } },
      { label: 'Dark', env: { ...env, theme: 'dark' } },
    ];
  }
  if (mode === 'direction') {
    return [
      { label: 'LTR', env: { ...env, dir: 'ltr' } },
      { label: 'RTL', env: { ...env, dir: 'rtl' } },
    ];
  }
  return [{ label: '', env }];
}

export function nextCompareMode(mode: CompareMode): CompareMode {
  return COMPARE_MODES[(COMPARE_MODES.indexOf(mode) + 1) % COMPARE_MODES.length];
}
