import { Download, Plus } from 'lucide-react';
import { Button, InfoTooltip, PageHeader, Pill } from '@publikit/ui';
import { defineDemo } from '../../kit';

function TitleOnly() {
  return <PageHeader title="Teams" />;
}

function WithDescription() {
  return <PageHeader title="Teams" description="Groups of people who share work, channels and permissions." />;
}

function WithActions() {
  return (
    <PageHeader
      title="Teams"
      description="Groups of people who share work, channels and permissions."
      actions={
        <>
          <Button variant="outline">
            <Download />
            Export
          </Button>
          <Button>
            <Plus />
            New team
          </Button>
        </>
      }
    />
  );
}

function RichContent() {
  return (
    <PageHeader
      title={
        <span className="inline-flex items-center gap-2">
          Integrations
          <Pill variant="secondary">Beta</Pill>
        </span>
      }
      description={
        <>
          Connect the tools your office already uses.
          <InfoTooltip label="About integrations">Tokens are stored encrypted and can be revoked at any time.</InfoTooltip>
        </>
      }
      className="rounded-lg border border-border p-4"
    />
  );
}

function Narrow() {
  return (
    <div className="w-80 rounded-lg border border-dashed border-border p-4">
      <PageHeader
        title="Notification preferences for shared calendars and rooms"
        description="Choose which events send an email, a push notification, or nothing at all. These settings apply to every calendar you can see, including the ones shared with you by other offices."
        actions={<Button variant="outline">Reset to defaults</Button>}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Page Header',
  description: 'The title block of a page: heading, optional description and actions on the far side.',
  covers: ['PageHeader'],
  stories: [
    { name: 'Title only', render: TitleOnly },
    { name: 'With description', render: WithDescription },
    { name: 'With actions', render: WithActions },
    { name: 'Rich title and description', render: RichContent },
    { name: 'Long content in a narrow column', description: 'The actions wrap under the text.', render: Narrow },
  ],
});
