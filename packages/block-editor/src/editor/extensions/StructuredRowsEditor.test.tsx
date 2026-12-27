import { describe, expect, it, vi } from 'bun:test';
import { fireEvent, render, screen } from '@testing-library/react';
import { StructuredRowsEditor } from './StructuredRowsEditor';

vi.mock('../../i18n/useEditorI18n', () => ({
  useEditorI18n: () => ({ t: (key: string) => key, i18n: { language: 'en', dir: () => 'ltr' } }),
}));

type Row = { minute: number; type: string; goalsFor: number };

const fields = [
  { key: 'minute', label: 'Min', type: 'number' as const },
  {
    key: 'type',
    label: 'Event',
    type: 'select' as const,
    options: [
      { value: 'goal', label: 'Goal' },
      { value: 'red', label: 'Red card' },
    ],
  },
  { key: 'goalsFor', label: 'GF', ariaLabel: 'Goals for', type: 'number' as const },
];

describe('StructuredRowsEditor', () => {
  it('renders select fields and stores the chosen option value', () => {
    const onChange = vi.fn();
    render(
      <StructuredRowsEditor<Row>
        rows={[{ minute: 12, type: 'goal', goalsFor: 1 }]}
        fields={fields}
        createEmpty={() => ({ minute: 0, type: 'goal', goalsFor: 0 })}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Event' }), { target: { value: 'red' } });
    expect(onChange).toHaveBeenCalledWith([{ minute: 12, type: 'red', goalsFor: 1 }]);
  });

  it('uses the full accessible name for abbreviated labels', () => {
    render(
      <StructuredRowsEditor<Row>
        rows={[{ minute: 12, type: 'goal', goalsFor: 1 }]}
        fields={fields}
        createEmpty={() => ({ minute: 0, type: 'goal', goalsFor: 0 })}
        onChange={() => undefined}
      />,
    );

    expect(screen.getByRole('spinbutton', { name: 'Goals for' })).toHaveAttribute('placeholder', 'GF');
  });
});
