/**
 * @publikit/rulebuilder - Styled rule builder for filters and query UIs
 *
 * Ships with token-driven defaults built on Publikit UI components. Provide
 * `classNames` to override individual visual slots when needed.
 *
 * @packageDocumentation
 */

export { RuleBuilder } from './components';
export type { RuleBuilderProps } from './components';

export {
  createNewRule,
  createNewGroup,
  updateGroupById,
  toggleArrayValue,
  normalizeToArray,
  getGroupChildren,
  addRuleToGroup,
  addNestedGroupToGroup,
  removeRuleFromGroup,
  removeNestedGroupFromGroup,
  setChildLogic,
  updateRuleInGroup,
  countGroupConditions,
} from './lib/helpers';
export type { RuleGroupChild } from './lib/helpers';

export {
  evaluateRuleGroup,
  evaluateRuleGroups,
  getDefaultRuleFieldValue,
  isRangeCondition,
  isRuleComplete,
  isRuleStarted,
  isValuelessCondition,
  normalizeRuleCondition,
  ruleValueShape,
  shouldHighlightIncompleteRule,
} from './lib/evaluate';
export type {
  CanonicalRuleCondition,
  RuleEvaluationOptions,
  RuleFieldAccessor,
  RuleValueShape,
} from './lib/evaluate';

export { DEFAULT_CONDITIONS_BY_TYPE } from './lib/conditions';
export { formatLabel } from './lib/format-label';

export { bindRuleGroupHandlers, useRuleGroups } from './hooks/useRuleGroups';
export type { RuleBuilderControlledProps, RuleGroupHandlers } from './hooks/useRuleGroups';

export { resolveRuleBuilderLabels } from './lib/labels';
export { DEFAULT_RULE_BUILDER_CLASS_NAMES, resolveRuleBuilderClassNames } from './lib/class-names';

export type {
  Rule,
  RuleGroup,
  RuleGroupChildRef,
  RuleGroupChildType,
  LogicOperator,
  Field,
  RuleBuilderFieldType,
  MultiSelectStyle,
  ConditionsByFieldType,
  RuleBuilderLabels,
  RuleBuilderFeatures,
  RuleBuilderClassNames,
  RuleBuilderSlots,
  RuleBuilderIcon,
} from './types';

export { DEFAULT_RULE_BUILDER_LABELS } from './types';
