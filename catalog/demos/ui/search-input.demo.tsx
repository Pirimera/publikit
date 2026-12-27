import { useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { SearchInput } from '@publikit/ui';
import { defineDemo } from '../../kit';

const PEOPLE = ['Maya Keller', 'Jonas Weber', 'Aylin Demir', 'Omar Haddad', 'Sofia Rossi', 'Kenji Tanaka'];

function Basic() {
  const [value, setValue] = useState('');
  return (
    <div className="max-w-xs space-y-2">
      <SearchInput value={value} onValueChange={setValue} />
      <p className="text-sm text-muted-foreground">Value: {value || 'empty'}</p>
    </div>
  );
}

function Variants() {
  const [value, setValue] = useState('budget');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput value={value} onValueChange={setValue} variant="default" className="w-56" />
      <SearchInput value={value} onValueChange={setValue} variant="pill" className="w-56" />
    </div>
  );
}

function States() {
  const [value, setValue] = useState('A very long search query that does not fit in the field');
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput value="" onValueChange={() => undefined} disabled className="w-48" labels={{ placeholder: 'Disabled, empty' }} />
      <SearchInput value="Disabled with value" onValueChange={() => undefined} disabled className="w-48" />
      <SearchInput value={value} onValueChange={setValue} className="w-48" />
    </div>
  );
}

function Debounced() {
  const [value, setValue] = useState('');
  const [reports, setReports] = useState(0);
  return (
    <div className="max-w-xs space-y-2">
      <SearchInput
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setReports((count) => count + 1);
        }}
        debounceMs={500}
        labels={{ placeholder: 'Reports 500 ms after you stop typing' }}
      />
      <p className="text-sm text-muted-foreground">
        Reported value: {value || 'empty'} ({reports} reports). Clearing reports at once.
      </p>
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState('status:open');
  return (
    <SearchInput
      value={value}
      onValueChange={setValue}
      labels={{ placeholder: 'Filter tasks', clear: 'Clear filter' }}
      slots={{ icon: Filter }}
      classNames={{
        root: 'w-72',
        icon: 'text-primary',
        input: 'h-10 rounded-lg font-mono',
        clear: 'rounded-full bg-muted',
      }}
    />
  );
}

function FilteredList() {
  const [query, setQuery] = useState('');
  const matches = useMemo(
    () => PEOPLE.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );
  return (
    <div className="max-w-xs space-y-2">
      <SearchInput value={query} onValueChange={setQuery} labels={{ placeholder: 'Search people' }} />
      {matches.length > 0 ? (
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {matches.map((name) => (
            <li key={name} className="px-3 py-2">
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
          Nobody matches “{query}”.
        </p>
      )}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Search Input',
  description: 'A search field with a leading icon, a clear button and optional debounced change reporting.',
  covers: ['SearchInput'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Variants', description: '`default` and the compact `pill` for filter bars.', render: Variants },
    { name: 'States', description: 'Disabled (empty and with a value) and a value longer than the field.', render: States },
    { name: 'Debounced', render: Debounced },
    { name: 'Labels, slots and classNames', render: Customized },
    { name: 'Filtering a list', render: FilteredList },
  ],
});
