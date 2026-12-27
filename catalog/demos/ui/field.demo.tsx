import { useState } from 'react';
import {
  Button,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Input,
  NumberInput,
  PasswordInput,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Display name</FieldLabel>
      <Input placeholder="Hollis Grant" autoComplete="name" />
      <FieldDescription>Shown next to your comments and assignments.</FieldDescription>
    </Field>
  );
}

function Invalid() {
  return (
    <Field invalid className="max-w-sm">
      <FieldLabel>Office address</FieldLabel>
      <Input defaultValue="north desk" />
      <FieldDescription>Lowercase letters, digits and hyphens.</FieldDescription>
      <FieldError match>This address is already taken.</FieldError>
    </Field>
  );
}

function NativeValidation() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <form
      className="grid max-w-sm gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(String(new FormData(event.currentTarget).get('email') ?? ''));
      }}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required placeholder="hollis@example.com" />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an address like hollis@example.com.</FieldError>
      </Field>
      <Field name="website">
        <FieldLabel>Website</FieldLabel>
        <Input type="url" required placeholder="https://example.com" />
        <FieldError />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit">Subscribe</Button>
        {submitted ? <span className="text-sm text-muted-foreground">Subscribed {submitted}</span> : null}
      </div>
    </form>
  );
}

function Disabled() {
  return (
    <Field disabled className="max-w-sm">
      <FieldLabel>Plan</FieldLabel>
      <Input defaultValue="Workplace" />
      <FieldDescription>Managed by your organization.</FieldDescription>
    </Field>
  );
}

function CompositeControls() {
  return (
    <FieldGroup className="max-w-sm">
      <Field>
        <FieldLabel>Seats</FieldLabel>
        <NumberInput defaultValue={5} min={1} max={50} stepper />
        <FieldDescription>Between 1 and 50.</FieldDescription>
      </Field>
      <Field invalid>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput defaultValue="hunter2" autoComplete="new-password" />
        <FieldError match>Use at least 12 characters.</FieldError>
      </Field>
    </FieldGroup>
  );
}

function NativeControl() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Department</FieldLabel>
      <FieldControl
        render={<select />}
        name="department"
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="design">Design</option>
        <option value="engineering">Engineering</option>
        <option value="newsroom">Newsroom</option>
      </FieldControl>
      <FieldDescription>`FieldControl` connects an element the package does not ship.</FieldDescription>
    </Field>
  );
}

function FieldSets() {
  return (
    <div className="grid max-w-3xl gap-8 md:grid-cols-2">
      <FieldSet>
        <FieldLegend>Billing address</FieldLegend>
        <FieldDescription>Printed on your invoices.</FieldDescription>
        <FieldGroup>
          <Field>
            <FieldLabel>Street</FieldLabel>
            <Input autoComplete="street-address" />
          </Field>
          <Field>
            <FieldLabel>City</FieldLabel>
            <Input autoComplete="address-level2" />
          </Field>
        </FieldGroup>
      </FieldSet>
      <FieldSet disabled>
        <FieldLegend>Shipping address</FieldLegend>
        <FieldDescription>Disabled: same as billing.</FieldDescription>
        <FieldGroup>
          <Field>
            <FieldLabel>Street</FieldLabel>
            <Input defaultValue="12 Harbour Row" />
          </Field>
          <Field>
            <FieldLabel>City</FieldLabel>
            <Input defaultValue="Bristol" />
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
  );
}

const TAKEN = ['hollis', 'admin'];

function ServerError() {
  const [username, setUsername] = useState('hollis');
  const [bio, setBio] = useState('Design engineer on the payments team.');
  const taken = TAKEN.includes(username.trim().toLowerCase());
  return (
    <FieldGroup className="max-w-sm">
      <Field invalid={taken ? true : undefined}>
        <FieldLabel>Username</FieldLabel>
        <Input value={username} onValueChange={(value) => setUsername(value)} autoComplete="username" />
        <FieldDescription>Try a name other than "hollis" or "admin".</FieldDescription>
        {taken ? <FieldError match>"{username}" is already taken.</FieldError> : null}
      </Field>
      <Field>
        <FieldLabel>Bio</FieldLabel>
        <Input value={bio} maxLength={60} onValueChange={(value) => setBio(value)} />
        <FieldDescription>{bio.length} / 60</FieldDescription>
      </Field>
    </FieldGroup>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Field',
  description:
    'Wires a control to its label, description and errors (`id`, `for`, `aria-describedby`, `aria-invalid`). Field sets group related fields.',
  covers: [
    'Field',
    'FieldControl',
    'FieldDescription',
    'FieldError',
    'FieldGroup',
    'FieldLabel',
    'FieldLegend',
    'FieldSet',
  ],
  stories: [
    { name: 'Basic', render: Basic },
    {
      name: 'Invalid',
      description: '`invalid` on the field with `<FieldError match>`: an error decided by your code.',
      render: Invalid,
    },
    {
      name: 'Native validation',
      description:
        'Errors appear after a submit attempt. `match="valueMissing"` picks a message per problem; an empty `FieldError` shows the browser message.',
      render: NativeValidation,
    },
    { name: 'Disabled', render: Disabled },
    {
      name: 'Composite controls',
      description: 'NumberInput and PasswordInput wire themselves to the field without ids.',
      render: CompositeControls,
    },
    { name: 'Native control', render: NativeControl },
    { name: 'Field sets', description: 'Legend, description and group; the second set is disabled.', render: FieldSets },
    {
      name: 'Error from your code',
      description: 'Controlled values: a "server" error that clears as you type, and a character count.',
      render: ServerError,
    },
  ],
});
