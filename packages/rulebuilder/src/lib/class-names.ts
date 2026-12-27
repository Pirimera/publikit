import { cn } from '@publikit/utils';
import type { RuleBuilderClassNames } from '../types';

export const DEFAULT_RULE_BUILDER_CLASS_NAMES: RuleBuilderClassNames = {
  root:
    'flex flex-col gap-4 [--rb-branch-offset:-1.25rem] [--rb-branch-width:1.25rem] [--rb-child-gap:0.5rem] [--rb-connector-tail:-1.75rem] [--rb-gutter:4rem] [--rb-logic-offset:-3.75rem] [--rb-row-anchor:1.25rem]',
  empty: 'p-0',
  group: '@container/rb flex min-w-0 flex-col gap-3',
  groupNested:
    'relative flex flex-col gap-2.5 rounded-lg border border-border/50 bg-muted/20 p-2.5 @max-sm/rb:p-1',
  groupSummary: 'text-xs font-medium text-muted-foreground',
  groupOperator:
    'self-start rounded-full border border-border/60 bg-muted/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground',
  groupNestedHeader: 'flex min-h-6 items-center justify-between gap-2',
  groupChild:
    "relative after:absolute after:bottom-[var(--rb-connector-tail)] after:start-[var(--rb-branch-offset)] after:top-[var(--rb-row-anchor)] after:w-px after:bg-border after:content-[''] last:after:hidden @max-sm/rb:after:hidden",
  ruleList:
    'relative flex flex-col gap-[var(--rb-child-gap)] ps-[var(--rb-gutter)] @max-sm/rb:ps-0',
  rule:
    'relative flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-border/40 bg-transparent px-2 py-1 transition-colors motion-reduce:transition-none hover:bg-muted/30 focus-within:border-transparent focus-within:bg-ring/25',
  ruleIncomplete:
    'border-transparent bg-destructive/20 hover:bg-destructive/25 focus-within:border-transparent focus-within:bg-destructive/30',
  ruleNested: 'ms-0',
  ruleLogic:
    'absolute start-[var(--rb-logic-offset)] top-[var(--rb-row-anchor)] z-10 -translate-y-1/2 @max-sm/rb:static @max-sm/rb:mb-1 @max-sm/rb:translate-y-0',
  ruleConnector:
    'absolute start-[var(--rb-branch-offset)] top-[var(--rb-row-anchor)] h-px w-[var(--rb-branch-width)] bg-border @max-sm/rb:hidden',
  ruleMarker: 'flex shrink-0 items-center justify-center text-muted-foreground/70',
  ruleMarkerIcon: 'size-3',
  selectTrigger:
    'h-8 min-w-0 max-w-full rounded-md border-border/70 bg-background/70 px-2 text-sm shadow-none',
  selectTriggerSm: 'w-32',
  selectTriggerXs:
    'h-6 w-auto min-w-12 rounded-full bg-background px-2 text-[10px] font-medium uppercase tracking-wide',
  selectTriggerBool: 'w-24',
  conditionTrigger:
    'h-7 w-32 min-w-0 rounded-full border-border/60 bg-muted/60 px-2.5 text-xs font-medium text-muted-foreground shadow-none hover:bg-muted',
  conditionContent: 'w-max max-w-[var(--available-width)]',
  conditionItem:
    'whitespace-normal text-xs font-medium',
  datePickerTrigger:
    'h-8 min-w-[min(11rem,100%)] flex-1 justify-start border-border/70 bg-background/70 text-sm shadow-none',
  datePickerContent: 'p-0',
  rangeInputs: 'flex min-w-[min(14rem,100%)] flex-1 items-center gap-1.5 [&_input]:min-w-0',
  tagEditor:
    'flex min-h-8 min-w-[min(13rem,100%)] flex-1 flex-wrap items-center gap-1 rounded-md border border-border/70 bg-background/70 px-2 py-1 shadow-none focus-within:border-ring data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
  tagEditorBadge: 'max-w-36 gap-1 pe-1 text-xs font-normal',
  tagEditorRemoveButton: 'size-4 shrink-0 rounded-full p-0',
  tagEditorRemoveIcon: 'size-2.5',
  tagEditorInput:
    'h-6 min-w-20 flex-1 border-0 bg-transparent px-1 py-0 text-xs shadow-none focus-visible:ring-0 focus-visible:ring-offset-0',
  selectContent: 'z-50',
  selectContentXs: 'min-w-[var(--anchor-width)]',
  selectItem: 'text-sm',
  selectItemXs: 'text-xs font-medium uppercase',
  input: 'h-8 min-w-[min(9rem,100%)] flex-1 border-border/70 bg-background/70 text-sm shadow-none',
  deleteRuleButton: 'ms-auto size-7 shrink-0 text-muted-foreground hover:text-destructive',
  deleteRuleIcon: 'size-3.5',
  groupActions: 'flex flex-wrap items-center gap-2 ps-[var(--rb-gutter)] @max-sm/rb:ps-0 pt-1',
  addRuleButton: 'min-h-8 h-auto max-w-full gap-1.5 whitespace-normal px-2.5 text-xs shadow-none',
  addNestedGroupButton: 'min-h-8 h-auto max-w-full gap-1.5 whitespace-normal px-2.5 text-xs shadow-none',
  removeNestedGroupButton: 'ms-auto size-6 shrink-0 text-muted-foreground hover:text-destructive',
  removeNestedGroupIcon: 'size-3',
  addRuleIcon: 'size-3',
  addNestedGroupIcon: 'size-3',
  multiSelectTrigger: 'min-w-[min(11rem,100%)] flex-1 border-border/70 bg-background/70 shadow-none',
  multiSelectToggleList: 'flex flex-wrap items-center gap-1.5',
  multiSelectToggleOption: 'h-7 rounded-full px-2.5 text-xs font-medium',
  multiSelectToggleOptionSelected: '',
};

export function resolveRuleBuilderClassNames(classNames?: RuleBuilderClassNames): RuleBuilderClassNames {
  const merged: RuleBuilderClassNames = { ...classNames };

  for (const key of Object.keys(DEFAULT_RULE_BUILDER_CLASS_NAMES) as Array<keyof RuleBuilderClassNames>) {
    merged[key] = cn(DEFAULT_RULE_BUILDER_CLASS_NAMES[key], classNames?.[key]);
  }

  return merged;
}
