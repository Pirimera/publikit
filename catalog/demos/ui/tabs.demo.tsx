import { useState } from 'react';
import { Bell, CreditCard, User } from 'lucide-react';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@publikit/ui';
import { defineDemo } from '../../kit';

type Section = 'profile' | 'billing' | 'notifications';

const SECTIONS: readonly { value: Section; label: string; body: string }[] = [
  { value: 'profile', label: 'Profile', body: 'Your name, photo and contact details.' },
  { value: 'billing', label: 'Billing', body: 'Plan, invoices and payment method.' },
  { value: 'notifications', label: 'Notifications', body: 'Choose what you are notified about and where.' },
];

function Uncontrolled() {
  return (
    <Tabs defaultValue="overview" className="max-w-md">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="files">Files</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-sm text-muted-foreground">
        A summary of the project: owner, due date and progress.
      </TabsContent>
      <TabsContent value="activity" className="text-sm text-muted-foreground">
        Everything that happened in the project, newest first.
      </TabsContent>
      <TabsContent value="files" className="text-sm text-muted-foreground">
        Documents and images attached to the project.
      </TabsContent>
    </Tabs>
  );
}

function Controlled() {
  const [section, setSection] = useState<Section>('billing');
  return (
    <div className="max-w-md space-y-3">
      <Tabs<Section> value={section} onValueChange={setSection}>
        <TabsList>
          {SECTIONS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {SECTIONS.map((item) => (
          <TabsContent key={item.value} value={item.value} className="text-sm text-muted-foreground">
            {item.body}
          </TabsContent>
        ))}
      </Tabs>
      <Button size="sm" variant="outline" onClick={() => setSection('profile')}>
        Go to Profile
      </Button>
    </div>
  );
}

function WithIcons() {
  return (
    <Tabs defaultValue="profile" className="max-w-md">
      <TabsList>
        <TabsTrigger value="profile" className="gap-2">
          <User className="size-4" aria-hidden="true" />
          Profile
        </TabsTrigger>
        <TabsTrigger value="billing" className="gap-2">
          <CreditCard className="size-4" aria-hidden="true" />
          Billing
        </TabsTrigger>
        <TabsTrigger value="notifications" className="gap-2">
          <Bell className="size-4" aria-hidden="true" />
          Notifications
        </TabsTrigger>
      </TabsList>
      {SECTIONS.map((item) => (
        <TabsContent key={item.value} value={item.value} className="text-sm text-muted-foreground">
          {item.body}
        </TabsContent>
      ))}
    </Tabs>
  );
}

function DisabledTab() {
  return (
    <Tabs defaultValue="draft" className="max-w-md">
      <TabsList>
        <TabsTrigger value="draft">Draft</TabsTrigger>
        <TabsTrigger value="review">In review</TabsTrigger>
        <TabsTrigger value="published" disabled>
          Published
        </TabsTrigger>
      </TabsList>
      <TabsContent value="draft" className="text-sm text-muted-foreground">
        Only you can see drafts.
      </TabsContent>
      <TabsContent value="review" className="text-sm text-muted-foreground">
        Waiting for an editor.
      </TabsContent>
      <TabsContent value="published" className="text-sm text-muted-foreground">
        Nothing published yet.
      </TabsContent>
    </Tabs>
  );
}

function FullWidth() {
  return (
    <Tabs defaultValue="signin" className="max-w-md">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="signin">Sign in</TabsTrigger>
        <TabsTrigger value="signup">Create account</TabsTrigger>
      </TabsList>
      <TabsContent value="signin" className="rounded-lg border p-4 text-sm text-muted-foreground">
        Sign in with your work email.
      </TabsContent>
      <TabsContent value="signup" className="rounded-lg border p-4 text-sm text-muted-foreground">
        Create an account for your team.
      </TabsContent>
    </Tabs>
  );
}

function Vertical() {
  return (
    <Tabs defaultValue="general" orientation="vertical" className="flex max-w-lg gap-4">
      <TabsList className="h-auto flex-col items-stretch">
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
        <TabsTrigger value="integrations">Integrations</TabsTrigger>
      </TabsList>
      <TabsContent value="general" className="mt-0 text-sm text-muted-foreground">
        Name, language and time zone of the workspace.
      </TabsContent>
      <TabsContent value="members" className="mt-0 text-sm text-muted-foreground">
        Invite people and manage their roles.
      </TabsContent>
      <TabsContent value="integrations" className="mt-0 text-sm text-muted-foreground">
        Connect the tools your team already uses.
      </TabsContent>
    </Tabs>
  );
}

const MANY_TABS = ['Overview', 'Analytics', 'Audience', 'Content', 'Campaigns', 'Automations', 'Integrations', 'Billing', 'Settings'];

function ManyTabs() {
  return (
    <Tabs defaultValue="Overview" className="max-w-sm">
      <TabsList>
        {MANY_TABS.map((label) => (
          <TabsTrigger key={label} value={label}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {MANY_TABS.map((label) => (
        <TabsContent key={label} value={label} className="text-sm text-muted-foreground">
          {label} panel.
        </TabsContent>
      ))}
    </Tabs>
  );
}

function ManualActivation() {
  return (
    <Tabs defaultValue="day" activation="manual" className="max-w-md">
      <TabsList>
        <TabsTrigger value="day">Day</TabsTrigger>
        <TabsTrigger value="week">Week</TabsTrigger>
        <TabsTrigger value="month">Month</TabsTrigger>
      </TabsList>
      <TabsContent value="day" className="text-sm text-muted-foreground">
        24 visits today.
      </TabsContent>
      <TabsContent value="week" className="text-sm text-muted-foreground">
        312 visits this week.
      </TabsContent>
      <TabsContent value="month" className="text-sm text-muted-foreground">
        1,480 visits this month.
      </TabsContent>
    </Tabs>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tabs',
  description: 'Switches between panels of related content.',
  covers: ['Tabs', 'TabsList', 'TabsTrigger', 'TabsContent'],
  stories: [
    { name: 'Uncontrolled', render: Uncontrolled },
    { name: 'Controlled', description: 'The value is typed through the generic: `Tabs<Section>`.', render: Controlled },
    { name: 'With icons', render: WithIcons },
    { name: 'Disabled tab', render: DisabledTab },
    { name: 'Full width', render: FullWidth },
    { name: 'Vertical', description: '`orientation="vertical"` changes the arrow keys; the layout comes from `className`.', render: Vertical },
    { name: 'Many tabs', description: 'More tabs than fit in a narrow container.', render: ManyTabs },
    { name: 'Manual activation', description: 'Arrow keys move focus; Enter or Space selects.', render: ManualActivation },
  ],
});
