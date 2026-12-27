import { useState } from 'react';
import { Label, Switch } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Uncontrolled() {
  return (
    <div className="flex items-center gap-3">
      <Switch id="switch-autosave" defaultChecked />
      <Label htmlFor="switch-autosave">Autosave drafts</Label>
    </div>
  );
}

function Controlled() {
  const [enabled, setEnabled] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Switch id="switch-maintenance" checked={enabled} onCheckedChange={setEnabled} />
        <Label htmlFor="switch-maintenance">Maintenance mode</Label>
      </div>
      <p className="text-sm text-muted-foreground">
        {enabled ? 'Visitors see the maintenance page.' : 'The site is live.'}
      </p>
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-md grid-cols-[auto_1fr] items-center gap-x-3 gap-y-4">
      <Switch id="switch-off" />
      <Label htmlFor="switch-off">Off</Label>
      <Switch id="switch-on" defaultChecked />
      <Label htmlFor="switch-on">On</Label>
      <Switch id="switch-disabled-off" disabled />
      <Label htmlFor="switch-disabled-off">Disabled, off</Label>
      <Switch id="switch-disabled-on" disabled defaultChecked />
      <Label htmlFor="switch-disabled-on">Disabled, on</Label>
      <Switch id="switch-readonly" readOnly defaultChecked />
      <Label htmlFor="switch-readonly">Read-only</Label>
    </div>
  );
}

function WithoutVisibleLabel() {
  return <Switch aria-label="Enable two-factor authentication" />;
}

const PREFERENCES = [
  { id: 'mentions', title: 'Mentions', hint: 'When someone mentions you in a comment.', on: true },
  { id: 'assignments', title: 'Assignments', hint: 'When a task is assigned to you.', on: true },
  { id: 'digest', title: 'Weekly digest', hint: 'A summary of activity in your workspace, sent every Monday morning.', on: false },
] as const;

function SettingsList() {
  const [values, setValues] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PREFERENCES.map((item) => [item.id, item.on])),
  );
  return (
    <div className="max-w-md divide-y rounded-lg border">
      {PREFERENCES.map((item) => (
        <div key={item.id} className="flex items-center justify-between gap-4 p-4">
          <div className="space-y-1">
            <Label htmlFor={`switch-pref-${item.id}`}>{item.title}</Label>
            <p className="text-sm text-muted-foreground">{item.hint}</p>
          </div>
          <Switch
            id={`switch-pref-${item.id}`}
            checked={values[item.id]}
            onCheckedChange={(checked) => setValues((current) => ({ ...current, [item.id]: checked }))}
          />
        </div>
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Switch',
  description: 'An on/off setting that applies immediately.',
  covers: ['Switch'],
  stories: [
    { name: 'Uncontrolled', render: Uncontrolled },
    { name: 'Controlled', render: Controlled },
    { name: 'States', render: States },
    { name: 'Without a visible label', description: 'Named with `aria-label`.', render: WithoutVisibleLabel },
    { name: 'Settings list', render: SettingsList },
  ],
});
