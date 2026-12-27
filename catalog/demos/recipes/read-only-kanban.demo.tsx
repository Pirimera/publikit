import { KanbanBoardView } from '@publikit/views';
import { defineDemo } from '../../kit';
import { records } from './records';

const columns = [
  { id: 'queued', label: 'Queued' },
  { id: 'ready', label: 'Ready' },
];

function ReadOnlyKanban() {
  return (
    <div className="h-80">
      <KanbanBoardView
        items={records}
        columns={columns}
        getItemColumnId={(row) => row.stage}
        getItemLabel={(row) => row.label}
        renderItem={(row) => (
          <article aria-label={row.label} className="rounded-md border bg-card p-3">
            {row.label}
          </article>
        )}
      />
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/views',
  title: 'Read-only Kanban',
  description: 'Display work by stage without granting move or create actions.',
  covers: ['KanbanBoardView'],
  stories: [{ name: 'Locked board', render: ReadOnlyKanban }],
});
