import type { ReactNode } from 'react';
import { ColorPickerInput } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useColorPickerContext } from '../lib/picker-context';
import { SOFT_FIELD_CLASS } from '../lib/styles';

export interface ColorPickerFieldProps {
  /** `bare` drops the field chrome, for a `ColorPickerInputGroup`. */
  appearance?: 'soft' | 'bare';
  id?: string;
  /** Defaults to `labels.hex`, unless `id` or `aria-labelledby` names the field. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

/**
 * The color as text. Takes hex, rgb() or hsl() and commits on Enter or blur; Escape or text
 * that is no color puts the value back.
 */
export function ColorPickerField({
  appearance = 'soft',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
}: ColorPickerFieldProps) {
  const { labels } = useColorPickerContext('ColorPickerField');
  return (
    <ColorPickerInput
      id={id}
      aria-label={ariaLabel ?? (id || ariaLabelledby ? undefined : labels.hex)}
      aria-labelledby={ariaLabelledby}
      className={cn(
        'min-w-0 flex-1 uppercase',
        appearance === 'bare'
          ? 'h-6 border-0 bg-transparent px-0.5 text-[11px] shadow-none ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0'
          : SOFT_FIELD_CLASS,
        className,
      )}
    />
  );
}

/** One field-like row: a small trigger and a bare field inside, ringed while either has focus. */
export function ColorPickerInputGroup({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-1 items-center gap-1 rounded-md border border-transparent bg-muted/40 px-1.5 transition-all hover:bg-muted/60 focus-within:border-primary/50 focus-within:bg-background focus-within:ring-1 focus-within:ring-primary/20',
        className,
      )}
      data-slot="color-picker-input-group"
    >
      {children}
    </div>
  );
}
