import { describe, it, expect, vi } from 'bun:test';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RuleBuilder } from '../src/components/RuleBuilder';
import {
  addNestedGroupToGroup,
  addRuleToGroup,
  createNewGroup,
  createNewRule,
} from '../src/lib/helpers';
import type { Field } from '../src/types';

async function pickDay(day: number) {
  const cells = await screen.findAllByRole('gridcell');
  const cell = cells.find((node) => node.textContent === String(day) && !node.hasAttribute('data-outside'));
  if (!cell) throw new Error(`Missing day ${day}`);
  await userEvent.click(cell);
}

const fields: Field[] = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'status', name: 'Status', type: 'select', options: ['Open', 'Closed'] },
];

const noop = vi.fn();

const baseProps = {
  fields,
  conditionsByType: { text: ['contains'], select: ['is'] } as const,
  onAddRule: noop,
  onDeleteRule: noop,
  onUpdateRule: noop,
  onLogicChange: noop,
  onAddNestedGroup: noop,
  onDeleteNestedGroup: noop,
};

/** `data-slot` of each direct child of the outermost group, in render order. */
function getTopLevelChildTypes(): Array<string | undefined> {
  const ruleList = document.querySelector(
    '[data-slot="rule-builder"] > [data-slot="rule-group"] > [data-slot="rule-list"]'
  );

  return Array.from(ruleList?.querySelectorAll(':scope > [data-slot="rule-group-child"]') ?? []).map(
    (child) =>
      child
        .querySelector(':scope > [data-slot="rule"], :scope > [data-slot="rule-group"]')
        ?.getAttribute('data-slot') ?? undefined
  );
}

describe('RuleBuilder', () => {
  it('renders root and add rule action', () => {
    render(
      <RuleBuilder
        {...baseProps}
        groups={[createNewGroup()]}
        labels={{ addRule: 'Add rule' }}
        classNames={{ root: 'rule-builder-root', addRuleButton: 'add-rule-btn' }}
      />
    );

    const root = document.querySelector('[data-slot="rule-builder"]');
    expect(root).toHaveClass('rule-builder-root');
    expect(root?.classList.contains('[--rb-gutter:4rem]')).toBe(true);
    expect(screen.getByRole('button', { name: 'Add rule' })).toHaveClass('add-rule-btn');
  });

  it('calls onAddRule when add rule is clicked', () => {
    const onAddRule = vi.fn();
    const group = createNewGroup();

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        onAddRule={onAddRule}
        labels={{ addRule: 'Add rule' }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add rule' }));
    expect(onAddRule).toHaveBeenCalledWith(group.id);
  });

  it('renders multiple rules in a group', () => {
    const group = addRuleToGroup(createNewGroup());

    render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(document.querySelectorAll('[data-slot="rule"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="rule-marker"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="rule-connector"]')).toHaveLength(2);
    expect(document.querySelector('[data-slot="rule-logic"]')).toBeInTheDocument();
  });

  it('uses localized AND/OR labels', async () => {
    const group = addRuleToGroup(createNewGroup(), undefined, 'OR');

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        labels={{ logicAnd: 'VE', logicOr: 'VEYA' }}
      />
    );

    const logic = document.querySelector('[data-slot="rule-logic"]');
    expect(logic).toHaveTextContent('VEYA');
    await userEvent.click(screen.getByRole('combobox', { name: 'VEYA' }));
    expect(await screen.findByRole('option', { name: 'VE' })).toBeInTheDocument();
  });

  it('renders the condition as a distinct compact control', () => {
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'title',
      condition: 'contains',
      value: 'news',
    };

    render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(screen.getByRole('combobox', { name: 'Condition' })).toHaveClass(
      'rounded-full',
      'bg-muted/60',
      'text-xs'
    );
  });

  it('stores a single date as YYYY-MM-DD', async () => {
    const onUpdateRule = vi.fn();
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'publishedAt',
      condition: 'after',
      value: '2026-07-10',
    };

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        fields={[
          ...fields,
          {
            id: 'publishedAt',
            name: 'Published At',
            type: 'date',
          },
        ]}
        conditionsByType={{ ...baseProps.conditionsByType, date: ['after', 'between'] }}
        onUpdateRule={onUpdateRule}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /^Choose date,/ }));
    await pickDay(30);
    expect(onUpdateRule).toHaveBeenCalledWith(group.id, group.rules[0].id, {
      value: '2026-07-30',
    });
  });

  it('stores a date range as an ordered string tuple', async () => {
    const onUpdateRule = vi.fn();
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'publishedAt',
      condition: 'between',
      value: ['2026-07-10', '2026-07-15'],
    };

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        fields={[
          ...fields,
          {
            id: 'publishedAt',
            name: 'Published At',
            type: 'date',
          },
        ]}
        conditionsByType={{ ...baseProps.conditionsByType, date: ['after', 'between'] }}
        onUpdateRule={onUpdateRule}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /^Choose dates,/ }));
    await pickDay(1);
    await pickDay(30);
    expect(onUpdateRule).toHaveBeenCalledWith(group.id, group.rules[0].id, {
      value: ['2026-07-01', '2026-07-30'],
    });
  });

  it('adds and removes freeform tags as string arrays', () => {
    const onUpdateRule = vi.fn();
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'tags',
      condition: 'contains_any',
      value: ['Existing'],
    };

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        fields={[...fields, { id: 'tags', name: 'Tags', type: 'tags' }]}
        conditionsByType={{ ...baseProps.conditionsByType, tags: ['contains_any'] }}
        onUpdateRule={onUpdateRule}
      />
    );

    const input = screen.getByRole('textbox', { name: 'Enter tag' });
    fireEvent.change(input, { target: { value: 'Breaking' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onUpdateRule).toHaveBeenCalledWith(group.id, group.rules[0].id, {
      value: ['Existing', 'Breaking'],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove Existing' }));
    expect(onUpdateRule).toHaveBeenCalledWith(group.id, group.rules[0].id, {
      value: [],
    });
  });

  it('renders a compact summary and join operator for nested groups', () => {
    const deepestGroup = addRuleToGroup(createNewGroup());
    const nestedGroup = addNestedGroupToGroup(createNewGroup(), deepestGroup);
    const group = addNestedGroupToGroup(createNewGroup(), nestedGroup);

    render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(screen.getByText('Group · 3 conditions')).toBeInTheDocument();
    expect(screen.getByText('Group · 2 conditions')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Remove Nested Group' })).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="rule-logic"]')).toHaveLength(3);
  });

  it('renders children in insertion order', () => {
    const group = addRuleToGroup(addNestedGroupToGroup(createNewGroup()));

    render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(getTopLevelChildTypes()).toEqual(['rule', 'rule-group', 'rule']);
  });

  it('keeps rules before nested groups when order is missing', () => {
    const group = createNewGroup();
    group.rules = [...group.rules, createNewRule()];
    group.groups = [createNewGroup()];
    group.logic = ['AND', 'AND'];
    delete group.order;

    render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(getTopLevelChildTypes()).toEqual(['rule', 'rule', 'rule-group']);
  });

  it('names the free-text value input and shows condition labels', () => {
    const group = { ...createNewGroup(), rules: [{ ...createNewRule(), field: 'title', condition: 'contains' }] };
    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        labels={{ value: 'Değer', conditionLabel: (condition) => `label:${condition}` }}
      />
    );

    expect(screen.getByRole('textbox', { name: 'Değer' })).toBeInTheDocument();
    expect(screen.getByText('label:contains')).toBeInTheDocument();
  });

  it('shows option labels instead of option values', () => {
    const labelledFields: Field[] = [
      { id: 'status', name: 'Status', type: 'select', options: ['open'], optionLabels: { open: 'Açık' } },
    ];
    const group = {
      ...createNewGroup(),
      rules: [{ ...createNewRule(), field: 'status', condition: 'is', value: 'open' }],
    };
    render(<RuleBuilder {...baseProps} fields={labelledFields} groups={[group]} />);

    expect(screen.getByText('Açık')).toBeInTheDocument();
  });

  it('shows an empty state when there are no groups', () => {
    const onAddGroup = vi.fn();
    render(
      <RuleBuilder
        {...baseProps}
        groups={[]}
        onAddGroup={onAddGroup}
        labels={{ emptyMessage: 'No rules yet', addGroup: 'Add group' }}
      />
    );

    expect(screen.getByText('No rules yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add group' }));
    expect(onAddGroup).toHaveBeenCalledOnce();
  });

  it('joins top-level groups with a fixed AND', () => {
    render(<RuleBuilder {...baseProps} groups={[createNewGroup(), createNewGroup()]} labels={{ logicAnd: 'VE' }} />);
    const operators = document.querySelectorAll('[data-slot="rule-group-operator"]');
    expect(operators).toHaveLength(1);
    expect(operators[0]).toHaveTextContent('VE');
  });

  it('disables every control when disabled', () => {
    const group = {
      ...createNewGroup(),
      rules: [{ ...createNewRule(), field: 'title', condition: 'contains', value: 'x' }],
    };
    render(<RuleBuilder {...baseProps} groups={[group]} labels={{ value: 'Value' }} disabled />);

    expect(screen.getByRole('textbox', { name: 'Value' })).toBeDisabled();
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    for (const select of screen.getAllByRole('combobox')) expect(select).toBeDisabled();
  });

  it('highlights a started incomplete rule with aria-invalid', () => {
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'title',
      condition: 'contains',
      value: '',
    };

    render(<RuleBuilder {...baseProps} groups={[group]} labels={{ incompleteRule: 'Finish me' }} />);

    const rule = document.querySelector('[data-slot="rule"]');
    expect(rule).toHaveAttribute('data-incomplete');
    expect(rule).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Finish me')).toBeInTheDocument();
  });

  it('does not highlight a blank seed rule', () => {
    render(<RuleBuilder {...baseProps} groups={[createNewGroup()]} />);
    expect(document.querySelector('[data-slot="rule"]')).not.toHaveAttribute('data-incomplete');
  });

  it('names the delete control with the field when known', () => {
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'title',
      condition: 'contains',
      value: 'x',
    };

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        labels={{ removeRuleNamed: 'Remove rule: {name}' }}
      />
    );

    expect(screen.getByRole('button', { name: 'Remove rule: Title' })).toBeInTheDocument();
  });

  it('edits a number between range as a string tuple', () => {
    const onUpdateRule = vi.fn();
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'score',
      condition: 'between',
      value: ['1', ''],
    };

    render(
      <RuleBuilder
        {...baseProps}
        groups={[group]}
        fields={[...fields, { id: 'score', name: 'Score', type: 'number' }]}
        conditionsByType={{ ...baseProps.conditionsByType, number: ['equals', 'between'] }}
        onUpdateRule={onUpdateRule}
        labels={{ rangeFrom: 'From', rangeTo: 'To' }}
      />
    );

    fireEvent.change(screen.getByRole('spinbutton', { name: 'To' }), { target: { value: '9' } });
    expect(onUpdateRule).toHaveBeenCalledWith(group.id, group.rules[0].id, {
      value: ['1', '9'],
    });
  });
});
