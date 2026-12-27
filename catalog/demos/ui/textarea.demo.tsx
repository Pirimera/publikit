import { useState } from 'react';
import { Button, Label, Textarea } from '@publikit/ui';
import { defineDemo } from '../../kit';

const LONG_TEXT =
  'The quarterly review covers editorial output, audience growth and the migration of the archive. ' +
  'Output rose by twelve percent while the average time to publish fell below two hours. ' +
  'Audience growth was strongest on mobile, where returning readers now make up more than half of all sessions. ' +
  'The archive migration is on schedule: two thirds of the back catalogue has been imported and verified. ' +
  'Remaining work is concentrated in image rights and the correction of legacy bylines.';

function Default() {
  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="textarea-default">Description</Label>
      <Textarea id="textarea-default" variant="default" placeholder="What is this project about?" />
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="textarea-filled">With a value</Label>
        <Textarea id="textarea-filled" defaultValue="Ship the onboarding checklist before the end of the sprint." />
      </div>
      <div className="space-y-2">
        <Label htmlFor="textarea-disabled">Disabled</Label>
        <Textarea id="textarea-disabled" disabled defaultValue="Archived projects cannot be edited." />
      </div>
      <div className="space-y-2">
        <Label htmlFor="textarea-readonly">Read-only</Label>
        <Textarea id="textarea-readonly" readOnly defaultValue="Generated summary. Regenerate to change it." />
      </div>
      <div className="space-y-2">
        <Label htmlFor="textarea-invalid">Invalid</Label>
        <Textarea id="textarea-invalid" aria-invalid="true" aria-describedby="textarea-invalid-error" defaultValue="Too short" />
        <p id="textarea-invalid-error" className="text-sm text-destructive">
          Enter at least 20 characters.
        </p>
      </div>
    </div>
  );
}

function Sizes() {
  return (
    <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="textarea-rows">Six rows</Label>
        <Textarea id="textarea-rows" rows={6} placeholder="Meeting notes" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="textarea-fixed">Not resizable</Label>
        <Textarea id="textarea-fixed" className="resize-none" placeholder="Short answer" />
      </div>
    </div>
  );
}

function LongContent() {
  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="textarea-long">Summary</Label>
      <Textarea id="textarea-long" defaultValue={LONG_TEXT} />
    </div>
  );
}

const MAX_LENGTH = 160;

function Ghost() {
  return (
    <div className="max-w-md rounded-lg border bg-card p-3">
      <Label htmlFor="textarea-ghost" className="sr-only">
        Comment
      </Label>
      <Textarea id="textarea-ghost" variant="ghost" rows={3} placeholder="Write inside a shell that already draws the border" />
    </div>
  );
}

function CommentForm() {
  const [value, setValue] = useState('');
  return (
    <form className="max-w-md space-y-2" onSubmit={(event) => event.preventDefault()}>
      <Label htmlFor="textarea-comment">Comment</Label>
      <Textarea
        id="textarea-comment"
        value={value}
        maxLength={MAX_LENGTH}
        placeholder="Leave a comment for the editor"
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground tabular-nums">
          {value.length} / {MAX_LENGTH}
        </span>
        <Button type="submit" size="sm" disabled={value.trim() === ''}>
          Post comment
        </Button>
      </div>
    </form>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Textarea',
  description: 'Multi-line text input.',
  covers: ['Textarea'],
  stories: [
    { name: 'Default', render: Default },
    {
      name: 'Ghost',
      description: '`variant="ghost"` for a field inside a shell that draws the border. The scrollbar stays hidden.',
      render: Ghost,
    },
    { name: 'States', render: States },
    { name: 'Sizes', render: Sizes },
    { name: 'Long content', description: 'Content taller than the box scrolls inside it.', render: LongContent },
    { name: 'Comment form', description: 'Controlled, with a character count.', render: CommentForm },
  ],
});
