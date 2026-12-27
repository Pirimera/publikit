import { useState } from 'react';
import { Button, Input, Label } from '@publikit/ui';
import { defineDemo } from '../../kit';

const TYPES = [
  { type: 'text', label: 'Text', placeholder: 'Hollis Grant' },
  { type: 'email', label: 'Email', placeholder: 'hollis@example.com' },
  { type: 'search', label: 'Search', placeholder: 'Search articles' },
  { type: 'url', label: 'URL', placeholder: 'https://example.com' },
  { type: 'tel', label: 'Phone', placeholder: '+44 20 7946 0000' },
  { type: 'date', label: 'Date', placeholder: undefined },
  { type: 'time', label: 'Time', placeholder: undefined },
  { type: 'file', label: 'File', placeholder: undefined },
] as const;

function Types() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      {TYPES.map(({ type, label, placeholder }) => (
        <div key={type} className="grid gap-2">
          <Label htmlFor={`input-type-${type}`}>{label}</Label>
          <Input id={`input-type-${type}`} type={type} placeholder={placeholder} />
        </div>
      ))}
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl items-start gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="input-empty">Empty</Label>
        <Input id="input-empty" variant="default" placeholder="Placeholder" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-filled">Filled</Label>
        <Input id="input-filled" defaultValue="North desk" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-disabled">Disabled</Label>
        <Input id="input-disabled" defaultValue="Managed by your organization" disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-readonly">Read-only</Label>
        <Input id="input-readonly" defaultValue="demo-7f3a-91c2" readOnly />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-invalid">Invalid</Label>
        <Input id="input-invalid" defaultValue="hollis@" aria-invalid="true" aria-describedby="input-invalid-error" />
        <p id="input-invalid-error" className="text-[0.8rem] font-medium text-destructive">
          Enter a complete email address.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="input-long">Long value</Label>
        <Input
          id="input-long"
          defaultValue="https://example.com/newsroom/2026/12/03/budget-vote-delayed-until-thursday-after-overnight-talks-stall"
        />
      </div>
    </div>
  );
}

function Controlled() {
  const [value, setValue] = useState('Budget vote delayed');
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="input-controlled">Headline</Label>
      <Input id="input-controlled" value={value} maxLength={40} onValueChange={(next) => setValue(next)} />
      <p className="text-[0.8rem] text-muted-foreground">{value.length} / 40</p>
    </div>
  );
}

function Ghost() {
  const [title, setTitle] = useState('Budget vote moved to Thursday');
  const [slug, setSlug] = useState('BUDGET-VOTE');
  return (
    <div className="max-w-md rounded-lg border border-border">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        Slug
        <Input variant="ghost" aria-label="Slug" value={slug} onValueChange={setSlug} className="w-32 font-mono text-foreground" />
      </div>
      <div className="px-4 py-3">
        <Input
          variant="ghost"
          aria-label="Title"
          value={title}
          onValueChange={setTitle}
          placeholder="Untitled"
          className="w-full text-base font-semibold"
        />
      </div>
    </div>
  );
}

function InlineForm() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <form
      className="grid max-w-md gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('email') ?? ''));
      }}
    >
      <Label htmlFor="input-invite">Invite a colleague</Label>
      <div className="flex gap-2">
        <Input id="input-invite" name="email" type="email" required placeholder="name@example.com" />
        <Button type="submit">Invite</Button>
      </div>
      {sent ? <p className="text-[0.8rem] text-muted-foreground">Invitation sent to {sent}.</p> : null}
    </form>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Input',
  description: 'A single line of text. Inside a `Field` it wires itself to the label and errors.',
  covers: ['Input'],
  stories: [
    { name: 'Types', render: Types },
    { name: 'States', render: States },
    { name: 'Controlled', description: '`value` with `onValueChange`.', render: Controlled },
    { name: 'Ghost', description: 'No box: a value edited in place, sized by the text around it.', render: Ghost },
    { name: 'Inline form', render: InlineForm },
  ],
});
