import { describe, expect, it } from 'bun:test';
import { IMAGE_PICKER_CONSTANTS, largestCenteredCrop, resolveImagePickerLabels } from '../src';

describe('largestCenteredCrop', () => {
  it('returns the whole image without an aspect ratio', () => {
    expect(largestCenteredCrop(200, 100)).toEqual({ x: 0, y: 0, width: 200, height: 100 });
  });

  it('uses both natural dimensions before rounding and never produces a zero-sized crop', () => {
    expect(largestCenteredCrop(100, 100, 1 / 8)).toEqual({ x: 43, y: 0, width: 13, height: 100 });
    expect(largestCenteredCrop(100, 100, 0.113)).toEqual({ x: 44, y: 0, width: 11, height: 100 });
    expect(largestCenteredCrop(1, 20, 20)).toEqual({ x: 0, y: 9, width: 1, height: 1 });
    expect(largestCenteredCrop(20, 1, 0.01)).toEqual({ x: 9, y: 0, width: 1, height: 1 });
  });

  it('falls back to the full image for invalid aspect ratios', () => {
    for (const aspect of [0, NaN, Infinity, -1]) {
      expect(largestCenteredCrop(160, 90, aspect)).toEqual({ x: 0, y: 0, width: 160, height: 90 });
    }
  });

  it('fits the largest centered rectangle for a taller image', () => {
    expect(largestCenteredCrop(100, 200, 1)).toEqual({ x: 0, y: 50, width: 100, height: 100 });
  });
});

describe('resolveImagePickerLabels', () => {
  it('fills gaps from the English defaults', () => {
    expect(resolveImagePickerLabels({ apply: 'Uygula' }).apply).toBe('Uygula');
    expect(resolveImagePickerLabels({ apply: 'Uygula' }).back).toBe('Back');
    expect(IMAGE_PICKER_CONSTANTS.MAX_FILE_SIZE_MB).toBe(5);
  });
});
