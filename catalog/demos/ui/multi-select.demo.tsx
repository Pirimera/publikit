import { useState } from 'react';
import { ChevronsUpDown, CircleX, FileText, Image, Minus, Video } from 'lucide-react';
import { MultiSelect, type MultiSelectOption } from '@publikit/ui';
import { defineDemo } from '../../kit';

const TOPICS = ['Politics', 'Economy', 'Culture', 'Sports', 'Technology', 'Science', 'Health', 'Travel', 'Weather', 'Opinion'];

const TYPES: MultiSelectOption[] = [
  { value: 'article', label: 'Article', icon: FileText },
  { value: 'photo', label: 'Photo gallery', icon: Image },
  { value: 'video', label: 'Video', icon: Video },
  { value: 'live', label: 'Live blog', icon: '🔴' },
  { value: 'podcast', label: 'Podcast (coming soon)', icon: '🎙️', disabled: true },
];

function Basic() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <div className="space-y-2">
      <MultiSelect options={TOPICS} value={value} onValueChange={setValue} labels={{ placeholder: 'Topics' }} />
      <p className="text-sm text-muted-foreground">Value: {value.length > 0 ? value.join(', ') : 'none'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState<string[]>(['Culture', 'Sports', 'Travel']);
  return (
    <div className="flex flex-wrap items-start gap-3">
      <MultiSelect options={TOPICS} value={value} onValueChange={setValue} variant="default" />
      <div className="w-72">
        <MultiSelect options={TOPICS} value={value} onValueChange={setValue} variant="pill" />
      </div>
    </div>
  );
}

function DisplayModes() {
  const [value, setValue] = useState<string[]>(['Politics', 'Economy', 'Culture', 'Science']);
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">badges</span>
      <div>
        <MultiSelect options={TOPICS} value={value} onValueChange={setValue} className="max-w-72" />
      </div>
      <span className="text-muted-foreground">badges, 1 visible</span>
      <div>
        <MultiSelect options={TOPICS} value={value} onValueChange={setValue} maxVisibleValues={1} />
      </div>
      <span className="text-muted-foreground">count</span>
      <div>
        <MultiSelect options={TOPICS} value={value} onValueChange={setValue} displayMode="count" />
      </div>
      <span className="text-muted-foreground">count, custom template</span>
      <div>
        <MultiSelect
          options={TOPICS}
          value={value}
          onValueChange={setValue}
          displayMode="count"
          labels={{ selectedCount: '{count} topics' }}
        />
      </div>
    </div>
  );
}

function BadgeTones() {
  const [value, setValue] = useState<string[]>(['article', 'video']);
  return (
    <div className="flex flex-wrap items-start gap-3">
      <MultiSelect options={TYPES} value={value} onValueChange={setValue} className="max-w-64" badgeTone="muted" />
      <MultiSelect options={TYPES} value={value} onValueChange={setValue} className="max-w-64" badgeTone="secondary" />
    </div>
  );
}

function OptionsAndConfig() {
  const [value, setValue] = useState<string[]>(['photo']);
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">icons, emoji, disabled option</span>
      <div>
        <MultiSelect options={TYPES} value={value} onValueChange={setValue} className="max-w-64" />
      </div>
      <span className="text-muted-foreground">no checkboxes</span>
      <div>
        <MultiSelect options={TYPES} value={value} onValueChange={setValue} className="max-w-64" showCheckboxes={false} />
      </div>
      <span className="text-muted-foreground">not clearable, closes on select</span>
      <div>
        <MultiSelect
          options={TYPES}
          value={value}
          onValueChange={setValue}
          className="max-w-64"
          clearable={false} closeOnSelect
        />
      </div>
    </div>
  );
}

function States() {
  const [value, setValue] = useState<string[]>(['International business and financial markets']);
  return (
    <div className="flex flex-wrap items-start gap-3">
      <MultiSelect options={TOPICS} value={['Economy']} onValueChange={() => undefined} disabled />
      <MultiSelect options={[]} value={[]} onValueChange={() => undefined} labels={{ placeholder: 'No options', empty: 'Nothing to choose from' }} />
      <MultiSelect
        options={['International business and financial markets', 'Local']}
        value={value}
        onValueChange={setValue}
      />
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState<string[]>(['Culture', 'Travel']);
  return (
    <MultiSelect
      options={TOPICS}
      value={value}
      onValueChange={setValue}
      labels={{
        placeholder: 'Filter by topic',
        clear: 'Clear topics',
        removeOption: 'Remove topic',
        empty: 'No topic matches',
      }}
      slots={{ badgeRemoveIcon: Minus, clearIcon: CircleX, chevronIcon: ChevronsUpDown }}
      classNames={{
        trigger: 'h-10 max-w-80 rounded-lg',
        badge: 'bg-primary/15 text-primary',
        overflowBadge: 'bg-primary/15 text-primary',
        optionSelected: 'bg-primary/10 text-primary',
        popover: 'rounded-lg',
      }}
    />
  );
}

function FilterBar() {
  const [topics, setTopics] = useState<string[]>(['Culture']);
  const [types, setTypes] = useState<string[]>([]);
  return (
    <div className="flex max-w-2xl flex-wrap items-center gap-2 rounded-full border border-border p-1.5">
      <div className="min-w-48 flex-1">
        <MultiSelect options={TOPICS} value={topics} onValueChange={setTopics} variant="pill" labels={{ placeholder: 'Topic' }} />
      </div>
      <div className="min-w-48 flex-1">
        <MultiSelect options={TYPES} value={types} onValueChange={setTypes} variant="pill" labels={{ placeholder: 'Content type' }} />
      </div>
    </div>
  );
}

const STATUS_DOTS: Record<string, string> = {
  draft: 'bg-slate-400',
  in_review: 'bg-amber-500',
  published: 'bg-emerald-500',
};

function IconAndCustomRows() {
  const [value, setValue] = useState<string[]>(['in_review']);
  return (
    <MultiSelect
      options={[
        { value: 'draft', label: 'Draft' },
        { value: 'in_review', label: 'In review' },
        { value: 'published', label: 'Published' },
      ]}
      value={value}
      onValueChange={setValue}
      variant="pill"
      displayMode="count"
      icon={ChevronsUpDown}
      renderOption={(option) => (
        <span className="flex items-center gap-2">
          <span aria-hidden className={`h-2 w-2 rounded-full ${STATUS_DOTS[option.value]}`} />
          {option.label}
        </span>
      )}
      labels={{ placeholder: 'Status' }}
      aria-label="Status"
      showCheckboxes
    />
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Multi Select',
  description: 'A combobox for several values: type to filter, pick from the list, remove from the trigger.',
  covers: ['MultiSelect'],
  stories: [
    { name: 'Basic', description: 'Options given as plain strings.', render: Basic },
    { name: 'Variants', description: '`default` and the full-width, wrapping `pill`.', render: Variants },
    { name: 'Display modes', render: DisplayModes },
    { name: 'Trigger icon and custom rows', description: '`icon` before the selection and `renderOption` for the row content (here a colour dot); rows are still named by their label.', render: IconAndCustomRows },
    { name: 'Badge tones', description: '`muted` and `secondary`.', render: BadgeTones },
    { name: 'Options and config', render: OptionsAndConfig },
    { name: 'States', description: 'Disabled, no options, and a selected label too long for the trigger.', render: States },
    { name: 'Labels, slots and classNames', render: Customized },
    { name: 'In a filter bar', render: FilterBar },
  ],
});
