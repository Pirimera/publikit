import { useState } from 'react';
import { Button, DateInput, Field, FieldDescription, FieldError, FieldLabel } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel>Start date</FieldLabel>
        <DateInput defaultValue="2026-11-02" />
      </Field>
      <Field>
        <FieldLabel>Empty</FieldLabel>
        <DateInput />
        <FieldDescription>Each part shows its placeholder until typed.</FieldDescription>
      </Field>
    </div>
  );
}

function DateAndTime() {
  const [value, setValue] = useState<string | null>('2026-11-02T14:30');
  return (
    <div className="grid max-w-sm gap-3">
      <Field>
        <FieldLabel>Departure</FieldLabel>
        <DateInput granularity="minute" value={value} onValueChange={setValue} />
      </Field>
      <p className="text-sm text-muted-foreground">
        Value: <code>{value ?? 'null'}</code>
      </p>
      <Button variant="outline" size="sm" className="w-fit" onClick={() => setValue(null)}>
        Clear
      </Button>
    </div>
  );
}

function Locales() {
  return (
    <div className="flex flex-wrap items-start gap-4 *:w-auto">
      <Field>
        <FieldLabel>en-GB</FieldLabel>
        <DateInput locale="en-GB" defaultValue="2026-11-02" />
      </Field>
      <Field>
        <FieldLabel>tr-TR</FieldLabel>
        <DateInput locale="tr-TR" defaultValue="2026-11-02" />
      </Field>
      <Field>
        <FieldLabel>ar-EG, with time</FieldLabel>
        <DateInput locale="ar-EG" granularity="minute" defaultValue="2026-11-02T14:30" />
      </Field>
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel>Out of range</FieldLabel>
        <DateInput min="2026-01-01" max="2026-12-31" defaultValue="2027-03-01" />
        <FieldDescription>Any day in 2026.</FieldDescription>
        <FieldError />
      </Field>
      <Field>
        <FieldLabel>Disabled</FieldLabel>
        <DateInput defaultValue="2026-11-02" disabled />
      </Field>
      <Field>
        <FieldLabel>Read-only</FieldLabel>
        <DateInput defaultValue="2026-11-02" readOnly />
      </Field>
      <Field>
        <FieldLabel>Compact</FieldLabel>
        <DateInput defaultValue="2026-11-02" className="h-8 w-40 text-xs md:text-xs" />
      </Field>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'DateInput',
  description:
    'A date typed a part at a time, in the order the language writes it. The value is the ISO string a native date input gives.',
  covers: ['DateInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Date and time', description: '`granularity="minute"` gives `2026-11-02T14:30`.', render: DateAndTime },
    { name: 'Locales', description: 'Order, separators and clock follow `locale` (the page language by default).', render: Locales },
    { name: 'States', render: States },
  ],
});
