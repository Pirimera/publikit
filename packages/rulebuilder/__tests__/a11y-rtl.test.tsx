import { describe, expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { RuleBuilder } from '../src/components/RuleBuilder';
import { addNestedGroupToGroup, addRuleToGroup, createNewGroup } from '../src/lib/helpers';
import type { Field } from '../src/types';

const fields: Field[] = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'status', name: 'Status', type: 'select', options: ['Open', 'Closed'] },
];

const noop = () => undefined;

const baseProps = {
  fields,
  conditionsByType: {
    text: ['contains', 'is_empty'],
    select: ['is', 'is_not'],
  },
  onAddRule: noop,
  onDeleteRule: noop,
  onUpdateRule: noop,
  onLogicChange: noop,
  onAddNestedGroup: noop,
  onDeleteNestedGroup: noop,
};

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom has no real layout/paint; contrast checks are not meaningful here.
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('RuleBuilder a11y and RTL', () => {
  it('has no serious axe violations for a filled group', async () => {
    const group = addRuleToGroup(createNewGroup());
    group.rules[0] = {
      ...group.rules[0],
      field: 'title',
      condition: 'contains',
      value: 'news',
    };
    group.rules[1] = {
      ...group.rules[1],
      field: 'status',
      condition: 'is',
      value: 'Open',
    };

    const { container } = render(
      <RuleBuilder {...baseProps} groups={[group]} labels={{ logicAnd: 'AND', addRule: 'Add rule' }} />
    );

    await expectNoA11yViolations(container);
  });

  it('has no serious axe violations for empty and incomplete states', async () => {
    const incomplete = createNewGroup();
    incomplete.rules[0] = {
      ...incomplete.rules[0],
      field: 'title',
      condition: 'contains',
      value: '',
    };

    const { container: emptyContainer } = render(
      <RuleBuilder
        {...baseProps}
        groups={[]}
        onAddGroup={noop}
        labels={{ emptyMessage: 'No rules yet', addGroup: 'Add group' }}
      />
    );
    await expectNoA11yViolations(emptyContainer);

    const { container: incompleteContainer } = render(
      <RuleBuilder
        {...baseProps}
        groups={[incomplete]}
        labels={{ incompleteRule: 'Complete this rule or remove it' }}
      />
    );
    await expectNoA11yViolations(incompleteContainer);
  });

  it('keeps logic controls and named delete labels under RTL', () => {
    const nestedChild = createNewGroup();
    nestedChild.rules[0] = {
      ...nestedChild.rules[0],
      field: 'status',
      condition: 'is',
      value: 'Open',
    };
    const root = addNestedGroupToGroup(addRuleToGroup(createNewGroup()), nestedChild);
    root.rules[0] = {
      ...root.rules[0],
      field: 'title',
      condition: 'contains',
      value: 'x',
    };

    render(
      <div dir="rtl">
        <RuleBuilder
          {...baseProps}
          groups={[root]}
          labels={{
            logicAnd: 'VE',
            logicOr: 'VEYA',
            group: 'Grup',
            conditions: 'koşul',
            groupSummary: '{group} · {count} {conditions}',
            removeRuleNamed: 'Kuralı kaldır: {name}',
            addRule: 'Kural ekle',
            addNestedGroup: 'İç grup ekle',
          }}
        />
      </div>
    );

    expect(document.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(document.querySelector('[data-slot="rule-logic"]')).toHaveTextContent('VE');
    expect(screen.getByRole('button', { name: 'Kuralı kaldır: Title' })).toBeInTheDocument();
    // Nested header only (depth > 0); count is the nested group's own rules.
    expect(screen.getByText('Grup · 1 koşul')).toBeInTheDocument();
  });

  it('hides the value editor for is_empty and stays axe-clean', async () => {
    const group = createNewGroup();
    group.rules[0] = {
      ...group.rules[0],
      field: 'title',
      condition: 'is_empty',
      value: '',
    };

    const { container } = render(<RuleBuilder {...baseProps} groups={[group]} />);

    expect(container.querySelector('[data-slot="rule-value-input"]')).toBeNull();
    expect(container.querySelector('[data-incomplete]')).toBeNull();
    await expectNoA11yViolations(container);
  });
});
