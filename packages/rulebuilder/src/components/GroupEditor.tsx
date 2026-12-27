import { memo } from 'react';
import { Button, type DateLocale } from '@publikit/ui';
import { FolderPlus, GitBranchPlus, Trash2 } from 'lucide-react';
import { cn } from '@publikit/utils';
import type {
  ConditionsByFieldType,
  Field,
  LogicOperator,
  Rule,
  RuleBuilderClassNames,
  RuleBuilderFeatures,
  RuleBuilderLabels,
  RuleBuilderSlots,
  RuleGroup,
} from '../types';
import { formatLabel } from '../lib/format-label';
import { countGroupConditions, getGroupChildren } from '../lib/helpers';
import { useRuleBuilderDisabled } from '../lib/disabled-context';
import { LogicSelect } from './LogicSelect';
import { RuleEditor } from './RuleEditor';

interface GroupEditorProps {
  group: RuleGroup;
  depth: number;
  parentGroupId?: string;
  fields: Field[];
  conditionsByType: ConditionsByFieldType;
  onAddRule: (groupId: string) => void;
  onDeleteRule: (groupId: string, ruleId: string) => void;
  onUpdateRule: (groupId: string, ruleId: string, updates: Partial<Rule>) => void;
  onLogicChange: (groupId: string, childIndex: number, logic: LogicOperator) => void;
  onAddNestedGroup: (parentGroupId: string) => void;
  onDeleteNestedGroup: (parentGroupId: string, groupId: string) => void;
  locale?: DateLocale;
  labels: Required<RuleBuilderLabels>;
  features: Required<Pick<RuleBuilderFeatures, 'nestedGroups' | 'highlightIncomplete'>>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
}

export const GroupEditor = memo(function GroupEditor({
  group,
  depth,
  parentGroupId,
  fields,
  conditionsByType,
  onAddRule,
  onDeleteRule,
  onUpdateRule,
  onLogicChange,
  onAddNestedGroup,
  onDeleteNestedGroup,
  locale,
  labels,
  features,
  classNames,
  slots,
}: GroupEditorProps) {
  const AddRuleIcon = slots?.addRuleIcon ?? GitBranchPlus;
  const AddNestedIcon = slots?.addNestedGroupIcon ?? FolderPlus;
  const RemoveNestedIcon = slots?.removeNestedGroupIcon ?? Trash2;
  const children = getGroupChildren(group);
  const disabled = useRuleBuilderDisabled();
  const conditionCount = countGroupConditions(group);
  const summary = formatLabel(labels.groupSummary, {
    group: labels.group,
    count: conditionCount,
    conditions: labels.conditions,
  });

  return (
    <div
      className={cn(classNames?.group, depth > 0 && classNames?.groupNested)}
      data-slot="rule-group"
      data-depth={depth}
    >
      {depth > 0 && parentGroupId && (
        <div className={classNames?.groupNestedHeader} data-slot="rule-group-nested-header">
          <span className={classNames?.groupSummary} data-slot="rule-group-summary">
            {summary}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onDeleteNestedGroup(parentGroupId, group.id)}
            disabled={disabled}
            className={classNames?.removeNestedGroupButton}
            data-rule-action="remove"
            data-slot="rule-group-remove"
            aria-label={labels.removeNestedGroup}
          >
            <RemoveNestedIcon className={classNames?.removeNestedGroupIcon} aria-hidden />
          </Button>
        </div>
      )}

      <div className={classNames?.ruleList} data-slot="rule-list">
        {children.map((child, index) => (
          <div
            key={`${child.type}:${child.id}`}
            className={classNames?.groupChild}
            data-slot="rule-group-child"
            data-child-type={child.type}
          >
            <span className={classNames?.ruleConnector} data-slot="rule-connector" aria-hidden />
            {index > 0 && (
              <LogicSelect
                value={group.logic[index - 1] ?? 'AND'}
                onValueChange={(logic) => onLogicChange(group.id, index, logic)}
                labels={labels}
                classNames={classNames}
                slots={slots}
              />
            )}

            {child.type === 'rule' ? (
              <RuleEditor
                locale={locale}
                groupId={group.id}
                rule={child.rule}
                depth={depth}
                fields={fields}
                conditionsByType={conditionsByType}
                onUpdate={onUpdateRule}
                onDelete={onDeleteRule}
                labels={labels}
                features={features}
                classNames={classNames}
                slots={slots}
              />
            ) : (
              <GroupEditor
                locale={locale}
                group={child.group}
                depth={depth + 1}
                parentGroupId={group.id}
                fields={fields}
                conditionsByType={conditionsByType}
                onAddRule={onAddRule}
                onDeleteRule={onDeleteRule}
                onUpdateRule={onUpdateRule}
                onLogicChange={onLogicChange}
                onAddNestedGroup={onAddNestedGroup}
                onDeleteNestedGroup={onDeleteNestedGroup}
                labels={labels}
                features={features}
                classNames={classNames}
                slots={slots}
              />
            )}
          </div>
        ))}
      </div>

      <div className={classNames?.groupActions} data-slot="rule-group-actions">
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => onAddRule(group.id)}
          disabled={disabled}
          className={classNames?.addRuleButton}
          data-rule-action="add"
          data-slot="rule-add"
        >
          <AddRuleIcon className={classNames?.addRuleIcon} aria-hidden />
          {labels.addRule}
        </Button>
        {features.nestedGroups && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onAddNestedGroup(group.id)}
            disabled={disabled}
            className={classNames?.addNestedGroupButton}
            data-rule-action="add"
            data-slot="rule-group-add-nested"
          >
            <AddNestedIcon className={classNames?.addNestedGroupIcon} aria-hidden />
            {labels.addNestedGroup}
          </Button>
        )}
      </div>
    </div>
  );
});
