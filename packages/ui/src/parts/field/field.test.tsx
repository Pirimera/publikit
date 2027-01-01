import { describe, expect, it } from 'bun:test';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { Field, FieldDescription, FieldError, FieldLabel } from './field';
import { UiLabelsProvider } from '../../labels/ui-labels';
import { DateInput } from '../date-input';
import { Input } from '../input';
import { NumberInput } from '../number-input';
import { TimeInput } from '../time-input';

describe('Field', () => {
  it('links label, description and error to the control', () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldDescription>Work address</FieldDescription>
        <FieldError match>Enter a valid email</FieldError>
      </Field>,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Work address/);
    expect(input).toHaveAccessibleDescription(/Enter a valid email/);
  });

  it('wires composite controls without explicit ids', () => {
    render(
      <Field>
        <FieldLabel>Quantity</FieldLabel>
        <NumberInput value={3} />
      </Field>,
    );

    expect(screen.getByLabelText('Quantity')).toHaveValue('3');
    expect(screen.getByLabelText('Quantity')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('words the SDK problems of typed dates and times from the labels, and leaves other text alone', async () => {
    const fieldError = { invalidDate: 'Geçerli bir tarih girin.', invalidTime: 'Geçerli bir saat girin.', unavailableDate: 'Bu tarih uygun değil.' };
    render(
      <UiLabelsProvider labels={{ fieldError }}>
        <form aria-label="Form">
          {[
            <DateInput key="date" locale="en-US" />,
            <TimeInput key="time" locale="en-US" />,
            <DateInput key="taken" locale="en-US" defaultValue="2026-10-10" unavailable="2026-10-10" />,
            <Input key="own" ref={(input) => input?.setCustomValidity('Kendi metni.')} />,
          ].map((control) => (
            <Field key={control.key}>
              <FieldLabel>{control.key}</FieldLabel>
              {control}
              <FieldError />
            </Field>
          ))}
        </form>
      </UiLabelsProvider>,
    );
    await act(settle);
    // Only one part of each, so both stay half typed.
    for (const index of [0, 3]) {
      const segment = screen.getAllByRole('spinbutton')[index];
      if (!segment) throw new Error('No segment');
      await userEvent.click(segment);
      await userEvent.keyboard('10');
    }
    await userEvent.tab();
    await act(settle);
    act(() => { screen.getByRole<HTMLFormElement>('form').reportValidity(); });
    await act(settle);
    expect([...document.querySelectorAll('[data-slot="field-error"]')].map((node) => node.textContent)).toEqual([
      fieldError.invalidDate,
      fieldError.invalidTime,
      fieldError.unavailableDate,
      'Kendi metni.',
    ]);
  });
});
