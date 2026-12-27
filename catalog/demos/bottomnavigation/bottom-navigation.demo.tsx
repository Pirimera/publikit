import { useState, type ReactNode } from 'react';
import {
  CalendarDays,
  CheckSquare,
  FileText,
  Home,
  Inbox,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Avatar, AvatarFallback, Button, type RoutingAdapter } from '@publikit/ui';
import {
  BottomNavigation,
  type BottomNavigationIcon,
  type BottomNavigationItem,
} from '@publikit/bottomnavigation';
import { defineDemo, useStoryRouting } from '../../kit';

const ITEMS: BottomNavigationItem[] = [
  { id: 'home', name: 'Home', href: '/', icon: Home, badge: null },
  { id: 'inbox', name: 'Inbox', href: '/inbox', icon: Inbox, badge: 4 },
  { id: 'tasks', name: 'Tasks', href: '/tasks', icon: CheckSquare, badge: null },
  { id: 'chat', name: 'Chat', href: '/chat', icon: MessageSquare, badge: 128 },
  { id: 'calendar', name: 'Calendar', href: '/calendar', icon: CalendarDays, badge: null },
];

const MANY_ITEMS: BottomNavigationItem[] = [
  ...ITEMS,
  { id: 'docs', name: 'Documents', href: '/docs', icon: FileText, badge: null, pinned: true },
  { id: 'people', name: 'People', href: '/people', icon: Users, badge: 'dot' },
  { id: 'settings', name: 'Settings', href: '/settings', icon: Settings, badge: null },
];


/** Lucide draws outlines; filling the same shape stands in for a filled icon set. */
function filled(Icon: LucideIcon): BottomNavigationIcon {
  function FilledIcon({ className }: { className?: string }) {
    return <Icon className={className} fill="currentColor" fillOpacity={0.2} />;
  }
  return FilledIcon;
}

const FILLED_ITEMS: BottomNavigationItem[] = ITEMS.map((item, index) => ({
  ...item,
  activeIcon: filled([Home, Inbox, CheckSquare, MessageSquare, CalendarDays][index]),
}));

function Screen({ children }: { children: (routing: RoutingAdapter) => ReactNode }) {
  const { path, routing } = useStoryRouting('/');
  return (
    <>
      <div className="p-6 text-sm text-muted-foreground">Current path: {path}</div>
      {children(routing)}
    </>
  );
}

function Default() {
  return <Screen>{(routing) => <BottomNavigation config={{ items: ITEMS }} adapters={{ routing }} />}</Screen>;
}

function MoreOverflow() {
  return (
    <Screen>
      {(routing) => (
        <BottomNavigation
          config={{ items: MANY_ITEMS }}
          adapters={{ routing }}
          labels={{ navigation: 'Main' }}
          trailing={
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">MK</AvatarFallback>
            </Avatar>
          }
        />
      )}
    </Screen>
  );
}

function Floating() {
  return (
    <Screen>
      {(routing) => (
        <BottomNavigation
          config={{ items: MANY_ITEMS.map((item, index) => (index < 5 ? FILLED_ITEMS[index] : item)) }}
          variant="floating"
          adapters={{ routing }}
        />
      )}
    </Screen>
  );
}

function ScrollOverflow() {
  return (
    <Screen>
      {(routing) => (
        <BottomNavigation config={{ items: MANY_ITEMS }} adapters={{ routing }} features={{ overflow: 'scroll' }} />
      )}
    </Screen>
  );
}

function Reselect() {
  const [count, setCount] = useState(0);
  return (
    <Screen>
      {(routing) => (
        <>
          <div className="px-6 text-sm text-muted-foreground">Reselected {count} {count === 1 ? 'time' : 'times'}</div>
          <BottomNavigation
            config={{ items: ITEMS }}
            adapters={{ routing }}
            onReselect={() => setCount((value) => value + 1)}
          />
        </>
      )}
    </Screen>
  );
}

function BadgeCallback() {
  return (
    <Screen>
      {(routing) => (
        <BottomNavigation
          config={{
            items: ITEMS.map((item) => (item.id === 'calendar' ? { ...item, visible: false } : item)),
            getItemBadge: (item) => (item.id === 'tasks' ? 7 : item.id === 'chat' ? 'dot' : null),
          }}
          adapters={{ routing }}
        />
      )}
    </Screen>
  );
}

function WithoutLink() {
  const [path, setPath] = useState('/inbox');
  return (
    <>
      <div className="flex flex-wrap items-center gap-1 p-3 text-sm text-muted-foreground">
        Active path:
        {ITEMS.map((item) => (
          <Button key={item.id} type="button" variant="link" size="xs" onClick={() => setPath(item.href)}>
            {item.href}
          </Button>
        ))}
      </div>
      <BottomNavigation config={{ items: ITEMS }} adapters={{ routing: { isActive: (href) => href === path, onNavigate: setPath } }} />
    </>
  );
}

function CustomClassNames() {
  return (
    <Screen>
      {(routing) => (
        <BottomNavigation
          config={{ items: ITEMS }}
          adapters={{ routing }}
          classNames={{
            root: 'md:block',
            content: 'mx-auto max-w-xl',
            itemActive: 'bg-primary text-primary-foreground',
            itemLabel: 'font-semibold',
          }}
        />
      )}
    </Screen>
  );
}

export default defineDemo({
  entry: '@publikit/bottomnavigation',
  title: 'Bottom Navigation',
  description:
    'The mobile navigation bar, fixed to the bottom of the viewport. It is hidden from the `md` breakpoint up; the documentation keeps it visible so that every story shows on a wide screen.',
  covers: ['BottomNavigation'],
  stories: [
    { name: 'Default', description: 'Up to five items fill the bar, driven by a routing adapter with `renderLink`.', fixed: true, height: 200, render: Default },
    {
      name: 'More drawer, pinned item and trailing',
      description:
        'Up to four destinations and More fit beside the avatar. On narrower screens more items move into the drawer. Pinned Documents has priority. More shows a dot because People has one. The avatar uses the trailing slot.',
      fixed: true,
      height: 420,
      render: MoreOverflow,
    },
    {
      name: 'Floating with active icons',
      description:
        '`variant="floating"`: an inset, rounded bar above the edge (`--bottom-navigation-floating-gap`, and `--bottom-navigation-inset` grows to clear it). The active item swaps to its `activeIcon`.',
      fixed: true,
      height: 420,
      render: Floating,
    },
    {
      name: 'Scroll overflow',
      description: '`overflow: "scroll"` keeps every item in one horizontally scrolling row with scroll snap.',
      fixed: true,
      height: 200,
      render: ScrollOverflow,
    },
    {
      name: 'Badge callback, dot and hidden item',
      description: '`getItemBadge` replaces the item badges (a count on Tasks, a dot on Chat); Calendar is `visible: false`.',
      fixed: true,
      height: 200,
      render: BadgeCallback,
    },
    {
      name: 'Reselect',
      description: 'Tapping the item of the current page again calls `onReselect` (scroll to top, reset a list).',
      fixed: true,
      height: 200,
      render: Reselect,
    },
    {
      name: 'Without a link renderer',
      description: 'Without `renderLink` the items are buttons: `isActive` marks the current one and `onNavigate` moves to the clicked one.',
      fixed: true,
      height: 280,
      render: WithoutLink,
    },
    {
      name: 'Custom classNames',
      description: 'Slot overrides; `root` also keeps the bar visible on wide viewports.',
      fixed: true,
      height: 200,
      render: CustomClassNames,
    },
  ],
});
