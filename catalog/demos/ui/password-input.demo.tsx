import { useState } from 'react';
import { Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Label, PasswordInput } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="password-basic">Password</Label>
      <PasswordInput id="password-basic" autoComplete="current-password" placeholder="Your password" />
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="password-filled">Filled, hidden</Label>
        <PasswordInput id="password-filled" defaultValue="correct horse battery" autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password-visible">Visible at first</Label>
        <PasswordInput id="password-visible" defaultValue="correct horse battery" defaultVisible autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password-disabled">Disabled</Label>
        <PasswordInput id="password-disabled" defaultValue="correct horse battery" disabled autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password-readonly">Read-only</Label>
        <PasswordInput id="password-readonly" defaultValue="demo-7f3a-91c2" readOnly autoComplete="off" />
      </div>
      <Field invalid>
        <FieldLabel>Invalid</FieldLabel>
        <PasswordInput defaultValue="hunter2" autoComplete="off" />
        <FieldError match>Use at least 12 characters.</FieldError>
      </Field>
      <div className="grid gap-2">
        <Label htmlFor="password-long">Long value</Label>
        <PasswordInput
          id="password-long"
          defaultValue="a-very-long-passphrase-that-does-not-fit-inside-the-field-at-this-width"
          defaultVisible
          autoComplete="off"
        />
      </div>
    </div>
  );
}

function CustomisedParts() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="password-label">Toggle with its own name</Label>
        <PasswordInput id="password-label" defaultValue="s3cret-key" labels={{ toggle: 'Show API key' }} autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password-classes">Compact, monospace input</Label>
        <PasswordInput
          id="password-classes"
          defaultValue="s3cret-key"
          defaultVisible
          className="h-8"
          inputClassName="font-mono"
          autoComplete="off"
        />
      </div>
    </div>
  );
}

function Controlled() {
  const [value, setValue] = useState('harbour');
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="password-controlled">Passphrase</Label>
      <PasswordInput
        id="password-controlled"
        value={value}
        visible={visible}
        autoComplete="off"
        onValueChange={(next) => setValue(next)}
        onVisibleChange={(next) => setVisible(next)}
      />
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Button size="sm" variant="outline" onClick={() => setVisible((current) => !current)}>
          {visible ? 'Hide from outside' : 'Show from outside'}
        </Button>
        <span>
          {value.length} characters · {visible ? 'visible' : 'hidden'}
        </span>
      </div>
    </div>
  );
}

function ChangePassword() {
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saved, setSaved] = useState(false);
  const tooShort = next.length > 0 && next.length < 12;
  const mismatch = confirm.length > 0 && confirm !== next;
  return (
    <form
      className="max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(!tooShort && !mismatch && next.length > 0);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel>Current password</FieldLabel>
          <PasswordInput autoComplete="current-password" required />
        </Field>
        <Field invalid={tooShort ? true : undefined}>
          <FieldLabel>New password</FieldLabel>
          <PasswordInput
            autoComplete="new-password"
            value={next}
            onValueChange={(value) => {
              setNext(value);
              setSaved(false);
            }}
          />
          <FieldDescription>At least 12 characters.</FieldDescription>
          {tooShort ? <FieldError match>{12 - next.length} more characters needed.</FieldError> : null}
        </Field>
        <Field invalid={mismatch ? true : undefined}>
          <FieldLabel>Confirm new password</FieldLabel>
          <PasswordInput
            autoComplete="new-password"
            value={confirm}
            onValueChange={(value) => {
              setConfirm(value);
              setSaved(false);
            }}
          />
          {mismatch ? <FieldError match>The passwords do not match.</FieldError> : null}
        </Field>
        <div className="flex items-center gap-3">
          <Button type="submit">Change password</Button>
          {saved ? <span className="text-sm text-muted-foreground">Password changed.</span> : null}
        </div>
      </FieldGroup>
    </form>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Password Input',
  description: 'A password field with a show / hide toggle. It hides the value again on form submit and when the page is hidden.',
  covers: ['PasswordInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'States', render: States },
    { name: 'Labels and class names', render: CustomisedParts },
    { name: 'Controlled', description: 'Controlled `value` and `visible`.', render: Controlled },
    { name: 'Change password form', render: ChangePassword },
  ],
});
