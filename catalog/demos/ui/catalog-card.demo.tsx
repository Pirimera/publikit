import { useState } from 'react';
import { ArrowRight, CalendarDays, FileText, MessageSquare, Settings, Workflow } from 'lucide-react';
import { Button, CatalogCard, CatalogGrid, Pill, Switch } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const ACCENTS = ['muted', 'success', 'danger'] as const;

function Basic() {
  return (
    <div className="max-w-xs">
      <CatalogCard
        logo={<img src={placeholderImage(96, 96, 'N')} alt="" />}
        title="Newsroom"
        subtitle="Publishing"
        description="Plan, write and schedule stories with your editorial team."
      />
    </div>
  );
}

function Accents() {
  return (
    <CatalogGrid className="lg:grid-cols-3 xl:grid-cols-3">
      {ACCENTS.map((accent) => (
        <CatalogCard
          key={accent}
          logo={<Workflow />}
          logoFit="icon"
          title={`Accent: ${accent}`}
          description="The bar on the leading edge shows the state of the item."
          accent={accent}
        />
      ))}
    </CatalogGrid>
  );
}

function LogoAndSubtitle() {
  return (
    <CatalogGrid className="lg:grid-cols-3 xl:grid-cols-3">
      <CatalogCard
        logo={<img src={placeholderImage(96, 96, 'C', 20)} alt="" />}
        logoFit="cover"
        title="Cover logo"
        subtitle="Kicker subtitle"
        description="An image fills the logo box."
      />
      <CatalogCard
        logo={<CalendarDays />}
        logoFit="icon"
        title="Icon logo"
        subtitle="calendar@example.com"
        subtitleTone="plain"
        description="An icon is centred and tinted."
      />
      <CatalogCard logo={<FileText />} logoFit="icon" title="Title only" />
    </CatalogGrid>
  );
}

function States() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="space-y-3">
      <CatalogGrid className="lg:grid-cols-3 xl:grid-cols-3">
        <CatalogCard
          logo={<MessageSquare />}
          logoFit="icon"
          title="Clickable"
          description="The title is a button that covers the whole card."
          footerHover={<ArrowRight className="h-4 w-4" />}
          onClick={() => setClicks((count) => count + 1)}
        />
        <CatalogCard
          logo={<MessageSquare />}
          logoFit="icon"
          title="Dimmed"
          description="For items that are available but not enabled."
          dimmed
          onClick={() => setClicks((count) => count + 1)}
        />
        <CatalogCard
          logo={<MessageSquare />}
          logoFit="icon"
          title="Disabled"
          description="Ignores pointer events."
          disabled
          onClick={() => setClicks((count) => count + 1)}
        />
      </CatalogGrid>
      <p className="text-sm text-muted-foreground">Clicks: {clicks}</p>
    </div>
  );
}

function Slots() {
  const [enabled, setEnabled] = useState(true);
  return (
    <div className="max-w-sm">
      <CatalogCard
        logo={<img src={placeholderImage(96, 96, 'S', 150)} alt="" />}
        title="Social publishing with a very long integration name"
        subtitle="Integration"
        description="Connect your accounts and publish to every channel from one composer. Scheduling, approvals and analytics are included, and this description is long enough to be clamped to three lines."
        badge={
          <>
            <Pill variant="secondary">Beta</Pill>
            <Pill variant="outline">3 accounts</Pill>
          </>
        }
        actions={
          <Button variant="outline" size="xs">
            <Settings />
            Configure
          </Button>
        }
        footer={<span className="text-xs text-muted-foreground">Updated 2 days ago</span>}
        footerEnd={<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enable social publishing" />}
        accent={enabled ? 'success' : 'muted'}
        dimmed={!enabled}
      />
    </div>
  );
}

const APPS = [
  { id: 'tasks', title: 'Tasks', subtitle: 'Workplace', icon: Workflow, description: 'Boards, lists and deadlines for every team.', on: true },
  { id: 'docs', title: 'Docs', subtitle: 'Workplace', icon: FileText, description: 'Pages and procedures your office writes together.', on: true },
  { id: 'chat', title: 'Chat', subtitle: 'Workplace', icon: MessageSquare, description: 'Channels, direct messages and calls.', on: false },
  { id: 'calendar', title: 'Calendar', subtitle: 'Workplace', icon: CalendarDays, description: 'Shared schedules, rooms and events.', on: false },
];

function Catalog() {
  const [open, setOpen] = useState('none');
  return (
    <div className="space-y-3">
      <CatalogGrid>
        {APPS.map((app) => (
          <CatalogCard
            key={app.id}
            logo={<app.icon />}
            logoFit="icon"
            title={app.title}
            subtitle={app.subtitle}
            description={app.description}
            badge={<Pill variant={app.on ? 'default' : 'outline'}>{app.on ? 'Enabled' : 'Available'}</Pill>}
            accent={app.on ? 'success' : 'muted'}
            dimmed={!app.on}
            footerHover={<ArrowRight className="h-4 w-4" />}
            onClick={() => setOpen(app.title)}
          />
        ))}
      </CatalogGrid>
      <p className="text-sm text-muted-foreground">Opened: {open}</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Catalog Card',
  description: 'A card for a catalog of apps, integrations or templates, and the responsive grid that lays them out.',
  covers: ['CatalogCard', 'CatalogGrid'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Accents', render: Accents },
    { name: 'Logo fit and subtitle tone', render: LogoAndSubtitle },
    { name: 'States', description: 'Clickable (with a hover footer), dimmed and disabled.', render: States },
    {
      name: 'All slots and long content',
      description: 'Badge, actions, footer and footerEnd; the title and description are clamped.',
      render: Slots,
    },
    { name: 'Catalog grid', render: Catalog },
  ],
});
