import { describe, expect, it } from 'bun:test';
import {
  colorToHsva,
  formatAs,
  hsvaToColor,
  hsvaToHex,
  hueHex,
  normalizeValue,
  parseHsva,
} from '../src/lib/color-model';

describe('color-model', () => {
  it('round-trips HSVA through the SDK color', () => {
    const hsva = { h: 210, s: 0.5, v: 0.8, a: 0.25 };
    const back = colorToHsva(hsvaToColor(hsva));
    expect(back.h).toBeCloseTo(210, 5);
    expect(back.s).toBeCloseTo(0.5, 5);
    expect(back.v).toBeCloseTo(0.8, 5);
    expect(back.a).toBe(0.25);
  });

  it('parses any CSS color and gives greys the fallback hue', () => {
    expect(parseHsva('rgb(255 0 0)')).toMatchObject({ h: 0, s: 1, v: 1, a: 1 });
    expect(parseHsva('hsl(120 100% 50% / 0.5)')).toMatchObject({ h: 120, a: 0.5 });
    expect(parseHsva('rebeccapurple')).not.toBeNull();
    expect(parseHsva('not a color')).toBeNull();
    const grey = parseHsva('#808080');
    if (!grey) throw new Error('expected grey to parse');
    expect(colorToHsva(hsvaToColor(grey), 200).h).toBe(0);
  });

  it('maps wide-gamut input into the sRGB space used by the picker', () => {
    expect(parseHsva('color(display-p3 1 0 0)')).toEqual(parseHsva('#ff0000'));
  });

  it('writes hex with alpha only while translucent, and opaque when alpha is off', () => {
    expect(hsvaToHex({ h: 0, s: 1, v: 1, a: 1 })).toBe('#ff0000');
    expect(hsvaToHex({ h: 0, s: 1, v: 1, a: 0.5 })).toBe('#ff000080');
    expect(hsvaToHex({ h: 0, s: 1, v: 1, a: 0.5 }, false)).toBe('#ff0000');
  });

  it('normalizes a value to hex and leaves text that is not a color alone', () => {
    expect(normalizeValue('rgb(34, 184, 167)', true)).toBe('#22b8a7');
    expect(normalizeValue('#22B8A7CC', false)).toBe('#22b8a7');
    expect(normalizeValue('linear-gradient(red, blue)', true)).toBe('linear-gradient(red, blue)');
  });

  it('formats for copying in the field format', () => {
    const hsva = parseHsva('#22b8a7cc');
    if (!hsva) throw new Error('expected a color');
    expect(formatAs(hsva, 'hex', true)).toBe('#22b8a7cc');
    expect(formatAs(hsva, 'rgb', true)).toBe('rgb(34 184 167 / 0.8)');
    expect(formatAs(hsva, 'hsl', false)).toBe('hsl(173 69% 43%)');
  });

  it('paints the hue thumb fully saturated', () => {
    expect(hueHex(120)).toBe('#00ff00');
  });
});
