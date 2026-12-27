import type { ComponentProps } from 'react';
import { ColorPicker as ColorPickerRoot } from '@publikit/ui';
import { useColorPickerContext } from '../lib/picker-context';

type NestedPickerRootProps = Omit<
  ComponentProps<typeof ColorPickerRoot>,
  'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'format'
>;

/**
 * A second root over the picker's value, for parts the outer root can't hold: channels of
 * another space (RGB, HSL), and a swatch list, since swatches under one root are keyed by
 * color and two lists can share one. Changes go to the outer picker.
 */
export function NestedPickerRoot(props: NestedPickerRootProps) {
  const root = useColorPickerContext('NestedPickerRoot');
  return (
    <ColorPickerRoot
      format="hex"
      value={root.value}
      onValueChange={root.onValueChange}
      disabled={root.disabled}
      {...props}
    />
  );
}
