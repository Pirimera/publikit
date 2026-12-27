import { memo } from 'react';
import { TagInput } from '@publikit/ui';
import type { Rule, RuleBuilderClassNames, RuleBuilderLabels, RuleBuilderSlots } from '../types';
import { normalizeToArray } from '../lib/helpers';
import { useRuleBuilderDisabled } from '../lib/disabled-context';

interface TagsValueEditorProps {
  rule: Rule;
  onValueChange: (value: Rule['value']) => void;
  labels: Required<RuleBuilderLabels>;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
}

/** Free-text tags for a `tags` field: the base `TagInput`, storing a string array in the rule. */
export const TagsValueEditor = memo(function TagsValueEditor({
  rule,
  onValueChange,
  labels,
  classNames,
  slots,
}: TagsValueEditorProps) {
  const disabled = useRuleBuilderDisabled();
  return (
    <TagInput
      value={normalizeToArray(rule.value)}
      onValueChange={onValueChange}
      disabled={disabled}
      removeIcon={slots?.tagRemoveIcon}
      aria-label={labels.enterTag}
      labels={{ placeholder: labels.enterTag, removeTag: labels.removeTag }}
      classNames={{
        root: classNames?.tagEditor,
        tag: classNames?.tagEditorBadge,
        removeButton: classNames?.tagEditorRemoveButton,
        removeIcon: classNames?.tagEditorRemoveIcon,
        input: classNames?.tagEditorInput,
      }}
    />
  );
});
