import { memo, useCallback } from 'react';
import { Input, MultiSelect, MultiToggle, type DateLocale } from '@publikit/ui';
import type { Field, Rule, RuleBuilderClassNames, RuleBuilderLabels, RuleBuilderSlots } from '../types';
import { isListCondition, isRangeCondition } from '../lib/evaluate';
import { normalizeToArray } from '../lib/helpers';
import { useRuleBuilderDisabled } from '../lib/disabled-context';
import { DateValueEditor } from './DateValueEditor';
import { NumberRangeEditor } from './NumberRangeEditor';
import { SelectField } from './SelectField';
import { TagsValueEditor } from './TagsValueEditor';

interface ValueEditorProps {
  field: Field;
  rule: Rule;
  groupId: string;
  onUpdate: (groupId: string, ruleId: string, updates: Partial<Rule>) => void;
  locale?: DateLocale;
  labels: Required<RuleBuilderLabels>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
  invalid?: boolean;
}

function getMultiSelectClassNames(classNames?: RuleBuilderClassNames) {
  return {
    trigger: classNames?.multiSelectTrigger,
    triggerInner: classNames?.multiSelectTriggerInner,
    placeholder: classNames?.multiSelectPlaceholder,
    badge: classNames?.multiSelectBadge,
    badgeRemoveButton: classNames?.multiSelectBadgeRemove,
    overflowBadge: classNames?.multiSelectOverflowBadge,
    triggerActions: classNames?.multiSelectTriggerActions,
    clearButton: classNames?.multiSelectClearButton,
    chevron: classNames?.multiSelectChevron,
    popover: classNames?.multiSelectPopover,
    options: classNames?.multiSelectOptions,
    option: classNames?.multiSelectOption,
    optionSelected: classNames?.multiSelectOptionSelected,
    checkbox: classNames?.multiSelectCheckbox,
    checkboxIndicator: classNames?.multiSelectCheckboxIndicator,
  };
}

function getMultiToggleClassNames(classNames?: RuleBuilderClassNames) {
  return {
    root: classNames?.multiSelectToggleList,
    item: classNames?.multiSelectToggleOption,
    itemActive: classNames?.multiSelectToggleOptionSelected,
  };
}

function getMultiSelectSlots(slots?: RuleBuilderSlots) {
  return {
    badgeRemoveIcon: slots?.multiSelectBadgeRemoveIcon,
    clearIcon: slots?.multiSelectClearIcon,
    chevronIcon: slots?.multiSelectChevronIcon,
  };
}

export const ValueEditor = memo(function ValueEditor({
  field,
  rule,
  groupId,
  onUpdate,
  locale,
  labels,
  classNames,
  slots,
  invalid = false,
}: ValueEditorProps) {
  const disabled = useRuleBuilderDisabled();
  const fieldType = field.type;
  const optionLabel = (option: string) =>
    field.optionLabels && Object.prototype.hasOwnProperty.call(field.optionLabels, option) ? field.optionLabels[option] : option;
  const multiple = fieldType === 'multiSelect' || fieldType === 'tags' ||
    (fieldType === 'select' && isListCondition(rule.condition));
  const handleChange = useCallback(
    (value: string | string[]) => onUpdate(groupId, rule.id, {
      value,
      ...(field.staticCondition ? { condition: field.staticCondition } : {}),
    }),
    [field.staticCondition, groupId, onUpdate, rule.id]
  );

  if (fieldType === 'select' && !multiple && field.options?.length) {
    return (
      <SelectField
        value={Array.isArray(rule.value) ? rule.value[0] ?? '' : rule.value}
        onValueChange={handleChange}
        placeholder={labels.selectValue}
        options={field.options.map((opt) => ({ value: opt, label: optionLabel(opt) }))}
        classNames={classNames}
        slots={slots}
        triggerClassName={classNames?.selectTriggerSm}
        invalid={invalid}
      />
    );
  }

  if (multiple && field.options?.length) {
    const arrayValue = normalizeToArray(rule.value);
    if (field.multiSelectStyle === 'toggle') {
      return (
        <MultiToggle
          aria-label={field.name}
          options={field.options.map((option) => ({ value: option, label: optionLabel(option), disabled }))}
          value={arrayValue}
          onValueChange={handleChange}
          variant="plain"
          selectionMode="multiple"
          classNames={getMultiToggleClassNames(classNames)}
        />
      );
    }

    return (
      <MultiSelect
        aria-label={field.name}
        options={field.options.map((option) => ({ value: option, label: optionLabel(option) }))}
        value={arrayValue}
        onValueChange={handleChange}
        disabled={disabled}
        labels={{
          placeholder: labels.selectValue,
          clear: labels.clearMultiSelect,
          removeOption: labels.removeMultiSelectOption,
          empty: labels.noMultiSelectMatches,
        }}
        classNames={getMultiSelectClassNames(classNames)}
        slots={getMultiSelectSlots(slots)}
      />
    );
  }

  if (fieldType === 'boolean') {
    return (
      <SelectField
        value={rule.value as string}
        onValueChange={handleChange}
        placeholder={labels.value}
        options={[
          { value: 'true', label: labels.true },
          { value: 'false', label: labels.false },
        ]}
        classNames={classNames}
        slots={slots}
        triggerClassName={classNames?.selectTriggerBool}
        invalid={invalid}
      />
    );
  }

  if (fieldType === 'date') {
    return (
      <DateValueEditor
        locale={locale}
        rule={rule}
        onValueChange={handleChange}
        labels={labels}
        classNames={classNames}
        invalid={invalid}
      />
    );
  }

  if (fieldType === 'number' && isRangeCondition(rule.condition)) {
    return (
      <NumberRangeEditor
        rule={rule}
        onValueChange={handleChange}
        labels={labels}
        classNames={classNames}
        invalid={invalid}
      />
    );
  }

  if (multiple) {
    return (
      <TagsValueEditor
        rule={rule}
        onValueChange={handleChange}
        labels={labels}
        classNames={classNames}
        slots={slots}
      />
    );
  }

  return (
    <Input
      type={fieldType === 'number' ? 'number' : 'text'}
      value={Array.isArray(rule.value) ? rule.value.join(', ') : (rule.value as string) ?? ''}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={labels.enterValue}
      aria-label={labels.value}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      className={classNames?.input}
      data-slot="rule-value-input"
    />
  );
});
