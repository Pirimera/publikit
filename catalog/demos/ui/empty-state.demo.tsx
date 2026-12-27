import { FolderOpen, Plus, SearchX } from 'lucide-react';
import { Button, EmptyState } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return <EmptyState message="No documents yet." />;
}

function WithIconAndAction() {
  return (
    <EmptyState
      icon={<FolderOpen className="h-10 w-10 text-muted-foreground" aria-hidden />}
      message="This folder is empty."
      action={
        <Button>
          <Plus />
          New document
        </Button>
      }
    />
  );
}

function Heights() {
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <EmptyState message="Compact (h-32)" height="h-32" className="p-0" />
      <EmptyState message="Tall (h-80)" height="h-80" className="p-0" />
    </div>
  );
}

function LongMessage() {
  return (
    <div className="max-w-sm">
      <EmptyState
        icon={<SearchX className="h-8 w-8 text-muted-foreground" aria-hidden />}
        message={
          <>
            No results for <strong className="text-foreground">“quarterly budget review 2026”</strong>. Check the
            spelling, remove a filter, or search in all offices instead.
          </>
        }
        action={<Button variant="outline">Clear filters</Button>}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Empty State',
  description: 'The dashed placeholder for a view or list with nothing to show.',
  covers: ['EmptyState'],
  stories: [
    { name: 'Message only', render: Basic },
    { name: 'With icon and action', render: WithIconAndAction },
    { name: 'Heights', description: '`height` takes a height class; `className` replaces the outer padding.', render: Heights },
    { name: 'Long message in a narrow column', render: LongMessage },
  ],
});
