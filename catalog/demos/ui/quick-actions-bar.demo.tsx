import { CalendarPlus, FilePlus, ImagePlus, ListPlus, MessageSquarePlus, UserPlus } from 'lucide-react';
import { QuickActionsBar, type QuickActionsBarItem, type QuickActionsBarLinkRenderer } from '@publikit/ui';
import { defineDemo } from '../../kit';

const ACTIONS: QuickActionsBarItem[] = [
  { id: 'doc', label: 'New document', href: '#new-document', icon: FilePlus, highlighted: true },
  { id: 'task', label: 'New task', href: '#new-task', icon: ListPlus },
  { id: 'event', label: 'New event', href: '#new-event', icon: CalendarPlus },
  { id: 'message', label: 'New message', href: '#new-message', icon: MessageSquarePlus },
  { id: 'upload', label: 'Upload media', href: '#upload', icon: ImagePlus, disabled: true },
];

/** A stand-in for a router link: a plain anchor. */
const renderLink: QuickActionsBarLinkRenderer = ({ href, className, children, ariaLabel }) => (
  <a href={href} className={className} aria-label={ariaLabel}>
    {children}
  </a>
);

function Desktop() {
  return <QuickActionsBar actions={ACTIONS} renderLink={renderLink} />;
}

function Mobile() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <QuickActionsBar actions={ACTIONS} renderLink={renderLink} isMobile />
      One trigger opens the actions as a menu.
    </div>
  );
}

function Customized() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <QuickActionsBar
        actions={[
          ...ACTIONS.slice(0, 3),
          { id: 'invite', label: 'Invite a colleague', href: '#invite', icon: UserPlus, iconClassName: 'text-primary', itemClassName: 'rounded-full' },
        ]}
        renderLink={renderLink}
        classNames={{
          root: 'rounded-full border border-border p-1',
          desktopButton: 'rounded-full',
          desktopIcon: 'h-5 w-5',
          tooltip: 'font-medium',
        }}
      />
      <QuickActionsBar
        actions={ACTIONS}
        renderLink={renderLink}
        isMobile
        labels={{ label: 'Create' }}
        classNames={{
          mobileTrigger: 'rounded-full bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground',
          mobileContent: 'w-64',
          mobileItemLabel: 'font-medium',
        }}
      />
    </div>
  );
}

function InHeader() {
  return (
    <header className="flex max-w-2xl items-center justify-between rounded-lg border border-border px-4 py-2">
      <span className="text-sm font-semibold">Harbour Media</span>
      <QuickActionsBar actions={ACTIONS.slice(0, 4)} renderLink={renderLink} />
    </header>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Quick Actions Bar',
  description: 'Shortcut links for a header: a row of icon buttons with tooltips, or one menu on mobile.',
  covers: ['QuickActionsBar'],
  stories: [
    { name: 'Desktop', description: 'One highlighted and one disabled action.', render: Desktop },
    { name: 'Mobile', render: Mobile },
    { name: 'Labels and classNames', render: Customized },
    { name: 'In a header', render: InHeader },
  ],
});
