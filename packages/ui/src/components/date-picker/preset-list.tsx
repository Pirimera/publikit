import { DatePickerPreset, type DatePickerValue } from '@ui-sdk/react/date-picker';
import { cn } from '@publikit/utils';
import { Button } from '../../parts/button';

interface PresetListProps {
  label: string;
  /** Read when the popup shows, so relative dates are right each time. */
  read: () => { label: string; value: DatePickerValue }[];
  className?: string;
}

export function PresetList({ label, read, className }: PresetListProps) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="date-picker-presets"
      // Wraps to the width of the calendar on a phone instead of widening the popup.
      className="flex w-0 min-w-full flex-wrap gap-1 border-b p-2 sm:w-auto sm:min-w-0 sm:flex-col sm:flex-nowrap sm:border-b-0 sm:border-e"
    >
      {read().map((preset) => (
        <DatePickerPreset
          key={preset.label}
          value={preset.value}
          render={<Button type="button" variant="ghost" size="sm" />}
          className={cn('justify-start font-normal data-[selected]:bg-accent data-[selected]:text-accent-foreground', className)}
        >
          {preset.label}
        </DatePickerPreset>
      ))}
    </div>
  );
}
