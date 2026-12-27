import { Hexagon, Type } from 'lucide-react';
import { cn } from '@publikit/utils';
import { colorSurfaceStyle, HAIRLINE_SHADOW } from '../lib/styles';
import type { ColorPickerLabels } from '../types';

/**
 * Text and icon samples in the picker's current color (inherited from its root), on the
 * contrast surface when there is one. Renders inside the picker root.
 */
export function DualPreview({
  surface,
  labels,
  className,
}: {
  /** The contrast background as CSS; without one, the theme's muted surface. */
  surface?: string;
  labels: ColorPickerLabels;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={labels.dualPreview}
      className={cn(
        'grid shrink-0 grid-cols-2 overflow-hidden rounded-md text-[color:var(--color-picker-color)]',
        HAIRLINE_SHADOW,
        !surface && 'bg-muted',
        className,
      )}
      style={surface ? colorSurfaceStyle(surface) : undefined}
      data-slot="color-picker-dual-preview"
    >
      <div
        className="flex h-9 items-center justify-center gap-1.5 border-e border-black/10 dark:border-white/10"
        role="img"
        aria-label={labels.previewText}
      >
        <Type className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
        <span className="text-[13px] font-semibold leading-none tracking-tight" aria-hidden>
          Aa
        </span>
      </div>
      <div className="flex h-9 items-center justify-center gap-2" role="img" aria-label={labels.previewIcon}>
        <Hexagon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
        <Hexagon className="h-4 w-4 shrink-0 fill-current" strokeWidth={2} aria-hidden />
      </div>
    </div>
  );
}
