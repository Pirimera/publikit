import { ColorPickerArea, ColorPickerAreaThumb } from '@publikit/ui';
import { hsvaToHex, type HsvaColor } from '../lib/color-model';
import type { AaCurve } from '../lib/contrast';
import type { ColorPickerLabels } from '../types';
import { ContrastCurveOverlay } from './ContrastCurveOverlay';

/** Saturation across, brightness up; the thumb is one slider that arrow keys move on both axes. Renders inside the picker root. */
export function ColorArea({
  hsva,
  className,
  labels,
  contrastCurve,
  contrastClassName,
}: {
  hsva: HsvaColor;
  className?: string;
  labels: ColorPickerLabels;
  contrastCurve?: AaCurve | null;
  contrastClassName?: string;
}) {
  return (
    <ColorPickerArea x="saturation" y="brightness" className={className}>
      {contrastCurve && (
        // Clipped in its own layer: the area itself stays unclipped so the thumb is never cut.
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
          <ContrastCurveOverlay curve={contrastCurve} className={contrastClassName} />
        </div>
      )}
      <ColorPickerAreaThumb className="motion-reduce:transition-none" aria-label={labels.area} style={{ backgroundColor: hsvaToHex(hsva, false) }} />
    </ColorPickerArea>
  );
}
