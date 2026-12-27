import { describe, expect, it } from 'bun:test';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import {
  DEFAULT_CONDITIONS_BY_TYPE,
  RuleBuilder,
  useRuleGroups,
  type Field,
  type Rule,
  type RuleGroup,
} from '../src';

const fields: Field[] = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'status', name: 'Status', type: 'select', options: ['Open', 'Closed'] },
  { id: 'score', name: 'Score', type: 'number', staticCondition: 'between' },
  { id: 'tags', name: 'Tags', type: 'multiSelect' },
];

function Editor({ initial }: { initial: RuleGroup[] }) {
  const state = useRuleGroups(initial);
  return (
    <>
      <RuleBuilder
        {...state}
        fields={fields}
        conditionsByType={DEFAULT_CONDITIONS_BY_TYPE}
        classNames={{ multiSelectBadge: 'custom-badge' }}
      />
      <output>{JSON.stringify(state.groups[0]?.rules[0])}</output>
    </>
  );
}

function edit(rule: Omit<Rule, 'id'>) {
  render(<Editor initial={[{ id: 'g', logic: [], rules: [{ id: 'r', ...rule }] }]} />);
}

const currentRule = (): Rule => JSON.parse(screen.getByRole('status').textContent ?? '');
const fieldControls = () => screen.getAllByRole('combobox', { name: 'Select field' });

describe('controlled rule editing', () => {
  it('follows the keyboard through first group, field choice, nested add and removal', async () => {
    const user = userEvent.setup();
    render(<Editor initial={[]} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(fieldControls()[0]).toHaveFocus();
    await user.keyboard('{Enter}{Home}{Enter}');
    expect(currentRule().field).toBe('title');
    expect(fieldControls()[0]).toHaveTextContent('Title');

    screen.getByRole('button', { name: 'Add Nested Group' }).focus();
    await user.keyboard('{Enter}');
    expect(fieldControls()[1]).toHaveFocus();
    screen.getByRole('button', { name: 'Remove Nested Group' }).focus();
    await user.keyboard('{Enter}');
    expect(fieldControls()[0]).toHaveFocus();
    screen.getByRole('button', { name: 'Remove rule: Title' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Add Rule' })).toHaveFocus();
  });

  it('renders selected field and condition labels before hydration', () => {
    const markup = renderToString(<Editor initial={[{
      id: 'g',
      logic: [],
      rules: [{ id: 'r', field: 'status', condition: 'is', value: 'Open' }],
    }]} />);
    const doc = new DOMParser().parseFromString(markup, 'text/html');
    expect(Array.from(doc.querySelectorAll('[role="combobox"]'), (node) => node.textContent))
      .toEqual(['Status', 'is', 'Open']);
  });

  it('restores focus to the adjacent row after deletion in a nested group', async () => {
    const nested = {
      id: 'nested',
      rules: ['r1', 'r2'].map((id) => ({ id, field: 'title', condition: 'contains', value: id })),
      logic: ['AND'] as RuleGroup['logic'],
    };
    render(<Editor initial={[{ id: 'g', rules: [], logic: [], groups: [nested] }]} />);
    screen.getAllByRole('button', { name: 'Remove rule: Title' })[0].focus();
    await userEvent.keyboard('{Enter}');
    expect(fieldControls()[0]).toHaveFocus();
    expect(screen.getByRole('textbox')).toHaveValue('r2');
  });

  it('uses every selected value and clears an ambiguous list when switching to equality', async () => {
    edit({ field: 'status', condition: 'is_one_of', value: ['Open', 'Closed'] });
    const container = fieldControls()[0].closest<HTMLElement>('[data-slot="rule"]');
    if (!container) throw new Error('Missing rule');
    const row = within(container);
    expect(row.getByText('Open').closest('.custom-badge')).toBeInTheDocument();
    expect(row.getByText('Closed')).toBeInTheDocument();
    await userEvent.click(row.getByRole('combobox', { name: 'Condition' }));
    await userEvent.click(await screen.findByRole('option', { name: 'is' }));
    expect(currentRule().value).toBe('');
    expect(row.getByRole('combobox', { name: 'Select value' })).toHaveTextContent('Select value');
  });

  it('uses the fixed range editor and persists the effective operator on edit', () => {
    edit({ field: 'score', condition: 'gt', value: ['1', '2'] });
    expect(screen.queryByRole('combobox', { name: 'Condition' })).toBeNull();
    fireEvent.change(screen.getByRole('spinbutton', { name: 'To' }), { target: { value: '5' } });
    expect(currentRule()).toMatchObject({ condition: 'between', value: ['1', '5'] });
  });

  it('flags an obsolete operator without showing a misleading editor', () => {
    edit({ field: 'title', condition: 'between', value: ['1', '2'] });
    expect(screen.getByRole('combobox', { name: 'Condition' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('edits multiple free values when a multi-select has no preset options', async () => {
    edit({ field: 'tags', condition: 'includes_all', value: ['news'] });
    await userEvent.type(screen.getByRole('textbox', { name: 'Enter tag' }), 'world{Enter}');
    expect(currentRule().value).toEqual(['news', 'world']);
  });
});
