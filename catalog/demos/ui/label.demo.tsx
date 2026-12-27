import { Checkbox, Input, Label, Switch } from '@publikit/ui';
import { defineDemo } from '../../kit';

function WithInput() {
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="label-email">Email</Label>
      <Input id="label-email" type="email" placeholder="hollis@example.com" />
    </div>
  );
}

function WithToggles() {
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id="label-terms" />
        <Label htmlFor="label-terms">Accept the terms of service</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="label-digest" />
        <Label htmlFor="label-digest">Send me the weekly digest</Label>
      </div>
    </div>
  );
}

function DisabledPeer() {
  return (
    <div className="grid max-w-sm gap-6">
      <div className="flex flex-col-reverse gap-2">
        <Input id="label-peer" className="peer" defaultValue="Workplace" disabled />
        <Label htmlFor="label-peer">Plan (label after a disabled `peer`)</Label>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="label-no-peer">Plan (label before the control)</Label>
        <Input id="label-no-peer" defaultValue="Workplace" disabled />
      </div>
    </div>
  );
}

function LongText() {
  return (
    <div className="flex max-w-xs items-start gap-2">
      <Checkbox id="label-long" />
      <Label htmlFor="label-long">
        Notify every member of the office when an article I follow is published, updated or withdrawn
      </Label>
    </div>
  );
}

function Wrapping() {
  return (
    <Label className="flex items-center gap-2">
      <Checkbox />
      Remember this device
    </Label>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Label',
  description: 'Names a form control. Use `FieldLabel` inside a `Field`; this is the standalone label.',
  covers: ['Label'],
  stories: [
    { name: 'With an input', render: WithInput },
    { name: 'With a checkbox and a switch', render: WithToggles },
    {
      name: 'Disabled control',
      description:
        'The label dims through `peer-disabled`, so only when it follows a control with the `peer` class in the DOM.',
      render: DisabledPeer,
    },
    { name: 'Long text', render: LongText },
    { name: 'Wrapping its control', description: 'No `htmlFor`: the control is a child of the label.', render: Wrapping },
  ],
});
