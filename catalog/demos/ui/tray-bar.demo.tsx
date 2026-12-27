import { useState } from 'react';
import { Archive, ChevronDown, ChevronUp, Maximize2, Minus } from 'lucide-react';
import { Button, TrayBar, type TrayBarItem, type TrayBarPosition } from '@publikit/ui';
import { defineDemo } from '../../kit';

const ITEMS: TrayBarItem[] = [
  { id: 'brief', title: 'Spring campaign brief' },
  { id: 'export', title: 'Exporting report', status: 'busy' },
  { id: 'budget', title: 'Budget 2026' },
  { id: 'notes', title: 'Quarterly review notes for the regional finance team' },
];

const POSITIONS: TrayBarPosition[] = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'];

function useTray(initial: TrayBarItem[], initiallyOpen: boolean) {
  const [items, setItems] = useState(initial);
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const [restored, setRestored] = useState('none');
  return {
    restored,
    reset: () => setItems(initial),
    props: {
      items,
      isOpen,
      onToggleOpen: () => setIsOpen((value) => !value),
      onRestore: (id: string) => setRestored(items.find((item) => item.id === id)?.title ?? id),
      onRemove: (id: string) => setItems((current) => current.filter((item) => item.id !== id)),
      onClear: () => setItems([]),
    },
  };
}

function Open() {
  const tray = useTray(ITEMS, true);
  return (
    <div className="space-y-3 p-6">
      <p className="text-sm text-muted-foreground">
        Minimised windows collect in the tray. Restored: {tray.restored}. With no items the tray renders nothing.
      </p>
      <Button variant="outline" onClick={tray.reset}>
        Reset items
      </Button>
      <TrayBar {...tray.props} />
    </div>
  );
}

function Collapsed() {
  const tray = useTray(ITEMS, false);
  return (
    <div className="p-6 text-sm text-muted-foreground">
      Collapsed, the toggle carries a count badge.
      <TrayBar {...tray.props} />
    </div>
  );
}

function Positions() {
  const [isOpen, setIsOpen] = useState(false);
  const items = ITEMS.slice(0, 2);
  return (
    <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
      One tray per position. The bottom ones leave room for the bottom navigation below the `md` breakpoint.
      {POSITIONS.map((position) => (
        <TrayBar
          key={position}
          position={position}
          items={items}
          isOpen={isOpen}
          onToggleOpen={() => setIsOpen((value) => !value)}
          onRestore={() => undefined}
          onRemove={() => undefined}
          onClear={() => undefined}
          labels={{ expandTray: `Expand tray (${position})`, collapseTray: `Collapse tray (${position})` }}
        />
      ))}
    </div>
  );
}

function Features() {
  const tray = useTray(ITEMS, true);
  const collapsed = useTray(ITEMS, false);
  return (
    <div className="p-6 text-sm text-muted-foreground">
      Bottom right: at most two items, no busy dot, no bottom-navigation clearance. Bottom left: no count badge.
      <TrayBar {...tray.props} features={{ maxVisibleItems: 2, statusIndicator: false, clearBottomNavigation: false }} />
      <TrayBar {...collapsed.props} position="bottom-start" features={{ countBadge: false, clearBottomNavigation: false }} />
    </div>
  );
}

function Customized() {
  const tray = useTray(ITEMS.slice(0, 3), true);
  return (
    <div className="p-6 text-sm text-muted-foreground">
      Translated labels, replaced icons, slot classes and a custom item title.
      <TrayBar
        {...tray.props}
        position="bottom-center"
        labels={{
          unpinAll: 'Close all windows',
          open: 'Restore window',
          removeFromTray: 'Close window',
          collapseTray: 'Hide windows',
          expandTray: 'Show windows',
          busy: 'Working',
        }}
        slots={{
          collapseIcon: ChevronDown,
          expandIcon: ChevronUp,
          clearIcon: Archive,
          restoreIcon: Maximize2,
          removeIcon: Minus,
        }}
        classNames={{
          panel: 'rounded-xl',
          item: 'rounded-md',
          itemTitle: 'max-w-40',
          itemBusyIndicator: 'animate-pulse',
          toggleButton: 'rounded-md',
        }}
        renderItemTitle={(item) => (
          <span>
            <span className="text-muted-foreground">Doc · </span>
            {item.title}
          </span>
        )}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tray Bar',
  description: 'A dock of minimised items fixed to a corner of the viewport: restore one, remove one, or clear them all.',
  covers: ['TrayBar'],
  stories: [
    { name: 'Open', description: 'One busy item and one long title; the remove button of an item appears on hover.', fixed: true, height: 260, render: Open },
    { name: 'Collapsed', fixed: true, height: 200, render: Collapsed },
    { name: 'Positions', fixed: true, height: 320, render: Positions },
    { name: 'Features', fixed: true, height: 220, render: Features },
    { name: 'Labels, slots and classNames', fixed: true, height: 220, render: Customized },
  ],
});
