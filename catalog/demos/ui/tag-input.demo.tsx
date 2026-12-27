import { useState } from 'react';
import { TagInput } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <div className="max-w-sm space-y-2">
      <TagInput value={value} onValueChange={setValue} />
      <p className="text-sm text-muted-foreground">Value: {value.length > 0 ? value.join(', ') : 'none'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState(['harbour', 'festival']);
  return (
    <div className="max-w-sm space-y-3">
      <TagInput value={value} onValueChange={setValue} variant="default" />
      <TagInput value={value} onValueChange={setValue} variant="pill" />
    </div>
  );
}

function States() {
  const [many, setMany] = useState([
    'politics',
    'economy',
    'culture',
    'sports',
    'technology',
    'a-very-long-tag-that-keeps-going-and-going',
    'science',
    'health',
  ]);
  return (
    <div className="max-w-sm space-y-3">
      <TagInput value={[]} onValueChange={() => undefined} disabled labels={{ placeholder: 'Disabled, empty' }} />
      <TagInput value={['locked', 'read-only']} onValueChange={() => undefined} disabled />
      <TagInput value={many} onValueChange={setMany} />
    </div>
  );
}

function Separator() {
  const [value, setValue] = useState(['maya@example.com']);
  return (
    <div className="max-w-sm space-y-2">
      <TagInput value={value} onValueChange={setValue} separator=";" labels={{ placeholder: 'Addresses, separated by ;' }} />
      <p className="text-xs text-muted-foreground">
        Type or paste `jonas@example.com;aylin@example.com;` — each address becomes a tag. Duplicates are ignored.
      </p>
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState(['urgent', 'legal']);
  return (
    <div className="max-w-sm">
      <TagInput
        value={value}
        onValueChange={setValue}
        labels={{ placeholder: 'Add a label', removeTag: 'Delete label {tag}' }}
        classNames={{
          root: 'rounded-lg bg-muted/40',
          tag: 'rounded-md bg-primary/10 text-primary',
          removeButton: 'hover:bg-primary/20',
          input: 'text-sm',
        }}
      />
    </div>
  );
}

function InForm() {
  const [value, setValue] = useState(['harbour']);
  return (
    <div className="max-w-sm space-y-1.5">
      <p className="text-sm font-medium">Keywords</p>
      <TagInput value={value} onValueChange={setValue} labels={{ placeholder: 'Add keywords' }} />
      <p className="text-xs text-muted-foreground">Enter or a comma adds a keyword; Backspace on an empty field removes the last one.</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tag Input',
  description: 'A free-text tag field: Enter or the separator commits a tag, Backspace on an empty field removes the last one.',
  covers: ['TagInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Variants', description: '`default` and `pill`.', render: Variants },
    { name: 'States', description: 'Disabled (empty and with tags), and many tags with one longer than the field.', render: States },
    { name: 'Custom separator', render: Separator },
    { name: 'Labels and classNames', render: Customized },
    { name: 'In a form', render: InForm },
  ],
});
