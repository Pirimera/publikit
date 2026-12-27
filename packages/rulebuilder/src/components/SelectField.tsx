import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { RuleBuilderClassNames, RuleBuilderSlots } from '../types';
import { useRuleBuilderDisabled } from '../lib/disabled-context';

export interface SelectFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
  triggerClassName?: string;
  contentClassName?: string;
  itemClassName?: string;
  invalid?: boolean;
}

export function SelectField({
  value,
  onValueChange,
  placeholder,
  options,
  classNames,
  triggerClassName,
  contentClassName,
  itemClassName,
  invalid = false,
}: SelectFieldProps) {
  const disabled = useRuleBuilderDisabled();
  return (
    <Select
      items={options}
      value={value || null}
      onValueChange={(nextValue) => {
        if (nextValue != null) {
          onValueChange(nextValue);
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(classNames?.selectTrigger, triggerClassName)}
        aria-label={placeholder}
        aria-invalid={invalid || undefined}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        className={cn(classNames?.selectContent, contentClassName)}
      >
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className={cn(classNames?.selectItem, itemClassName)}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
