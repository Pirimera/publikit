import type { ComponentType } from 'react';

export interface Rule {
  id: string;
  field: string;
  condition: string;
  value: string | string[];
}

export type RuleGroupChildType = 'rule' | 'group';

export interface RuleGroupChildRef {
  type: RuleGroupChildType;
  id: string;
}

export interface RuleGroup {
  id: string;
  rules: Rule[];
  /**
   * Operators between ordered children: logic[i] sits between child i and
   * child i + 1, where children are rules and nested groups in `order`.
   */
  logic: LogicOperator[];
  groups?: RuleGroup[];
  /**
   * Child order as inserted. When omitted, rules render before nested groups.
   */
  order?: RuleGroupChildRef[];
}

export type LogicOperator = 'AND' | 'OR';

export type MultiSelectStyle = 'dropdown' | 'toggle';

export type RuleBuilderFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'multiSelect'
  | 'boolean'
  | 'tags';

export interface Field {
  id: string;
  name: string;
  type: RuleBuilderFieldType;
  options?: string[];
  /** Display text per option value; options without an entry show the value itself. */
  optionLabels?: Record<string, string>;
  multiSelectStyle?: MultiSelectStyle;
  staticCondition?: string;
}

export type ConditionsByFieldType = Record<string, string[]>;

export type RuleBuilderIcon = ComponentType<{ className?: string }>;

export interface RuleBuilderLabels {
  selectField?: string;
  condition?: string;
  selectValue?: string;
  value?: string;
  group?: string;
  conditions?: string;
  /**
   * Nested group header. Placeholders: `{group}`, `{count}`, `{conditions}`.
   * Default `{group} · {count} {conditions}`.
   */
  groupSummary?: string;
  /** Shown next to an incomplete (started but unfinished) rule. */
  incompleteRule?: string;
  logicAnd?: string;
  logicOr?: string;
  selectDate?: string;
  selectDateRange?: string;
  enterTag?: string;
  /** A tag's remove button. `{tag}` is replaced with the tag. */
  removeTag?: string;
  true?: string;
  false?: string;
  enterValue?: string;
  /** Lower bound of a `between` number range. */
  rangeFrom?: string;
  /** Upper bound of a `between` number range. */
  rangeTo?: string;
  /** Shown when `groups` is empty. */
  emptyMessage?: string;
  /** CTA that seeds the first top-level group (`onAddGroup`). */
  addGroup?: string;
  addRule?: string;
  addNestedGroup?: string;
  removeNestedGroup?: string;
  removeRule?: string;
  /** Delete control when the field name is known. `{name}` is replaced. */
  removeRuleNamed?: string;
  clearMultiSelect?: string;
  removeMultiSelectOption?: string;
  noMultiSelectMatches?: string;
  /**
   * Display text for a condition id from `conditionsByType` (e.g. `starts_with`).
   * Defaults to the id itself.
   */
  conditionLabel?: (condition: string) => string;
}

export interface RuleBuilderFeatures {
  nestedGroups?: boolean;
  /** Tint started-but-incomplete rules. Default true. */
  highlightIncomplete?: boolean;
}

export interface RuleBuilderClassNames {
  root?: string;
  /** Empty-state wrapper when there are no top-level groups. */
  empty?: string;
  group?: string;
  groupNested?: string;
  groupSummary?: string;
  /** The fixed AND between top-level groups. */
  groupOperator?: string;
  groupNestedHeader?: string;
  groupChild?: string;
  ruleList?: string;
  rule?: string;
  /** Applied with `rule` when the row is incomplete. */
  ruleIncomplete?: string;
  ruleNested?: string;
  ruleLogic?: string;
  ruleConnector?: string;
  ruleMarker?: string;
  ruleMarkerIcon?: string;
  selectTrigger?: string;
  selectTriggerSm?: string;
  selectTriggerXs?: string;
  selectTriggerBool?: string;
  conditionTrigger?: string;
  conditionContent?: string;
  conditionItem?: string;
  datePickerTrigger?: string;
  datePickerContent?: string;
  /** Wrapper around the two inputs for a number `between` range. */
  rangeInputs?: string;
  tagEditor?: string;
  tagEditorBadge?: string;
  tagEditorRemoveButton?: string;
  tagEditorRemoveIcon?: string;
  tagEditorInput?: string;
  selectContent?: string;
  selectContentXs?: string;
  selectItem?: string;
  selectItemXs?: string;
  input?: string;
  deleteRuleButton?: string;
  deleteRuleIcon?: string;
  groupActions?: string;
  addRuleButton?: string;
  addNestedGroupButton?: string;
  removeNestedGroupButton?: string;
  removeNestedGroupIcon?: string;
  addRuleIcon?: string;
  addNestedGroupIcon?: string;
  multiSelectTrigger?: string;
  multiSelectTriggerInner?: string;
  multiSelectPlaceholder?: string;
  multiSelectBadge?: string;
  multiSelectBadgeRemove?: string;
  multiSelectOverflowBadge?: string;
  multiSelectTriggerActions?: string;
  multiSelectClearButton?: string;
  multiSelectChevron?: string;
  multiSelectPopover?: string;
  multiSelectOptions?: string;
  multiSelectOption?: string;
  multiSelectOptionSelected?: string;
  multiSelectCheckbox?: string;
  multiSelectCheckboxIndicator?: string;
  multiSelectToggleList?: string;
  multiSelectToggleOption?: string;
  multiSelectToggleOptionSelected?: string;
}

export interface RuleBuilderSlots {
  ruleMarkerIcon?: RuleBuilderIcon;
  addRuleIcon?: RuleBuilderIcon;
  addNestedGroupIcon?: RuleBuilderIcon;
  removeNestedGroupIcon?: RuleBuilderIcon;
  deleteRuleIcon?: RuleBuilderIcon;
  multiSelectBadgeRemoveIcon?: RuleBuilderIcon;
  multiSelectClearIcon?: RuleBuilderIcon;
  multiSelectChevronIcon?: RuleBuilderIcon;
  tagRemoveIcon?: RuleBuilderIcon;
}

export const DEFAULT_RULE_BUILDER_LABELS: Required<RuleBuilderLabels> = {
  selectField: 'Select field',
  condition: 'Condition',
  selectValue: 'Select value',
  value: 'Value',
  group: 'Group',
  conditions: 'conditions',
  groupSummary: '{group} · {count} {conditions}',
  incompleteRule: 'Complete this rule or remove it',
  logicAnd: 'AND',
  logicOr: 'OR',
  selectDate: 'Select date',
  selectDateRange: 'Select date range',
  enterTag: 'Enter tag',
  removeTag: 'Remove {tag}',
  true: 'True',
  false: 'False',
  enterValue: 'Enter value',
  rangeFrom: 'From',
  rangeTo: 'To',
  emptyMessage: 'No rules yet',
  addGroup: 'Add group',
  addRule: 'Add Rule',
  addNestedGroup: 'Add Nested Group',
  removeNestedGroup: 'Remove Nested Group',
  removeRule: 'Remove rule',
  removeRuleNamed: 'Remove rule: {name}',
  clearMultiSelect: 'Clear all',
  removeMultiSelectOption: 'Remove',
  noMultiSelectMatches: 'No results',
  conditionLabel: (condition) => condition,
};
