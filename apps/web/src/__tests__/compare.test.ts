import { describe, expect, it } from 'bun:test';
import { frameUrl, parseEnv, readSafeArea, serializeEnv } from 'publikit-catalog/env';
import { comparePanes, nextCompareMode } from '../app/compare';
import type { PreviewEnv } from 'publikit-catalog/env';

const ENV: PreviewEnv = { theme: 'light', dir: 'ltr', locale: 'en' };

describe('compare', () => {
  it('shows one frame until a comparison is chosen', () => {
    expect(comparePanes(ENV, 'off')).toEqual([{ label: '', env: ENV }]);
  });

  it('pairs light with dark, and ltr with rtl, keeping the rest of the toolbar', () => {
    const themed = comparePanes({ ...ENV, locale: 'tr' }, 'theme');
    expect(themed.map((pane) => pane.label)).toEqual(['Light', 'Dark']);
    expect(themed.map((pane) => pane.env.theme)).toEqual(['light', 'dark']);
    expect(themed.every((pane) => pane.env.locale === 'tr')).toBe(true);

    const directed = comparePanes({ ...ENV, theme: 'dark' }, 'direction');
    expect(directed.map((pane) => [pane.label, pane.env.dir])).toEqual([
      ['LTR', 'ltr'],
      ['RTL', 'rtl'],
    ]);
    expect(directed.every((pane) => pane.env.theme === 'dark')).toBe(true);
  });

  it('cycles through both comparisons and back to a single frame', () => {
    expect(nextCompareMode('off')).toBe('theme');
    expect(nextCompareMode('theme')).toBe('direction');
    expect(nextCompareMode('direction')).toBe('off');
  });
});

describe('frame address', () => {
  it('keeps valid preferences from older links and only writes current options', () => {
    const env = parseEnv('#palette=retired&theme=dark&dir=rtl&locale=ar');
    expect(serializeEnv(env)).toBe('theme=dark&dir=rtl&locale=ar');
    expect(parseEnv('#palette=retired&theme=unknown')).toEqual(ENV);
  });

  it('carries the safe-area inset and ignores a size the toolbar does not set', () => {
    expect(frameUrl('ui/button', ENV, undefined, 34)).toBe('/frame/?demo=ui%2Fbutton&inset=34#theme=light&dir=ltr&locale=en');
    expect(frameUrl('ui/button', ENV, 'Sizes', 34)).toContain('story=Sizes');
    expect(frameUrl('ui/button', ENV)).not.toContain('inset');
    expect(readSafeArea('?inset=34')).toBe(34);
    expect(readSafeArea('?inset=0')).toBe(0);
    expect(readSafeArea('?inset=400')).toBe(0);
    expect(readSafeArea('')).toBe(0);
  });
});
