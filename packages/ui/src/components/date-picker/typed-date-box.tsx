import type { ReactNode, Ref } from 'react';
import { DatePickerInput } from '@ui-sdk/react/date-picker';
import { cn } from '@publikit/utils';
import { segmentedInputClassName } from '../../internal/segmented-input-class-names';
import type { DatePickerVariant } from './date-picker-types';

interface TypedDateBoxProps {
  ref: Ref<HTMLDivElement>;
  id?: string;
  /** Names the input, or for a range the group of both. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** The names of both inputs, for a range. */
  ends?: { start: string; end: string };
  placeholder?: string;
  required: boolean;
  disabled: boolean;
  variant: DatePickerVariant;
  className?: string;
  /** The button that opens the calendar. */
  children: ReactNode;
}

/** The box people type a date in, or both ends of a range. Inside a `Field` its input joins the field itself. */
export function TypedDateBox({
  ref,
  id,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ends,
  placeholder,
  required,
  disabled,
  variant,
  className,
  children,
}: TypedDateBoxProps) {
  const shared = {
    placeholder,
    'aria-describedby': describedBy,
    'aria-required': required || undefined,
    className:
      'w-[11.5ch] min-w-0 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
  };
  return (
    <div
      ref={ref}
      {...(ends ? { role: 'group', 'aria-label': label, 'aria-labelledby': labelledBy } : {})}
      className={cn(
        segmentedInputClassName,
        'w-fit gap-1 py-0 pe-1',
        variant === 'pill' && 'h-8 rounded-full text-sm',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
      data-slot="date-picker-input"
    >
      {ends ? (
        <>
          <DatePickerInput {...shared} id={id} aria-label={ends.start} />
          <span className="text-muted-foreground" aria-hidden="true">
            –
          </span>
          <DatePickerInput {...shared} end aria-label={ends.end} />
        </>
      ) : (
        <DatePickerInput {...shared} id={id} aria-label={label} aria-labelledby={labelledBy} />
      )}
      {children}
    </div>
  );
}
