import { useMemo } from 'react';
import { cn } from '@publikit/utils';
import type { HsvaColor } from '../lib/color-model';
import { tintShadeColors } from '../lib/palette';
import { SECTION_LABEL_CLASS } from '../lib/styles';
import type { ColorPickerLabels } from '../types';
import { SwatchStrip } from './SwatchStrip';

export function TintShadeStrip({
  hsva,
  labels,
  className,
}: {
  hsva: HsvaColor;
  labels: ColorPickerLabels;
  className?: string;
}) {
  const colors = useMemo(() => tintShadeColors(hsva), [hsva]);
  return (
    <div className={cn('flex flex-col gap-1.5', className)} data-slot="color-picker-tints">
      <span className={SECTION_LABEL_CLASS}>{labels.tintsShades}</span>
      <SwatchStrip colors={colors} ariaLabel={labels.tintsShades} />
    </div>
  );
}
