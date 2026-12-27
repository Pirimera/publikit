import { memo } from 'react';
import { DatePicker, type DateRange, type DateLocale } from '@publikit/ui';
import type { Rule, RuleBuilderClassNames, RuleBuilderLabels } from '../types';
import { isRangeCondition } from '../lib/evaluate';
import { useRuleBuilderDisabled } from '../lib/disabled-context';

interface DateValueEditorProps {
  rule: Rule;
  onValueChange: (value: Rule['value']) => void;
  locale?: DateLocale;
  labels: Required<RuleBuilderLabels>;
  classNames?: RuleBuilderClassNames;
  invalid?: boolean;
}

const DATE_VALUE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateValue(value: string | undefined): Date | undefined {
  if (!value) return undefined;

  const match = DATE_VALUE_PATTERN.exec(value);
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
}

function formatDateValue(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRawValues(value: Rule['value']): string[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

export const DateValueEditor = memo(function DateValueEditor({
  rule,
  onValueChange,
  locale,
  labels,
  classNames,
  invalid = false,
}: DateValueEditorProps) {
  const disabled = useRuleBuilderDisabled();
  const rawValues = getRawValues(rule.value);
  const isRange = isRangeCondition(rule.condition);
  const datePickerClassNames = {
    trigger: classNames?.datePickerTrigger,
    content: classNames?.datePickerContent,
  };

  if (isRange) {
    const from = parseDateValue(rawValues[0]);
    const to = parseDateValue(rawValues[1]);
    const value: DateRange | undefined = from ? { from, to } : undefined;

    return (
      <div className="min-w-0 max-w-full" data-slot="rule-value-date" aria-invalid={invalid || undefined}>
        <DatePicker
          locale={locale}
          mode="range"
          numberOfMonths={1}
          value={value}
          onChange={(next) => {
            const nextValue = next?.from
              ? [formatDateValue(next.from), ...(next.to ? [formatDateValue(next.to)] : [])]
              : [];
            onValueChange(nextValue);
          }}
          labels={{ placeholder: labels.selectDateRange }}
          disabled={disabled}
          classNames={datePickerClassNames}
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full" data-slot="rule-value-date" aria-invalid={invalid || undefined}>
      <DatePicker
        locale={locale}
        mode="single"
        value={parseDateValue(rawValues[0])}
        onChange={(next) =>
          onValueChange(next ? formatDateValue(next) : '')
        }
        labels={{ placeholder: labels.selectDate }}
        disabled={disabled}
        classNames={datePickerClassNames}
      />
    </div>
  );
});
