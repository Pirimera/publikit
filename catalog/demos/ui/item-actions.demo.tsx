import { useState } from 'react';
import { Archive, Copy, Pencil, Share2, Star, Trash2 } from 'lucide-react';
import { ItemActions, type ItemAction } from '@publikit/ui';
import { defineDemo } from '../../kit';

interface Doc {
  id: string;
  title: string;
  locked: boolean;
  starred: boolean;
}

const DOC: Doc = { id: 'd1', title: 'Spring campaign brief', locked: false, starred: false };

const noop = () => undefined;

const ACTIONS: ItemAction<Doc>[] = [
  { id: 'edit', label: 'Edit', icon: Pencil, onAction: noop, shortcut: 'E' },
  { id: 'duplicate', label: 'Duplicate', icon: Copy, onAction: noop },
  { id: 'share', label: 'Share', icon: Share2, onAction: noop },
  { id: 'archive', label: 'Archive', icon: Archive, onAction: noop },
  { id: 'delete', label: 'Delete', icon: Trash2, onAction: noop, variant: 'destructive', shortcut: 'Del' },
];

const DISPLAY_MODES = ['inline', 'dropdown', 'both'] as const;
const SIZES = ['sm', 'md', 'lg'] as const;

function DisplayModes() {
  return (
    <div className="grid max-w-md grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      {DISPLAY_MODES.map((displayMode) => (
        <div key={displayMode} className="contents">
          <span className="text-muted-foreground">{displayMode}</span>
          <ItemActions
            item={DOC}
            actions={ACTIONS}
            labels={{ more: 'More actions' }}
            displayMode={displayMode} showOnHover={false} maxInlineActions={2}
          />
        </div>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {SIZES.map((size) => (
        <ItemActions
          key={size}
          item={DOC}
          actions={ACTIONS}
          labels={{ more: `More actions (${size})` }}
          displayMode="both" size={size} showOnHover={false} maxInlineActions={3}
        />
      ))}
    </div>
  );
}

function PerItemState() {
  const [doc, setDoc] = useState<Doc>({ ...DOC, locked: true });
  const actions: ItemAction<Doc>[] = [
    {
      id: 'star',
      label: doc.starred ? 'Remove star' : 'Add star',
      icon: Star,
      isToggle: true,
      isActive: (item) => item.starred,
      onAction: (item) => setDoc({ ...item, starred: !item.starred }),
    },
    { id: 'edit', label: 'Edit', icon: Pencil, onAction: noop, disabled: (item) => item.locked },
    { id: 'archive', label: 'Archive', icon: Archive, onAction: noop, visible: (item) => !item.locked },
    { id: 'delete', label: 'Delete', icon: Trash2, onAction: noop, variant: 'destructive', disabled: true },
  ];
  return (
    <div className="space-y-3">
      <ItemActions item={doc} actions={actions} showOnHover={false} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={doc.locked} onChange={(event) => setDoc({ ...doc, locked: event.target.checked })} />
        Locked (disables Edit, hides Archive)
      </label>
    </div>
  );
}

function ShowOnHover() {
  const [log, setLog] = useState('none');
  const actions = ACTIONS.map((action) => ({ ...action, onAction: (item: Doc) => setLog(`${action.label}: ${item.title}`) }));
  return (
    <div className="max-w-md space-y-3">
      {['Spring campaign brief', 'Press release draft', 'Budget 2026'].map((title) => (
        <div key={title} className="group flex items-center justify-between rounded-lg border border-border px-3 py-2">
          <span className="text-sm">{title}</span>
          <ItemActions
            item={{ ...DOC, id: title, title }}
            actions={actions}
            labels={{ more: `More actions for ${title}` }}
            displayMode="both" maxInlineActions={2}
          />
        </div>
      ))}
      <p className="text-sm text-muted-foreground">Last action: {log}</p>
    </div>
  );
}

function CustomIcon() {
  return (
    <ItemActions
      item={DOC}
      actions={[
        {
          id: 'status',
          label: 'Mark as done',
          iconElement: <span className="block h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />,
          onAction: noop,
        },
        { id: 'edit', label: 'Edit', icon: Pencil, onAction: noop },
      ]}
      showOnHover={false} className="rounded-md border border-border p-1"
    />
  );
}

function Empty() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      No visible actions renders nothing:
      <ItemActions item={DOC} actions={[{ id: 'edit', label: 'Edit', icon: Pencil, onAction: noop, visible: false }]} />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Item Actions',
  description: 'The action buttons of a card or row: inline icon buttons, an overflow menu, or both.',
  covers: ['ItemActions'],
  stories: [
    { name: 'Display modes', description: '`both` keeps `maxInlineActions` inline and moves the rest to the menu.', render: DisplayModes },
    { name: 'Sizes', render: Sizes },
    {
      name: 'Per-item state',
      description: 'A toggle action, and `disabled` / `visible` evaluated against the item.',
      render: PerItemState,
    },
    { name: 'Show on hover', description: 'The default: actions appear when the `group` row is hovered or focused.', render: ShowOnHover },
    { name: 'Custom icon element and container class', render: CustomIcon },
    { name: 'No visible actions', render: Empty },
  ],
});
