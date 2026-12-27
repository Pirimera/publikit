import { useState } from 'react';
import { CheckSquare, Home, Inbox, MessageSquare } from 'lucide-react';
import {
  NavItem,
  type NavItemClassNames,
  type NavItemData,
} from '@publikit/ui';
import { defineDemo, useStoryRouting } from '../../kit';

const ITEMS: Array<NavItemData & { badge: number | null }> = [
  { name: 'Home', href: '/', icon: Home, badge: null },
  { name: 'Inbox', href: '/inbox', icon: Inbox, badge: 4 },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare, badge: null },
  { name: 'Chat and calls', href: '/chat', icon: MessageSquare, badge: 128 },
];

const RAIL_CLASS_NAMES: NavItemClassNames = {
  item: 'relative flex h-auto w-full items-center justify-start gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
  itemActive: 'bg-primary/10 text-primary',
  itemInactive: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  itemIconWrapper: 'relative flex items-center justify-center',
  itemIcon: 'h-4 w-4',
  itemLabel: 'truncate',
  itemBadge: 'absolute -end-2 -top-2',
};


const BAR_CLASS_NAMES: NavItemClassNames = {
  ...RAIL_CLASS_NAMES,
  item: 'relative flex h-auto min-w-16 flex-col gap-1 rounded-lg px-2 py-1 text-xs',
  itemLabel: 'max-w-20 truncate',
};

function Unstyled() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <NavItem item={ITEMS[0]} badge={null} />
      <NavItem item={ITEMS[1]} badge={4} />
    </div>
  );
}

function BottomBarClasses() {
  const [path, setPath] = useState('/inbox');
  return (
    <div className="flex w-fit items-center gap-1 rounded-xl border border-border p-2">
      {ITEMS.map((item) => (
        <NavItem
          key={item.href}
          item={item}
          badge={item.badge}
          routingAdapter={{ isActive: (href) => href === path }}
          onClick={() => setPath(item.href)}
          classNames={BAR_CLASS_NAMES}
          scrollable
        />
      ))}
    </div>
  );
}

function RailWithLinks() {
  const { path, routing } = useStoryRouting('/');
  return (
    <div className="space-y-3">
      <nav aria-label="Rail" className="flex w-52 flex-col gap-1 rounded-xl border border-border p-2">
        {ITEMS.map((item) => (
          <NavItem key={item.href} item={item} badge={item.badge} routingAdapter={routing} classNames={RAIL_CLASS_NAMES} />
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">Current path: {path}</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Nav Item Button',
  description:
    'The navigation item shared by the rail and the bottom bar. It carries no look of its own: every slot is styled through `classNames`.',
  covers: ['NavItem'],
  stories: [
    { name: 'Without classNames', description: 'As it renders with no slot classes.', render: Unstyled },
    {
      name: 'Bottom bar classes',
      description: 'A compact vertical layout for each button. The routing adapter supplies `isActive`.',
      render: BottomBarClasses,
    },
    { name: 'Rail with links', description: 'Custom slot classes and a local routing adapter with `renderLink`.', render: RailWithLinks },
  ],
});
