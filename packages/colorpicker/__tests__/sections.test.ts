import { describe, expect, it } from 'bun:test';
import {
  DEFAULT_COLOR_PICKER_SECTIONS,
  resolveColorPickerSections,
} from '../src/lib/sections';

describe('resolveColorPickerSections', () => {
  it('defaults every section to on', () => {
    expect(resolveColorPickerSections()).toEqual(DEFAULT_COLOR_PICKER_SECTIONS);
  });

  it('applies the sections map', () => {
    expect(resolveColorPickerSections({ area: false, fields: false })).toMatchObject({
      area: false,
      fields: false,
      hue: true,
    });
  });

  it('lets the alpha prop override sections.alpha', () => {
    expect(resolveColorPickerSections({ alpha: true }, false)).toMatchObject({
      alpha: false,
    });
  });
});
