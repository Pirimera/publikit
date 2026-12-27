import { useState } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel, Label, NumberInput } from '@publikit/ui';
import { defineDemo, usePreviewEnv } from '../../kit';

function Basic() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="number-plain">Plain</Label>
        <NumberInput id="number-plain" defaultValue={12} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-stepper">With stepper</Label>
        <NumberInput id="number-stepper" defaultValue={3} stepper />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-empty">Empty with placeholder</Label>
        <NumberInput id="number-empty" placeholder="0" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-labels">Stepper with its own button names</Label>
        <NumberInput
          id="number-labels"
          defaultValue={2}
          stepper
          labels={{ increment: 'Add a guest', decrement: 'Remove a guest' }}
        />
      </div>
    </div>
  );
}

function Bounds() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="number-range">0 to 10</Label>
        <NumberInput id="number-range" defaultValue={10} min={0} max={10} stepper />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-step">Step 0.25, large step 1</Label>
        <NumberInput id="number-step" defaultValue={1.5} step={0.25} largeStep={1} min={0} stepper />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-wheel">Mouse wheel steps while focused</Label>
        <NumberInput id="number-wheel" defaultValue={40} step={5} wheel />
      </div>
    </div>
  );
}

function Formats() {
  const { locale } = usePreviewEnv();
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="number-currency">Currency</Label>
        <NumberInput
          id="number-currency"
          defaultValue={1249.5}
          locale={locale}
          format={{ style: 'currency', currency: 'USD' }}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-percent">Percent</Label>
        <NumberInput
          id="number-percent"
          defaultValue={0.15}
          step={0.01}
          min={0}
          max={1}
          locale={locale}
          format={{ style: 'percent' }}
          stepper
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-unit">Unit</Label>
        <NumberInput
          id="number-unit"
          defaultValue={72}
          locale={locale}
          format={{ style: 'unit', unit: 'kilometer-per-hour' }}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-large">Grouping</Label>
        <NumberInput id="number-large" defaultValue={1234567.891} locale={locale} />
      </div>
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="number-disabled">Disabled</Label>
        <NumberInput id="number-disabled" defaultValue={8} stepper disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="number-readonly">Read-only</Label>
        <NumberInput id="number-readonly" defaultValue={8} stepper readOnly />
      </div>
      <Field invalid>
        <FieldLabel>Invalid</FieldLabel>
        <NumberInput defaultValue={250} stepper />
        <FieldError match>At most 100 copies per order.</FieldError>
      </Field>
      <div className="grid gap-2">
        <Label htmlFor="number-classes">Narrow, end-aligned text</Label>
        <NumberInput id="number-classes" defaultValue={42} className="h-8 w-24" inputClassName="text-end" />
      </div>
    </div>
  );
}

const SEAT_PRICE = 12;

function Controlled() {
  const { locale } = usePreviewEnv();
  const [seats, setSeats] = useState<number | null>(5);
  const [committed, setCommitted] = useState<number | null>(5);
  const total = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format((seats ?? 0) * SEAT_PRICE);
  return (
    <Field className="max-w-xs">
      <FieldLabel>Seats</FieldLabel>
      <NumberInput
        value={seats}
        min={1}
        max={50}
        stepper
        locale={locale}
        onValueChange={(value) => setSeats(value)}
        onValueCommit={(value) => setCommitted(value)}
      />
      <FieldDescription>
        {seats === null ? 'Enter a number of seats.' : `${total} per month`} · last committed: {committed ?? 'empty'}
      </FieldDescription>
    </Field>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Number Input',
  description: 'A numeric field with a `number | null` value. Formats and parses for a locale; optional stepper buttons.',
  covers: ['NumberInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Bounds and steps', render: Bounds },
    { name: 'Formats', description: 'Formatted for the toolbar locale.', render: Formats },
    { name: 'States', render: States },
    { name: 'Controlled', description: '`onValueChange` on every step, `onValueCommit` when the interaction ends.', render: Controlled },
  ],
});
