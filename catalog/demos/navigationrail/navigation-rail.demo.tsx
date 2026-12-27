import { useState } from 'react';
import { ChevronsDown, ChevronsUp, Grip, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { Avatar, AvatarFallback } from '@publikit/ui';
import { NavigationRail, type NavigationRailActionError } from '@publikit/navigationrail';
import { defineDemo, usePreviewEnv } from '../../kit';
import { DemoRouter, Page } from './router';
import { useDemoRouting } from './route-context';
import { ITEMS, RAIL_LABELS, useRailConfig } from './sample';

const ALL_PINNED = ITEMS.map((item) => ({ ...item, visible: true as const, pinned: true as const }));

function Layout({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full min-w-0">{children}</div>;
}

function AppRail() {
  const routing = useDemoRouting();
  const { locale } = usePreviewEnv();
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={config}
        adapters={{ routing }}
        labels={RAIL_LABELS[locale]}
        scrollPositionKey="publikit-example-rail"
        footer={
          <Avatar className="mt-2 h-8 w-8">
            <AvatarFallback>DW</AvatarFallback>
          </Avatar>
        }
      />
      <Page>
        <p>
          Three apps are pinned; the rail fills up to five and puts the rest behind the More button. On fine-pointer
          devices, hover or focus the rail to reveal the pencil (always visible on touch). It opens the customization
          list (reorder, pin, hide, reset).
        </p>
        <p>The rail is a desktop pattern: below the `md` breakpoint it hides itself.</p>
      </Page>
    </Layout>
  );
}

function AppRailShell() {
  return (
    <DemoRouter initialPath="/inbox">
      <AppRail />
    </DemoRouter>
  );
}

function Scrolling() {
  const routing = useDemoRouting();
  const config = useRailConfig(ALL_PINNED);
  return (
    <Layout>
      <NavigationRail config={config} adapters={{ routing }} scrollPositionKey="publikit-example-rail-scroll" />
      <Page>
        <p>
          More pinned apps than `maxDisplayedItems`: every pinned app stays in the rail, the list scrolls and the
          arrows at both ends appear when there is more in that direction.
        </p>
      </Page>
    </Layout>
  );
}

function ScrollingShell() {
  return (
    <DemoRouter>
      <Scrolling />
    </DemoRouter>
  );
}

function Reduced() {
  const routing = useDemoRouting();
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={{ items: config.items }}
        adapters={{ routing }}
        maxDisplayedItems={4}
        features={{ scrollButtons: false, overflow: false }}
        scrollPositionKey="publikit-example-rail-reduced"
      />
      <Page>
        <p>`maxDisplayedItems` is 4; scroll buttons and overflow are off, and `customization` is omitted so the pencil is gone.</p>
      </Page>
    </Layout>
  );
}

function ReducedShell() {
  return (
    <DemoRouter initialPath="/tasks">
      <Reduced />
    </DemoRouter>
  );
}

function CustomIcons() {
  const routing = useDemoRouting();
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={{ ...config, getItemBadge: (item) => (item.id === 'tasks' ? 99 : item.id === 'chat' ? 1 : null) }}
        adapters={{ routing }}
        slots={{
          scrollUpIcon: ChevronsUp,
          scrollDownIcon: ChevronsDown,
          moreIcon: LayoutGrid,
          customizeIcon: SlidersHorizontal,
          gripIcon: Grip,
        }}
        classNames={{ itemActive: 'bg-secondary/15 text-foreground', customizeButtonHidden: 'opacity-100' }}
        scrollPositionKey="publikit-example-rail-custom"
      />
      <Page>
        <p>
          `slots` replaces the icons, `classNames` restyles slots (a different active colour, the customize button
          always visible) and `getItemBadge` computes the badges.
        </p>
      </Page>
    </Layout>
  );
}

function CustomIconsShell() {
  return (
    <DemoRouter initialPath="/calendar">
      <CustomIcons />
    </DemoRouter>
  );
}

function ButtonsRail() {
  const routing = useDemoRouting({ withLinks: false });
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={config}
        adapters={{ routing }}
        scrollPositionKey="publikit-example-rail-buttons"
      />
      <Page>
        <p>
          Without `renderLink` in the routing adapter the items are buttons: `isActive` marks the current one and
          `onNavigate` moves to the clicked one.
        </p>
      </Page>
    </Layout>
  );
}

function ButtonsShell() {
  return (
    <DemoRouter initialPath="/tasks">
      <ButtonsRail />
    </DemoRouter>
  );
}

function FailingActions() {
  const routing = useDemoRouting();
  const config = useRailConfig();
  const [errors, setErrors] = useState<NavigationRailActionError[]>([]);
  const fail = () => Promise.reject(new Error('Could not save'));
  return (
    <Layout>
      <NavigationRail
        config={{
          ...config,
          customization: {
            onReorder: fail,
            onToggleVisibility: fail,
            onTogglePinned: fail,
            onReset: fail,
          },
        }}
        adapters={{ routing }}
        classNames={{ customizeButtonHidden: 'opacity-100' }}
        onActionError={(error) => setErrors((current) => [...current, error])}
        scrollPositionKey="publikit-example-rail-failing"
      />
      <Page>
        <p>Try changing an item. The host rejects each change and the saved list stays intact.</p>
        <ul aria-live="polite">
          {errors.map((error, index) => (
            <li key={index}>
              onActionError: {error.action}
              {error.itemId ? ` (${error.itemId})` : ''}
            </li>
          ))}
        </ul>
      </Page>
    </Layout>
  );
}

function FailingShell() {
  return (
    <DemoRouter>
      <FailingActions />
    </DemoRouter>
  );
}

function OverflowActive() {
  const routing = useDemoRouting();
  const { locale } = usePreviewEnv();
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={config}
        adapters={{ routing }}
        labels={RAIL_LABELS[locale]}
        maxDisplayedItems={5}
        scrollPositionKey="publikit-example-rail-overflow-active"
      />
      <Page>
        <p>
          The current path is behind the More button (`/files`). The More trigger uses
          `moreButtonActive` / `data-active` / `aria-current`. Open More, pick another overflow
          app — the popover closes after the choice.
        </p>
      </Page>
    </Layout>
  );
}

function OverflowActiveShell() {
  return (
    <DemoRouter initialPath="/files">
      <OverflowActive />
    </DemoRouter>
  );
}

function ResetWhileOpen() {
  const routing = useDemoRouting();
  const { locale } = usePreviewEnv();
  const config = useRailConfig();
  return (
    <Layout>
      <NavigationRail
        config={config}
        adapters={{ routing }}
        labels={RAIL_LABELS[locale]}
        classNames={{ customizeButtonHidden: 'opacity-100' }}
        scrollPositionKey="publikit-example-rail-reset"
      />
      <Page>
        <p>
          Customize stays visible. Reorder or hide an app, then press Reset while the popover is
          still open. The host defaults appear immediately.
        </p>
      </Page>
    </Layout>
  );
}

function ResetWhileOpenShell() {
  return (
    <DemoRouter initialPath="/inbox">
      <ResetWhileOpen />
    </DemoRouter>
  );
}

export default defineDemo({
  entry: '@publikit/navigationrail',
  title: 'Navigation Rail',
  description:
    'The vertical app navigation of a desktop layout: pinned items, overflow behind a More button, scroll arrows, and a customization list. Routing comes from an adapter; these stories use a tiny in-story router.',
  covers: ['NavigationRail'],
  stories: [
    { name: 'Application rail', description: 'With a footer and translated labels.', height: 560, render: AppRailShell },
    { name: 'Scrolling', description: 'Ten pinned items in a short frame.', height: 380, render: ScrollingShell },
    {
      name: 'Overflow active',
      description: 'Current route is in the More list; picking an item closes the popover.',
      height: 560,
      render: OverflowActiveShell,
    },
    {
      name: 'Reset while open',
      description: 'Reset restores the host defaults while the list stays open.',
      height: 560,
      render: ResetWhileOpenShell,
    },
    { name: 'Features off', height: 420, render: ReducedShell },
    { name: 'Custom icons, classes and badges', height: 560, render: CustomIconsShell },
    { name: 'Without a link component', height: 480, render: ButtonsShell },
    { name: 'Failing actions', height: 480, render: FailingShell },
  ],
});
