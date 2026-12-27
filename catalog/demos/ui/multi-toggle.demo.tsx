import { useState } from 'react';
import { FileText, Image, LayoutGrid, List, Rows3, Video } from 'lucide-react';
import { MultiToggle, type MultiToggleOption } from '@publikit/ui';
import { defineDemo } from '../../kit';

const TYPES: MultiToggleOption[] = [
  { value: 'article', label: 'Articles', icon: FileText, badge: 24 },
  { value: 'photo', label: 'Photos', icon: Image, badge: 8 },
  { value: 'video', label: 'Videos', icon: Video },
  { value: 'live', label: 'Live', icon: '🔴', badge: 2 },
  { value: 'archived', label: 'Archived', disabled: true },
];

const VIEWS: MultiToggleOption[] = [
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
  { value: 'table', label: 'Table', icon: Rows3 },
];

const PRIORITIES: MultiToggleOption[] = [
  { value: 'low', label: 'Low', color: { background: '#2563eb', text: '#ffffff', hoverBackground: 'rgb(37 99 235 / 0.25)' } },
  { value: 'medium', label: 'Medium', color: { background: '#d97706', text: '#ffffff', border: '#b45309' } },
  { value: 'high', label: 'High', badge: 3, color: { background: '#dc2626' } },
  { value: 'text-only', label: 'Text colour only', color: { text: 'color-mix(in oklch, #16a34a 70%, var(--color-foreground))' } },
];

function toArray(value: string | string[]): string[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

function Multiple() {
  const [value, setValue] = useState<string[]>(['article', 'live']);
  return (
    <div className="space-y-2">
      <MultiToggle options={TYPES} value={value} onValueChange={(next) => setValue(toArray(next))} aria-label="Content types" />
      <p className="text-sm text-muted-foreground">Value: {value.join(', ') || 'none'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState<string[]>(['photo']);
  return (
    <div className="space-y-3">
      <MultiToggle options={TYPES} value={value} onValueChange={(next) => setValue(toArray(next))} variant="pill" aria-label="Content types (pill)" />
      <MultiToggle options={TYPES} value={value} onValueChange={(next) => setValue(toArray(next))} variant="plain" aria-label="Content types (plain)" />
    </div>
  );
}

function Single() {
  const [view, setView] = useState('grid');
  const [optional, setOptional] = useState('list');
  return (
    <div className="grid max-w-xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">always one ({view})</span>
      <MultiToggle
        options={VIEWS}
        value={view}
        onValueChange={(next) => setView(String(next))}
        selectionMode="single" allowDeselect={false}
        variant="plain"
        aria-label="View"
      />
      <span className="text-muted-foreground">deselectable ({optional})</span>
      <MultiToggle
        options={VIEWS}
        value={optional}
        onValueChange={(next) => setOptional(String(next))}
        selectionMode="single" emptyValue="none"
        aria-label="Optional view"
      />
    </div>
  );
}

function Colors() {
  const [value, setValue] = useState<string[]>(['low', 'high']);
  return <MultiToggle options={PRIORITIES} value={value} onValueChange={(next) => setValue(toArray(next))} aria-label="Priority" />;
}

function Overflow() {
  const [value, setValue] = useState<string[]>([]);
  const options: MultiToggleOption[] = ['Politics', 'Economy', 'Culture', 'Sports', 'Technology', 'Science', 'Health', 'Travel'].map(
    (label) => ({ value: label, label }),
  );
  return (
    <div className="space-y-3">
      <div className="w-72 rounded-md border border-dashed border-border p-2">
        <MultiToggle options={options} value={value} onValueChange={(next) => setValue(toArray(next))} aria-label="Topics, one row" />
      </div>
      <div className="w-72 rounded-md border border-dashed border-border p-2">
        <MultiToggle
          options={options}
          value={value}
          onValueChange={(next) => setValue(toArray(next))}
          className="flex-wrap"
          aria-label="Topics, wrapping"
        />
      </div>
    </div>
  );
}

function CustomClassNames() {
  const [value, setValue] = useState<string[]>(['article']);
  return (
    <MultiToggle
      options={TYPES}
      value={value}
      onValueChange={(next) => setValue(toArray(next))}
      aria-label="Content types"
      classNames={{
        root: 'gap-0.5 rounded-lg bg-muted p-1',
        item: 'rounded-md border-transparent',
        itemActive: 'shadow-sm',
        itemInactive: 'text-muted-foreground',
        iconActive: 'scale-110',
        label: 'uppercase tracking-wide',
        badgeInactive: 'bg-background',
      }}
    />
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Multi Toggle',
  description: 'A group of toggles for filters and view switches: one tab stop, arrow keys between options.',
  covers: ['MultiToggle'],
  stories: [
    { name: 'Multiple selection', description: 'Icons, an emoji icon, badges and a disabled option.', render: Multiple },
    { name: 'Variants', description: '`pill` and `plain`.', render: Variants },
    { name: 'Single selection', description: 'With and without `allowDeselect`; `emptyValue` is reported on deselect.', render: Single },
    { name: 'Option colors', render: Colors },
    { name: 'Overflow', description: 'The row does not wrap by default; `className` can make it wrap.', render: Overflow },
    { name: 'Custom classNames', render: CustomClassNames },
  ],
});
