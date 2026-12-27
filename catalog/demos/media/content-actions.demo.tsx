import { useState } from 'react';
import { ListTodo, MessageSquare } from 'lucide-react';
import { ContentActions } from '@publikit/media';
import { defineDemo } from '../../kit';

function useLog() {
  const [last, setLast] = useState('nothing yet');
  return { last, log: (name: string) => () => setLast(name) };
}

function AllActions() {
  const { last, log } = useLog();
  return (
    <div className="space-y-3">
      <ContentActions
        onCreate={log('create')}
        onEdit={log('edit')}
        onMarkUsed={log('mark used')}
        onFlag={log('flag')}
        onBookmark={log('save')}
        extraActions={[
          { id: 'task', icon: ListTodo, label: 'Task', onClick: log('task') },
          { id: 'discuss', icon: MessageSquare, label: 'Discuss', onClick: log('discuss') },
        ]}
        onDelete={log('delete')}
        externalUrl="#source"
      />
      <p className="text-xs text-muted-foreground" aria-live="polite">Last action: {last}</p>
    </div>
  );
}

function Few() {
  const { last, log } = useLog();
  return (
    <div className="space-y-3">
      <ContentActions onEdit={log('edit')} onBookmark={log('save')} onDelete={log('delete')} />
      <p className="text-xs text-muted-foreground" aria-live="polite">Last action: {last}</p>
    </div>
  );
}

function LinkOnly() {
  return <ContentActions externalUrl="#source" />;
}

function Translated() {
  return (
    <ContentActions
      onCreate={() => undefined}
      onEdit={() => undefined}
      onBookmark={() => undefined}
      onDelete={() => undefined}
      externalUrl="#source"
      labels={{ create: 'Oluştur', edit: 'Düzenle', save: 'Kaydet', delete: 'Sil', source: 'Kaynak' }}
    />
  );
}

function None() {
  return (
    <div className="text-sm text-muted-foreground">
      <ContentActions />
      No handler and no URL.
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Content Actions',
  description: 'The action toolbar of a content detail panel. A built-in action shows when its handler is passed, `extraActions` adds the host’s own before delete, and `externalUrl` adds a link to the source.',
  covers: ['ContentActions'],
  stories: [
    { name: 'Every action', description: 'All built-in actions, with two host actions in `extraActions`.', render: AllActions },
    { name: 'A few actions', render: Few },
    { name: 'Source link only', render: LinkOnly },
    { name: 'Translated labels', render: Translated },
    { name: 'No actions', render: None },
  ],
});
