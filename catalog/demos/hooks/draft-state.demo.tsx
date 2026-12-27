import { useState } from 'react';
import { Button, Input, Label, Textarea } from '@publikit/ui';
import { useDraftState, usePersistentDraft, useResetOnChange } from '@publikit/hooks';
import { defineDemo } from '../../kit';

const PEOPLE = [
  { id: 'dana', name: 'Dana Whitfield' },
  { id: 'omar', name: 'Omar Haddad' },
];

function DraftState() {
  const [people, setPeople] = useState(PEOPLE);
  const [selectedId, setSelectedId] = useState('dana');
  const selected = people.find((person) => person.id === selectedId) ?? people[0];
  const { value, setValue, reset, isDirty } = useDraftState(selected.name, selected.id);
  const [resets, setResets] = useState(0);
  useResetOnChange([selectedId], () => setResets((count) => count + 1));

  return (
    <div className="max-w-md space-y-3">
      <div className="flex gap-2" role="group" aria-label="Person">
        {people.map((person) => (
          <Button
            key={person.id}
            size="sm"
            variant={person.id === selectedId ? 'default' : 'outline'}
            aria-pressed={person.id === selectedId}
            onClick={() => setSelectedId(person.id)}
          >
            {person.name}
          </Button>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="draft-name">Name</Label>
        <Input id="draft-name" value={value} onChange={(event) => setValue(event.target.value)} />
      </div>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          disabled={!isDirty}
          onClick={() => {
            setPeople((current) =>
              current.map((person) => (person.id === selectedId ? { ...person, name: value } : person)),
            );
            reset();
          }}
        >
          Save
        </Button>
        <Button size="sm" variant="outline" disabled={!isDirty} onClick={reset}>
          Discard
        </Button>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {isDirty ? 'Unsaved edit' : 'Showing the saved value'} · useResetOnChange ran {resets} times
        </span>
      </div>
    </div>
  );
}

const isBlank = (text: string) => !text.trim();

function PersistentDraft() {
  const [personId, setPersonId] = useState('dana');
  const { value, setValue, clear } = usePersistentDraft(`publikit-example-note:${personId}`, {
    initial: '',
    isEmpty: isBlank,
  });

  return (
    <div className="max-w-md space-y-3">
      <div className="flex gap-2" role="group" aria-label="Note for">
        {PEOPLE.map((person) => (
          <Button
            key={person.id}
            size="sm"
            variant={person.id === personId ? 'default' : 'outline'}
            aria-pressed={person.id === personId}
            onClick={() => setPersonId(person.id)}
          >
            {person.name}
          </Button>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="persistent-note">Note</Label>
        <Textarea id="persistent-note" value={value} onChange={(event) => setValue(event.target.value)} />
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={isBlank(value)} onClick={clear}>
          Send
        </Button>
        <span className="text-xs text-muted-foreground">Each person keeps a note; reload the page and it comes back.</span>
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Draft state',
  description:
    'Drafts for edits and for text not sent yet: `useDraftState` overlays an edit on a saved value, `usePersistentDraft` keeps unsent text per key in storage.',
  covers: ['useDraftState', 'usePersistentDraft', 'useResetOnChange'],
  stories: [
    {
      name: 'Edit and switch',
      description:
        'An edit overlays the saved name. Switching person drops the draft without an effect; `useResetOnChange` counts the switches.',
      render: DraftState,
    },
    {
      name: 'Survives a reload',
      description:
        'A note per person in `localStorage`, written a moment after typing stops. Switching person or reloading restores it; Send clears it, and a blank note is removed.',
      render: PersistentDraft,
    },
  ],
});
