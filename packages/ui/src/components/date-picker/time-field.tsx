import { format, set, type Locale } from 'date-fns';
import { TimeInput } from '../../parts/time-input';

interface TimeFieldProps {
  label: string;
  /** The chosen day and its time. A time alone is not a value, so the field waits for one. */
  value: Date | undefined;
  onChange: (value: Date) => void;
  onEnter: () => void;
  readOnly: boolean;
  locale?: Locale;
}

/** The time below the calendar. */
export function TimeField({ label, value, onChange, onEnter, readOnly, locale }: TimeFieldProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t p-3" data-slot="date-picker-time">
      <span className="text-sm" aria-hidden="true">
        {label}
      </span>
      <TimeInput
        aria-label={label}
        className="h-9 w-auto"
        locale={locale?.code}
        value={value ? format(value, 'HH:mm') : null}
        onValueChange={(time) => {
          const [hours, minutes] = (time ?? '').split(':').map(Number);
          if (value && hours !== undefined && minutes !== undefined) {
            onChange(set(value, { hours, minutes, seconds: 0, milliseconds: 0 }));
          }
        }}
        disabled={!value}
        readOnly={readOnly}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          // The popup sits inside the form, which Enter would submit.
          event.preventDefault();
          onEnter();
        }}
      />
    </div>
  );
}
