import { describe, expect, it } from 'bun:test';
import { gridColumnCount } from './grid-columns';

describe('gridColumnCount', () => {
  it('matches the responsive grid at each breakpoint', () => {
    const narrow = { sm: false, lg: false, xl: false };
    const sm = { sm: true, lg: false, xl: false };
    const lg = { sm: true, lg: true, xl: false };
    const xl = { sm: true, lg: true, xl: true };
    expect(gridColumnCount(4, narrow)).toBe(1);
    expect(gridColumnCount(4, sm)).toBe(2);
    expect(gridColumnCount(4, lg)).toBe(3);
    expect(gridColumnCount(4, xl)).toBe(4);
    expect(gridColumnCount(3, xl)).toBe(3);
    expect(gridColumnCount(6, xl)).toBe(6);
    expect(gridColumnCount(1, xl)).toBe(1);
  });
});
