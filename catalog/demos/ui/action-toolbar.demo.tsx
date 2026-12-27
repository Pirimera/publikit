import { useState } from 'react';
import { Archive, Copy, ExternalLink, MoreHorizontal, Pencil, Share2, Trash2 } from 'lucide-react';
import { ActionToolbar, Button, ScrollArea, type ActionToolbarItem } from '@publikit/ui';
import { defineDemo } from '../../kit';

const noop = () => undefined;

const ITEMS: ActionToolbarItem[] = [
  { id: 'edit', label: 'Edit', icon: Pencil, onClick: noop },
  { id: 'duplicate', label: 'Duplicate', icon: Copy, onClick: noop },
  { id: 'share', label: 'Share', icon: Share2, onClick: noop },
  { id: 'delete', label: 'Delete', icon: Trash2, onClick: noop, variant: 'destructive' },
];

function Basic() {
  return <ActionToolbar items={ITEMS} />;
}

function States() {
  return (
    <ActionToolbar
      items={[
        { id: 'edit', label: 'Edit', icon: Pencil, onClick: noop },
        { id: 'archive', label: 'Archive', icon: Archive, onClick: noop, disabled: true },
        { id: 'no-handler', label: 'No handler', icon: Copy },
        { id: 'delete', label: 'Delete', icon: Trash2, onClick: noop, variant: 'destructive' },
      ]}
    />
  );
}

function Links() {
  return (
    <ActionToolbar
      items={[
        { id: 'open', label: 'Open', icon: ExternalLink, href: '#open' },
        { id: 'share', label: 'Share', icon: Share2, href: '#share', disabled: true },
        { id: 'edit', label: 'Edit', icon: Pencil, onClick: noop },
      ]}
    />
  );
}

function Trailing() {
  return (
    <ActionToolbar
      items={ITEMS.slice(0, 2)}
      trailing={
        <Button variant="ghost" size="icon-sm" aria-label="More actions">
          <MoreHorizontal />
        </Button>
      }
    />
  );
}

function DetailPane() {
  const [last, setLast] = useState('none');
  const items = ITEMS.map((item) => ({ ...item, onClick: () => setLast(item.label) }));
  return (
    <ScrollArea className="h-64 rounded-lg border border-border" contentClassName="p-4">
      <ActionToolbar items={items} className="sticky top-0 z-10 mb-4" />
      <h3 className="text-base font-semibold">Spring campaign brief</h3>
      <p className="mt-1 text-sm text-muted-foreground">Last action: {last}</p>
      {Array.from({ length: 8 }, (_, index) => (
        <p key={index} className="mt-3 text-sm text-muted-foreground">
          The host makes the toolbar sticky: it stays at the top of the pane while this text scrolls under it.
        </p>
      ))}
    </ScrollArea>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Action Toolbar',
  description: 'A sticky strip of icon-and-label actions for detail panes.',
  covers: ['ActionToolbar'],
  stories: [
    { name: 'Basic', render: Basic },
    {
      name: 'States',
      description: 'A disabled item, an item without a handler (rendered disabled), and a destructive item.',
      render: States,
    },
    { name: 'Links', description: 'Items with `href` render as links; one is disabled.', render: Links },
    { name: 'Trailing content', render: Trailing },
    { name: 'In a scrolling detail pane', render: DetailPane },
  ],
});
