import type { RuleBuilderLabels } from '../types';
import { DEFAULT_RULE_BUILDER_LABELS } from '../types';

export function resolveRuleBuilderLabels(
  labels: RuleBuilderLabels = {}
): Required<RuleBuilderLabels> {
  return {
    selectField: labels.selectField ?? DEFAULT_RULE_BUILDER_LABELS.selectField,
    condition: labels.condition ?? DEFAULT_RULE_BUILDER_LABELS.condition,
    selectValue: labels.selectValue ?? DEFAULT_RULE_BUILDER_LABELS.selectValue,
    value: labels.value ?? DEFAULT_RULE_BUILDER_LABELS.value,
    group: labels.group ?? DEFAULT_RULE_BUILDER_LABELS.group,
    conditions: labels.conditions ?? DEFAULT_RULE_BUILDER_LABELS.conditions,
    groupSummary: labels.groupSummary ?? DEFAULT_RULE_BUILDER_LABELS.groupSummary,
    incompleteRule: labels.incompleteRule ?? DEFAULT_RULE_BUILDER_LABELS.incompleteRule,
    logicAnd: labels.logicAnd ?? DEFAULT_RULE_BUILDER_LABELS.logicAnd,
    logicOr: labels.logicOr ?? DEFAULT_RULE_BUILDER_LABELS.logicOr,
    selectDate: labels.selectDate ?? DEFAULT_RULE_BUILDER_LABELS.selectDate,
    selectDateRange: labels.selectDateRange ?? DEFAULT_RULE_BUILDER_LABELS.selectDateRange,
    enterTag: labels.enterTag ?? DEFAULT_RULE_BUILDER_LABELS.enterTag,
    removeTag: labels.removeTag ?? DEFAULT_RULE_BUILDER_LABELS.removeTag,
    true: labels.true ?? DEFAULT_RULE_BUILDER_LABELS.true,
    false: labels.false ?? DEFAULT_RULE_BUILDER_LABELS.false,
    enterValue: labels.enterValue ?? DEFAULT_RULE_BUILDER_LABELS.enterValue,
    rangeFrom: labels.rangeFrom ?? DEFAULT_RULE_BUILDER_LABELS.rangeFrom,
    rangeTo: labels.rangeTo ?? DEFAULT_RULE_BUILDER_LABELS.rangeTo,
    emptyMessage: labels.emptyMessage ?? DEFAULT_RULE_BUILDER_LABELS.emptyMessage,
    addGroup: labels.addGroup ?? DEFAULT_RULE_BUILDER_LABELS.addGroup,
    addRule: labels.addRule ?? DEFAULT_RULE_BUILDER_LABELS.addRule,
    addNestedGroup: labels.addNestedGroup ?? DEFAULT_RULE_BUILDER_LABELS.addNestedGroup,
    removeNestedGroup: labels.removeNestedGroup ?? DEFAULT_RULE_BUILDER_LABELS.removeNestedGroup,
    removeRule: labels.removeRule ?? DEFAULT_RULE_BUILDER_LABELS.removeRule,
    removeRuleNamed: labels.removeRuleNamed ?? DEFAULT_RULE_BUILDER_LABELS.removeRuleNamed,
    clearMultiSelect: labels.clearMultiSelect ?? DEFAULT_RULE_BUILDER_LABELS.clearMultiSelect,
    removeMultiSelectOption:
      labels.removeMultiSelectOption ?? DEFAULT_RULE_BUILDER_LABELS.removeMultiSelectOption,
    noMultiSelectMatches:
      labels.noMultiSelectMatches ?? DEFAULT_RULE_BUILDER_LABELS.noMultiSelectMatches,
    conditionLabel: labels.conditionLabel ?? DEFAULT_RULE_BUILDER_LABELS.conditionLabel,
  };
}
