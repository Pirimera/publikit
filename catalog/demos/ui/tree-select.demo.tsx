import { useState } from 'react';
import { TreeSelect, type TreeSelectOption } from '@publikit/ui';
import { defineDemo } from '../../kit';

const DEPARTMENTS: TreeSelectOption[] = [
  {
    value: 'editorial',
    label: 'Editorial',
    children: [
      {
        value: 'news',
        label: 'News',
        children: [
          { value: 'politics', label: 'Politics' },
          { value: 'economy', label: 'Economy' },
          { value: 'international', label: 'International affairs and diplomacy' },
        ],
      },
      { value: 'culture', label: 'Culture' },
      { value: 'sports', label: 'Sports' },
    ],
  },
  {
    value: 'production',
    label: 'Production',
    children: [
      { value: 'design', label: 'Design' },
      { value: 'video', label: 'Video' },
    ],
  },
  { value: 'administration', label: 'Administration' },
];

function Single() {
  const [value, setValue] = useState<string | undefined>();
  return (
    <div className="space-y-2">
      <TreeSelect options={DEPARTMENTS} value={value} onValueChange={setValue} labels={{ placeholder: 'Department' }} />
      <p className="text-sm text-muted-foreground">Value: {value ?? 'none'}</p>
    </div>
  );
}

function Multiple() {
  const [value, setValue] = useState<string[]>(['politics', 'design']);
  return (
    <div className="space-y-2">
      <TreeSelect
        selectionMode="multiple"
        options={DEPARTMENTS}
        value={value}
        onValueChange={setValue}
        labels={{ placeholder: 'Departments' }}
      />
      <p className="text-sm text-muted-foreground">Value: {value.length > 0 ? value.join(', ') : 'none'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState<string | undefined>('culture');
  const [many, setMany] = useState<string[]>(['sports']);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TreeSelect options={DEPARTMENTS} value={value} onValueChange={setValue} variant="default" />
      <TreeSelect options={DEPARTMENTS} value={value} onValueChange={setValue} variant="pill" />
      <TreeSelect selectionMode="multiple" options={DEPARTMENTS} value={many} onValueChange={setMany} variant="pill" />
    </div>
  );
}

function States() {
  const [value, setValue] = useState<string | undefined>('international');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TreeSelect options={DEPARTMENTS} value="design" onValueChange={() => undefined} disabled />
      <TreeSelect options={DEPARTMENTS} value={value} onValueChange={setValue} />
      <TreeSelect options={[]} onValueChange={() => undefined} labels={{ placeholder: 'No options' }} />
      <TreeSelect options={DEPARTMENTS} value="removed-department" onValueChange={() => undefined} />
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState<string[]>(['news', 'culture', 'video']);
  return (
    <TreeSelect
      selectionMode="multiple"
      options={DEPARTMENTS}
      value={value}
      onValueChange={setValue}
      labels={{ placeholder: 'Who can see this?', selectedCount: '{count} departments' }}
      classNames={{
        trigger: 'w-64 border-primary',
        popover: 'min-w-72 rounded-xl',
        options: 'max-h-48',
        option: 'py-2',
        optionSelected: 'font-medium text-primary',
      }}
    />
  );
}

function InForm() {
  const [value, setValue] = useState<string | undefined>('news');
  return (
    <div className="max-w-xs space-y-1.5">
      <p className="text-sm font-medium">Reports to</p>
      <TreeSelect options={DEPARTMENTS} value={value} onValueChange={setValue} className="w-full" />
      <p className="text-xs text-muted-foreground">Branches can be selected too, not only leaves.</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tree Select',
  description: 'A popover tree picker: single mode selects one item, multiple mode checks items independently.',
  covers: ['TreeSelect'],
  stories: [
    { name: 'Single', render: Single },
    { name: 'Multiple', description: 'The trigger shows the number of checked items.', render: Multiple },
    { name: 'Variants', description: '`default` and `pill`, the latter in both modes.', render: Variants },
    {
      name: 'States',
      description: 'Disabled, a long label that truncates, no options, and a value that is not in the options (shows the placeholder).',
      render: States,
    },
    { name: 'Labels and classNames', render: Customized },
    { name: 'In a form', render: InForm },
  ],
});
