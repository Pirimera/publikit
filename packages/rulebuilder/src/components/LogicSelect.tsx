import type {
  LogicOperator,
  RuleBuilderClassNames,
  RuleBuilderLabels,
  RuleBuilderSlots,
} from '../types';
import { SelectField } from './SelectField';

interface LogicSelectProps {
  value: LogicOperator;
  onValueChange: (value: LogicOperator) => void;
  labels: Pick<Required<RuleBuilderLabels>, 'logicAnd' | 'logicOr'>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
}

export function LogicSelect({
  value,
  onValueChange,
  labels,
  classNames,
  slots,
}: LogicSelectProps) {
  const selectedLabel = value === 'OR' ? labels.logicOr : labels.logicAnd;

  return (
    <div className={classNames?.ruleLogic} data-slot="rule-logic">
      <SelectField
        value={value}
        onValueChange={(next) => onValueChange(next as LogicOperator)}
        placeholder={selectedLabel}
        options={[
          { value: 'AND', label: labels.logicAnd },
          { value: 'OR', label: labels.logicOr },
        ]}
        classNames={classNames}
        slots={slots}
        triggerClassName={classNames?.selectTriggerXs}
        contentClassName={classNames?.selectContentXs}
        itemClassName={classNames?.selectItemXs}
      />
    </div>
  );
}
