import { Fragment, useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react';
import { Button, EmptyState, type DateLocale } from '@publikit/ui';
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
import { resolveRuleBuilderClassNames } from '../lib/class-names';
import { resolveRuleBuilderLabels } from '../lib/labels';
import { RuleBuilderDisabledContext } from '../lib/disabled-context';
import { GroupEditor } from './GroupEditor';

export interface RuleBuilderProps {
  groups: RuleGroup[];
  fields: Field[];
  conditionsByType: ConditionsByFieldType;
  onAddRule: (groupId: string) => void;
  onDeleteRule: (groupId: string, ruleId: string) => void;
  onUpdateRule: (groupId: string, ruleId: string, updates: Partial<Rule>) => void;
  /** `childIndex` is the position of the child whose leading operator changed. */
  onLogicChange: (groupId: string, childIndex: number, logic: LogicOperator) => void;
  onAddNestedGroup: (parentGroupId: string) => void;
  onDeleteNestedGroup: (parentGroupId: string, groupId: string) => void;
  /** Seeds the first top-level group when the builder is empty. */
  onAddGroup?: () => void;
  /** Date locale for calendar controls, including nested rules. */
  locale?: DateLocale;
  labels?: RuleBuilderLabels;
  features?: RuleBuilderFeatures;
  classNames?: RuleBuilderClassNames;
  slots?: RuleBuilderSlots;
  /** Shows the rules without letting them change: every control is disabled. */
  disabled?: boolean;
}

/** Keep keyboard focus in the edited branch when its controls mount or disappear. */
function useRuleFocus(groups: RuleGroup[]) {
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<{ scope: Element | null; index: number; button: Element } | null>(null);

  function rememberAction(event: MouseEvent<HTMLDivElement>) {
    pending.current = null;
    if (event.detail !== 0 || !(event.target instanceof Element)) return;
    const button = event.target.closest('[data-rule-action]');
    if (!button) return;

    const action = button.getAttribute('data-rule-action');
    const row = button.closest('[data-slot="rule-group-child"]');
    const scope = action === 'remove'
      ? row?.parentElement?.closest('[data-slot="rule-group"]')
      : button.closest('[data-slot="rule-group"]');
    const index = action === 'remove' && row?.parentElement
      ? Array.from(row.parentElement.children).indexOf(row)
      : Infinity;
    pending.current = { scope: scope ?? null, index, button };
  }

  useLayoutEffect(() => {
    const intent = pending.current;
    pending.current = null;
    if (!intent) return;
    const { scope, index, button } = intent;
    const { activeElement, body } = button.ownerDocument;
    if (activeElement !== button && activeElement !== body) return;
    if (index !== Infinity && button.isConnected) return;

    const group = scope ?? root.current?.querySelector('[data-slot="rule-group"]');
    const rows = group?.querySelector(':scope > [data-slot="rule-list"]')?.children;
    const row = rows?.[Math.min(index, rows.length - 1)];
    const target = row?.querySelector<HTMLElement>('[data-slot="rule"] [role="combobox"]')
      ?? group?.querySelector<HTMLElement>(':scope > [data-slot="rule-group-actions"] button');
    target?.focus();
  }, [groups]);

  return { ref: root, onClickCapture: rememberAction };
}

/**
 * RuleBuilder
 *
 * Build groups of rules with AND/OR logic, nested groups, and configurable fields.
 * Ships with token-driven styled defaults; provide `classNames` for slot-level
 * overrides when a consuming app needs a custom surface.
 */
export function RuleBuilder({
  groups,
  fields,
  conditionsByType,
  onAddRule,
  onDeleteRule,
  onUpdateRule,
  onLogicChange,
  onAddNestedGroup,
  onDeleteNestedGroup,
  onAddGroup,
  locale,
  labels: labelsProp,
  features,
  classNames,
  slots,
  disabled = false,
}: RuleBuilderProps) {
  const focus = useRuleFocus(groups);
  const labels = useMemo(() => resolveRuleBuilderLabels(labelsProp), [labelsProp]);
  const resolvedClassNames = useMemo(() => resolveRuleBuilderClassNames(classNames), [classNames]);
  const resolvedFeatures = useMemo(
    () => ({
      nestedGroups: features?.nestedGroups !== false,
      highlightIncomplete: features?.highlightIncomplete !== false,
    }),
    [features?.nestedGroups, features?.highlightIncomplete]
  );

  if (groups.length === 0) {
    return (
      <RuleBuilderDisabledContext.Provider value={disabled}>
        <div
          {...focus}
          className={resolvedClassNames.root}
          data-slot="rule-builder"
          data-empty=""
          data-disabled={disabled || undefined}
        >
          <EmptyState
            message={labels.emptyMessage}
            height="h-28"
            className={resolvedClassNames.empty}
            action={
              onAddGroup ? (
                <Button type="button" variant="outline" size="sm" data-rule-action="add" onClick={onAddGroup} disabled={disabled}>
                  {labels.addGroup}
                </Button>
              ) : undefined
            }
          />
        </div>
      </RuleBuilderDisabledContext.Provider>
    );
  }

  return (
    <RuleBuilderDisabledContext.Provider value={disabled}>
      <div {...focus} className={resolvedClassNames.root} data-slot="rule-builder" data-disabled={disabled || undefined}>
        {groups.map((group, index) => (
          <Fragment key={group.id}>
            {/* Top-level groups must all match (see `evaluateRuleGroups`): the operator between them is a fixed AND. */}
            {index > 0 && (
              <span className={resolvedClassNames.groupOperator} data-slot="rule-group-operator">
                {labels.logicAnd}
              </span>
            )}
            <GroupEditor
              group={group}
              depth={0}
              fields={fields}
              conditionsByType={conditionsByType}
              onAddRule={onAddRule}
              onDeleteRule={onDeleteRule}
              onUpdateRule={onUpdateRule}
              onLogicChange={onLogicChange}
              onAddNestedGroup={onAddNestedGroup}
              onDeleteNestedGroup={onDeleteNestedGroup}
              locale={locale}
              labels={labels}
              features={resolvedFeatures}
              classNames={resolvedClassNames}
              slots={slots}
            />
          </Fragment>
        ))}
      </div>
    </RuleBuilderDisabledContext.Provider>
  );
}
