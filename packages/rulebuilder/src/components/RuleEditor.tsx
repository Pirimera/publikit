import { memo, useId } from 'react';
import { Button, type DateLocale } from '@publikit/ui';
import { ListFilter, Trash2 } from 'lucide-react';
import { cn } from '@publikit/utils';
import type {
  ConditionsByFieldType,
  Field,
  Rule,
  RuleBuilderClassNames,
  RuleBuilderFeatures,
  RuleBuilderLabels,
  RuleBuilderSlots,
} from '../types';
import {
  isListCondition,
  normalizeRuleCondition,
  ruleValueShape,
  hasRuleValue,
  isRuleStarted,
  supportsCondition,
} from '../lib/evaluate';
import { formatLabel } from '../lib/format-label';
import { SelectField } from './SelectField';
import { useRuleBuilderDisabled } from '../lib/disabled-context';
import { ValueEditor } from './ValueEditor';

function allowedConditions(conditionsByType: ConditionsByFieldType, type: Field['type']) {
  return (conditionsByType[type] ?? []).filter((option) => {
    const canonical = normalizeRuleCondition(option);
    return !canonical || supportsCondition(type, canonical);
  });
}

function resolveConditionOption(condition: string, options: readonly string[]): string {
  const canonical = normalizeRuleCondition(condition);
  if (!canonical) return condition;
  return options.find((option) => normalizeRuleCondition(option) === canonical) ?? condition;
}

interface RuleEditorProps {
  groupId: string;
  rule: Rule;
  depth: number;
  fields: Field[];
  conditionsByType: ConditionsByFieldType;
  onUpdate: (groupId: string, ruleId: string, updates: Partial<Rule>) => void;
  onDelete: (groupId: string, ruleId: string) => void;
  locale?: DateLocale;
  labels: Required<RuleBuilderLabels>;
  features: Required<Pick<RuleBuilderFeatures, 'highlightIncomplete'>>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
}

export const RuleEditor = memo(function RuleEditor({
  groupId,
  rule: storedRule,
  depth,
  fields,
  conditionsByType,
  onUpdate,
  onDelete,
  locale,
  labels,
  features,
  classNames,
  slots,
}: RuleEditorProps) {
  const field = fields.find((f) => f.id === storedRule.field);
  const fieldType = field?.type ?? 'text';
  const conditions = allowedConditions(conditionsByType, fieldType);
  const rule = field?.staticCondition
    ? { ...storedRule, condition: field.staticCondition }
    : storedRule;
  const selected = resolveConditionOption(rule.condition, conditions);
  const canonical = normalizeRuleCondition(rule.condition);
  const validCondition = field?.staticCondition
    ? !canonical || supportsCondition(field.type, canonical)
    : Boolean(selected) && conditions.includes(selected);
  const needsValue = canonical !== 'is_empty' && canonical !== 'is_not_empty';
  const DeleteIcon = slots?.deleteRuleIcon ?? Trash2;
  const MarkerIcon = slots?.ruleMarkerIcon ?? ListFilter;
  const disabled = useRuleBuilderDisabled();
  const incompleteId = useId();
  const incomplete = features.highlightIncomplete && isRuleStarted(rule) &&
    (!field || !validCondition || !hasRuleValue(rule.value, canonical));
  const fieldMissing = incomplete && !field;
  const conditionMissing = incomplete && Boolean(field) && !validCondition;
  const valueMissing = incomplete && Boolean(field) && validCondition;
  const removeLabel = field
    ? formatLabel(labels.removeRuleNamed, { name: field.name })
    : labels.removeRule;

  return (
    <div
      className={cn(
        classNames?.rule,
        depth > 0 && classNames?.ruleNested,
        incomplete && classNames?.ruleIncomplete
      )}
      role="group"
      data-slot="rule"
      data-depth={depth}
      data-incomplete={incomplete || undefined}
      aria-invalid={incomplete || undefined}
      aria-describedby={incomplete ? incompleteId : undefined}
    >
      <span className={classNames?.ruleMarker} data-slot="rule-marker" aria-hidden>
        <MarkerIcon className={classNames?.ruleMarkerIcon} />
      </span>

      <SelectField
        value={field?.id ?? ''}
        onValueChange={(value) => {
          const selectedField = fields.find((f) => f.id === value);
          const nextType = selectedField?.type ?? 'text';
          const nextConditions = allowedConditions(conditionsByType, nextType);
          onUpdate(groupId, rule.id, {
            field: value,
            condition: selectedField?.staticCondition ?? nextConditions[0] ?? '',
            value: '',
          });
        }}
        placeholder={labels.selectField}
        options={fields.map((f) => ({ value: f.id, label: f.name }))}
        classNames={classNames}
        slots={slots}
        triggerClassName={classNames?.selectTriggerSm}
        invalid={fieldMissing}
      />

      {field && (
        <>
          {!field?.staticCondition && (
            <SelectField
              value={validCondition ? selected : ''}
              onValueChange={(value) => {
                const updates: Partial<Rule> = { condition: value };
                if (!validCondition || ruleValueShape(rule.condition) !== ruleValueShape(value)) {
                  updates.value = '';
                } else if (fieldType === 'select' && Array.isArray(rule.value) && !isListCondition(value)) {
                  updates.value = rule.value.length === 1 ? rule.value[0] : '';
                }
                onUpdate(groupId, rule.id, updates);
              }}
              placeholder={labels.condition}
              options={conditions.map((c) => ({ value: c, label: labels.conditionLabel(c) }))}
              classNames={classNames}
              slots={slots}
              triggerClassName={classNames?.conditionTrigger}
              contentClassName={classNames?.conditionContent}
              itemClassName={classNames?.conditionItem}
              invalid={conditionMissing}
            />
          )}

          {validCondition && needsValue && (
            <ValueEditor
              locale={locale}
              field={field}
              rule={rule}
              groupId={groupId}
              onUpdate={onUpdate}
              labels={labels}
              classNames={classNames}
              slots={slots}
              invalid={valueMissing}
            />
          )}
        </>
      )}

      {incomplete && (
        <span id={incompleteId} className="sr-only">
          {labels.incompleteRule}
        </span>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => onDelete(groupId, rule.id)}
        disabled={disabled}
        aria-label={removeLabel}
        className={classNames?.deleteRuleButton}
        data-rule-action="remove"
        data-slot="rule-delete"
      >
        <DeleteIcon className={classNames?.deleteRuleIcon} aria-hidden />
      </Button>
    </div>
  );
});
