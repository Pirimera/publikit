import type { ReactElement, Ref } from 'react';
import { PopoverTrigger } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useColorPickerContext } from '../lib/picker-context';
import { CURRENT_COLOR_SURFACE, HAIRLINE_SHADOW } from '../lib/styles';

export interface ColorPickerTriggerProps {
  /** `sm` is the 16px swatch for an input group or a toolbar. */
  size?: 'default' | 'sm';
  /** Replaces the swatch, like a toolbar button; it names itself. */
  render?: ReactElement;
  id?: string;
  /** Defaults to `labels.swatch` on the swatch, unless `id` or `aria-labelledby` names it. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Opens the `ColorPickerPopover` it sits in. By default a swatch of the current color. */
export function ColorPickerTrigger({
  size = 'default',
  render,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
  ref,
}: ColorPickerTriggerProps) {
  const { disabled, labels } = useColorPickerContext('ColorPickerTrigger');
  const swatch = (
    <button
      type="button"
      id={id}
      aria-label={ariaLabel ?? (id || ariaLabelledby ? undefined : labels.swatch)}
      aria-labelledby={ariaLabelledby}
      className={cn(
        'relative shrink-0 rounded-sm',
        size !== 'sm' && CURRENT_COLOR_SURFACE,
        size !== 'sm' && HAIRLINE_SHADOW,
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm'
          ? 'inline-grid size-6 place-items-center'
          : 'h-7 w-12 rounded-md transition-[box-shadow,transform] duration-150 ease-out motion-reduce:transition-none motion-safe:hover:scale-[1.04] hover:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.10),0_0_0_1.5px_var(--color-primary)] dark:hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_0_0_1.5px_var(--color-primary)]',
        className,
      )}
      data-slot="color-picker-trigger"
    >
      {size === 'sm' && (
        <span aria-hidden className={cn('size-4 rounded-sm', CURRENT_COLOR_SURFACE, HAIRLINE_SHADOW)} />
      )}
    </button>
  );
  return <PopoverTrigger ref={ref} disabled={disabled} render={render ?? swatch} />;
}
