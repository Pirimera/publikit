import { useState } from 'react';
import { Label, RadioGroup, RadioGroupItem } from '@publikit/ui';
import { defineDemo } from '../../kit';

type Plan = 'starter' | 'team' | 'business';

const PLANS: readonly { value: Plan; label: string; hint: string }[] = [
  { value: 'starter', label: 'Starter', hint: 'Up to 3 members, 5 GB storage.' },
  { value: 'team', label: 'Team', hint: 'Up to 25 members, 100 GB storage.' },
  { value: 'business', label: 'Business', hint: 'Unlimited members, audit log.' },
];

function Uncontrolled() {
  return (
    <RadioGroup aria-label="Notification frequency" defaultValue="daily" className="max-w-xs">
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-freq-instant" value="instant" />
        <Label htmlFor="radio-freq-instant">Instantly</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-freq-daily" value="daily" />
        <Label htmlFor="radio-freq-daily">Daily digest</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-freq-weekly" value="weekly" />
        <Label htmlFor="radio-freq-weekly">Weekly digest</Label>
      </div>
    </RadioGroup>
  );
}

function Controlled() {
  const [plan, setPlan] = useState<Plan>('team');
  return (
    <div className="max-w-xs space-y-3">
      <RadioGroup<Plan> aria-label="Plan" value={plan} onValueChange={setPlan}>
        {PLANS.map((item) => (
          <div key={item.value} className="flex items-center gap-2">
            <RadioGroupItem id={`radio-plan-${item.value}`} value={item.value} />
            <Label htmlFor={`radio-plan-${item.value}`}>{item.label}</Label>
          </div>
        ))}
      </RadioGroup>
      <p className="text-sm text-muted-foreground">Selected: {plan}</p>
    </div>
  );
}

function NoSelection() {
  return (
    <RadioGroup aria-label="Export format" className="max-w-xs">
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-format-pdf" value="pdf" />
        <Label htmlFor="radio-format-pdf">PDF</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-format-csv" value="csv" />
        <Label htmlFor="radio-format-csv">CSV</Label>
      </div>
    </RadioGroup>
  );
}

function Horizontal() {
  return (
    <RadioGroup aria-label="Text alignment" defaultValue="start" className="flex w-auto flex-wrap gap-6">
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-align-start" value="start" />
        <Label htmlFor="radio-align-start">Start</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-align-center" value="center" />
        <Label htmlFor="radio-align-center">Center</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-align-end" value="end" />
        <Label htmlFor="radio-align-end">End</Label>
      </div>
    </RadioGroup>
  );
}

function Disabled() {
  return (
    <div className="grid max-w-xl gap-8 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Whole group disabled</p>
        <RadioGroup aria-label="Visibility (disabled)" defaultValue="private" disabled>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="radio-vis-private" value="private" />
            <Label htmlFor="radio-vis-private">Private</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="radio-vis-public" value="public" />
            <Label htmlFor="radio-vis-public">Public</Label>
          </div>
        </RadioGroup>
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">One item disabled</p>
        <RadioGroup aria-label="Region" defaultValue="eu">
          <div className="flex items-center gap-2">
            <RadioGroupItem id="radio-region-eu" value="eu" />
            <Label htmlFor="radio-region-eu">Europe</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="radio-region-us" value="us" />
            <Label htmlFor="radio-region-us">United States</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="radio-region-ap" value="ap" disabled />
            <Label htmlFor="radio-region-ap">Asia Pacific (coming soon)</Label>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}

function ReadOnly() {
  return (
    <RadioGroup aria-label="Billing cycle (read-only)" defaultValue="yearly" readOnly className="max-w-xs">
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-cycle-monthly" value="monthly" />
        <Label htmlFor="radio-cycle-monthly">Monthly</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem id="radio-cycle-yearly" value="yearly" />
        <Label htmlFor="radio-cycle-yearly">Yearly</Label>
      </div>
    </RadioGroup>
  );
}

function Invalid() {
  return (
    <div className="max-w-xs space-y-2">
      <RadioGroup aria-label="Priority" aria-describedby="radio-priority-error">
        <div className="flex items-center gap-2">
          <RadioGroupItem id="radio-priority-low" value="low" aria-invalid />
          <Label htmlFor="radio-priority-low">Low</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem id="radio-priority-high" value="high" aria-invalid />
          <Label htmlFor="radio-priority-high">High</Label>
        </div>
      </RadioGroup>
      <p id="radio-priority-error" className="text-sm text-destructive">
        Choose a priority.
      </p>
    </div>
  );
}

function PlanCards() {
  const [plan, setPlan] = useState<Plan>('starter');
  return (
    <RadioGroup<Plan> aria-label="Workspace plan" value={plan} onValueChange={setPlan} className="max-w-md gap-3">
      {PLANS.map((item) => (
        <label
          key={item.value}
          className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-[[data-checked]]:border-primary has-[[data-checked]]:bg-primary/5"
        >
          <RadioGroupItem value={item.value} className="mt-0.5" />
          <span className="space-y-1">
            <span className="block text-sm font-medium leading-none">{item.label}</span>
            <span className="block text-sm text-muted-foreground">{item.hint}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Radio Group',
  description: 'One choice out of a short list. Arrow keys move and check; the group is a single tab stop.',
  covers: ['RadioGroup', 'RadioGroupItem'],
  stories: [
    { name: 'Uncontrolled', render: Uncontrolled },
    { name: 'Controlled', description: 'The value is typed through the generic: `RadioGroup<Plan>`.', render: Controlled },
    { name: 'No selection', render: NoSelection },
    { name: 'Horizontal', description: 'Layout comes from `className`; the group is a grid by default.', render: Horizontal },
    { name: 'Disabled', render: Disabled },
    { name: 'Read-only', render: ReadOnly },
    { name: 'Invalid', description: '`aria-invalid` on each item.', render: Invalid },
    { name: 'Plan cards', description: 'Each item wrapped in a label that styles itself from the checked state.', render: PlanCards },
  ],
});
