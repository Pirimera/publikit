import { useState } from 'react';
import { Input, StatCard } from '@publikit/ui';
import { ListView } from '@publikit/views';
import { defineDemo } from '../../kit';
import { records } from './records';

function FilteredSummary() {
  const [search, setSearch] = useState('');
  const matches = records.filter((row) => row.label.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <section aria-label="Results" className="grid gap-4">
      <label className="grid gap-2">
        Search records
        <Input value={search} onValueChange={setSearch} />
      </label>
      <StatCard label="Matching records" value={String(matches.length)} />
      <div className="h-64">
        <ListView
          items={matches}
          emptyMessage="No records found"
          renderItem={(row) => <div className="p-3">{row.label}</div>}
        />
      </div>
    </section>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/views',
  title: 'Filtered result summary',
  description: 'Keep a metric and a list synchronized with a single search value, including the empty state.',
  covers: ['ListView'],
  imports: [
    { entry: '@publikit/views', names: ['ListView'] },
    { entry: '@publikit/ui', names: ['Input', 'StatCard'] },
  ],
  stories: [{ name: 'Search and count', render: FilteredSummary }],
});
