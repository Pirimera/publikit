import { useState } from 'react';
import { Field, FieldDescription, FieldLabel, TimeInput } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  const [value, setValue] = useState<string | null>('09:30');
  return (
    <div className="grid max-w-sm gap-3">
      <Field>
        <FieldLabel>Meeting time</FieldLabel>
        <TimeInput value={value} onValueChange={setValue} />
      </Field>
      <p className="text-sm text-muted-foreground">
        Value: <code>{value ?? 'null'}</code>
      </p>
    </div>
  );
}

function Clocks() {
  return (
    <div className="flex flex-wrap items-start gap-4 *:w-auto">
      <Field>
        <FieldLabel>12-hour</FieldLabel>
        <TimeInput hourCycle={12} defaultValue="14:30" />
      </Field>
      <Field>
        <FieldLabel>24-hour</FieldLabel>
        <TimeInput hourCycle={24} defaultValue="14:30" />
      </Field>
      <Field>
        <FieldLabel>With seconds</FieldLabel>
        <TimeInput granularity="second" defaultValue="14:30:15" />
      </Field>
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-3">
      <Field>
        <FieldLabel>Opening hours only</FieldLabel>
        <TimeInput min="09:00" max="17:30" defaultValue="19:00" />
        <FieldDescription>Between 09:00 and 17:30.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Disabled</FieldLabel>
        <TimeInput defaultValue="09:30" disabled />
      </Field>
      <Field>
        <FieldLabel>Read-only</FieldLabel>
        <TimeInput defaultValue="09:30" readOnly />
      </Field>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'TimeInput',
  description: 'A time of day typed a part at a time. The value is the string a native time input gives (`14:30`).',
  covers: ['TimeInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Clock and seconds', render: Clocks },
    { name: 'States', render: States },
  ],
});
