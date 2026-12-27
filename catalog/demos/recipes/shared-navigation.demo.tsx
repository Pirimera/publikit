import {
  CalendarDays,
  CheckSquare,
  FileText,
  Home,
  Inbox,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';
import { deriveNavLists } from '@publikit/ui';
import { BottomNavigation, type BottomNavigationItem } from '@publikit/bottomnavigation';
import { NavigationRail } from '@publikit/navigationrail';
import { defineDemo, useStoryRouting } from '../../kit';

const ITEMS: BottomNavigationItem[] = [
  { id: 'home', name: 'Home', href: '/', icon: Home, pinned: true },
  { id: 'inbox', name: 'Inbox', href: '/inbox', icon: Inbox, badge: 4, pinned: true },
  { id: 'tasks', name: 'Tasks', href: '/tasks', icon: CheckSquare, pinned: true },
  { id: 'chat', name: 'Chat', href: '/chat', icon: MessageSquare, badge: 2, pinned: true },
  { id: 'calendar', name: 'Calendar', href: '/calendar', icon: CalendarDays },
  { id: 'docs', name: 'Documents', href: '/docs', icon: FileText, pinned: true },
  { id: 'people', name: 'People', href: '/people', icon: Users, badge: 'dot' },
  { id: 'settings', name: 'Settings', href: '/settings', icon: Settings },
];

function names(items: readonly { name: string }[]): string {
  return items.map((item) => item.name).join(', ');
}

function Split({ title, displayed, more }: { title: string; displayed: string; more: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-sm font-medium">{title}</h2>
      <p className="text-sm text-muted-foreground">Shown: {displayed}</p>
      <p className="text-sm text-muted-foreground">More: {more}</p>
    </div>
  );
}

function SharedNavigation() {
  const { path, routing } = useStoryRouting('/');
  // The rail keeps every pin up to `maxDisplayedItems`. The bar's five slots include More, so the list cap is 4 and pins are capped.
  const rail = deriveNavLists(ITEMS, 5);
  const bar = deriveNavLists(ITEMS, 4, { capPinned: true });

  return (
    <div className="flex h-full">
      <NavigationRail config={{ items: ITEMS }} adapters={{ routing }} maxDisplayedItems={5} scrollPositionKey="publikit-example-recipe-rail" />
      <div className="min-w-0 flex-1 space-y-4 p-6 pb-24 md:pb-6">
        <p className="text-sm text-muted-foreground">Current path: {path}</p>
        <Split title="Rail · five pins stay" displayed={names(rail.displayedItems)} more={names(rail.moreItems)} />
        <Split title="Bar · four slots, pins capped" displayed={names(bar.displayedItems)} more={names(bar.moreItems)} />
        <p className="max-w-prose text-sm text-muted-foreground">
          One item list feeds both. The rail keeps every pin, so Documents stays up and Calendar overflows. The bar has five slots and More takes one, so pins cap at four and Documents moves into More. Narrow the frame to see the bar; the rail shows from the `md` breakpoint up.
        </p>
      </div>
      <BottomNavigation config={{ items: ITEMS }} adapters={{ routing }} />
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/navigationrail',
  title: 'Shared navigation',
  description:
    'The rail and the bottom bar read one item list. `deriveNavLists` is the shared split: the rail keeps every pin, the bar caps pins at its slot count.',
  covers: ['NavigationRail'],
  imports: [
    { entry: '@publikit/ui', names: ['deriveNavLists'] },
    { entry: '@publikit/navigationrail', names: ['NavigationRail'] },
    { entry: '@publikit/bottomnavigation', names: ['BottomNavigation'] },
  ],
  stories: [
    {
      name: 'One list, two bars',
      description: 'Five pins. The rail shows all of them. The bar keeps four and puts Documents in More.',
      render: SharedNavigation,
      fixed: true,
      height: 640,
    },
  ],
});
