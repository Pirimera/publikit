import { cn } from '@publikit/utils';
import type { DynamicBarTone } from './tones';
import { dynamicBarPanelHaloClassName } from './tones';

/** Absolute tone wash behind panel content (render as first child of the popup). */
export function DynamicBarPanelHalo({
  tone,
  className,
}: {
  tone: DynamicBarTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-x-0 -top-10 h-28 opacity-90',
        dynamicBarPanelHaloClassName[tone],
        className,
      )}
    />
  );
}
