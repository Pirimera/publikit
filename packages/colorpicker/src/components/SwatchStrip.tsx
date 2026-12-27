import { ColorPickerSwatchItem, ColorPickerSwatches } from '@publikit/ui';
import { colorKey } from '../lib/palette';
import { parseHsva } from '../lib/color-model';
import { NestedPickerRoot } from './NestedPickerRoot';

/**
 * One swatch per color: a list can repeat one (the shades of black are all black), and stored
 * lists (favorites, recents) can hold text that is no color.
 */
function uniqueColors(colors: string[]): string[] {
  const seen = new Set<string>();
  return colors.filter((color) => {
    const key = colorKey(color);
    if (seen.has(key) || !parseHsva(color)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Colors as one tab stop with arrow keys between them; picking one sets the picker's value,
 * and the swatch matching the current color shows as selected.
 */
export function SwatchStrip({
  colors,
  ariaLabel,
  className,
}: {
  colors: string[];
  ariaLabel: string;
  className?: string;
}) {
  const unique = uniqueColors(colors);
  if (unique.length === 0) return null;
  return (
    <NestedPickerRoot>
      <ColorPickerSwatches aria-label={ariaLabel} className={className}>
        {unique.map((color) => (
          // Hex reads the same in every language; the SDK's color names are English-only.
          <ColorPickerSwatchItem key={color} value={color} aria-label={color} title={color} />
        ))}
      </ColorPickerSwatches>
    </NestedPickerRoot>
  );
}
