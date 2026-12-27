import { useState } from 'react';
import { Cascader, type CascaderOption } from '@publikit/ui';
import { defineDemo } from '../../kit';

const LOCATIONS: CascaderOption[] = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      {
        value: 'germany',
        label: 'Germany',
        children: [
          { value: 'berlin', label: 'Berlin' },
          { value: 'hamburg', label: 'Hamburg' },
          { value: 'munich', label: 'Munich' },
        ],
      },
      {
        value: 'turkey',
        label: 'Türkiye',
        children: [
          { value: 'istanbul', label: 'Istanbul' },
          { value: 'ankara', label: 'Ankara' },
        ],
      },
      { value: 'iceland', label: 'Iceland' },
    ],
  },
  {
    value: 'asia',
    label: 'Asia',
    children: [
      { value: 'tokyo', label: 'Tokyo' },
      { value: 'singapore', label: 'Singapore' },
    ],
  },
  { value: 'remote', label: 'Remote' },
];

function Basic() {
  const [value, setValue] = useState<string | undefined>();
  return (
    <div className="space-y-2">
      <Cascader options={LOCATIONS} value={value} onValueChange={setValue} />
      <p className="text-sm text-muted-foreground">Value: {value ?? 'none'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState<string | undefined>('tokyo');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Cascader options={LOCATIONS} value={value} onValueChange={setValue} variant="default" />
      <Cascader options={LOCATIONS} value={value} onValueChange={setValue} variant="pill" />
    </div>
  );
}

function States() {
  const [value, setValue] = useState<string | undefined>('berlin');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Cascader options={LOCATIONS} value={value} onValueChange={setValue} />
      <Cascader options={LOCATIONS} value="hamburg" onValueChange={() => undefined} disabled />
      <Cascader options={[]} onValueChange={() => undefined} labels={{ placeholder: 'No options' }} />
    </div>
  );
}

function SeparatorAndLabels() {
  const [value, setValue] = useState<string | undefined>('istanbul');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Cascader options={LOCATIONS} value={value} onValueChange={setValue} separator=" / " className="w-72" />
      <Cascader options={LOCATIONS} onValueChange={() => undefined} labels={{ placeholder: 'Choose an office' }} />
    </div>
  );
}

function CustomClassNames() {
  const [value, setValue] = useState<string | undefined>('munich');
  return (
    <Cascader
      options={LOCATIONS}
      value={value}
      onValueChange={setValue}
      classNames={{
        trigger: 'w-64 border-primary',
        popover: 'min-w-56',
        option: 'py-2',
        optionSelected: 'text-primary',
      }}
    />
  );
}

function InForm() {
  const [value, setValue] = useState<string | undefined>();
  return (
    <div className="max-w-xs space-y-1.5">
      <p className="text-sm font-medium">Office</p>
      <Cascader
        options={LOCATIONS}
        value={value}
        onValueChange={setValue}
        className="w-full"
        labels={{ placeholder: 'Select an office' }}
      />
      <p className="text-xs text-muted-foreground">Branches open as submenus; choosing a leaf commits it.</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Cascader',
  description: 'A hierarchical picker: branches open as submenus and choosing a leaf commits its value.',
  covers: ['Cascader'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Variants', description: '`default` and the compact `pill` for filter bars.', render: Variants },
    { name: 'States', description: 'A selected path that truncates, disabled, and no options.', render: States },
    { name: 'Separator and placeholder', render: SeparatorAndLabels },
    { name: 'Custom classNames', render: CustomClassNames },
    { name: 'In a form', render: InForm },
  ],
});
