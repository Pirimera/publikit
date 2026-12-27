import { memo, useCallback } from 'react';
import { Input } from '@publikit/ui';
import type { Rule, RuleBuilderClassNames, RuleBuilderLabels } from '../types';
import { useRuleBuilderDisabled } from '../lib/disabled-context';

interface NumberRangeEditorProps {
  rule: Rule;
  onValueChange: (value: Rule['value']) => void;
  labels: Required<RuleBuilderLabels>;
  classNames?: RuleBuilderClassNames;
  invalid?: boolean;
}

function getBounds(value: Rule['value']): [string, string] {
  if (!Array.isArray(value)) return ['', ''];
  return [value[0] ?? '', value[1] ?? ''];
}

export const NumberRangeEditor = memo(function NumberRangeEditor({
  rule,
  onValueChange,
  labels,
  classNames,
  invalid = false,
}: NumberRangeEditorProps) {
  const disabled = useRuleBuilderDisabled();
  const [from, to] = getBounds(rule.value);

  const commit = useCallback(
    (nextFrom: string, nextTo: string) => {
      onValueChange(nextFrom || nextTo ? [nextFrom, nextTo] : []);
    },
    [onValueChange]
  );

  return (
    <div className={classNames?.rangeInputs} data-slot="rule-value-range">
      <Input
        type="number"
        value={from}
        onChange={(event) => commit(event.target.value, to)}
        placeholder={labels.rangeFrom}
        aria-label={labels.rangeFrom}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        className={classNames?.input}
        data-slot="rule-value-range-from"
      />
      <Input
        type="number"
        value={to}
        onChange={(event) => commit(from, event.target.value)}
        placeholder={labels.rangeTo}
        aria-label={labels.rangeTo}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        className={classNames?.input}
        data-slot="rule-value-range-to"
      />
    </div>
  );
});
