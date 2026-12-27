import { useState } from 'react';
import { Globe } from 'lucide-react';
import {
  Button,
  Label,
  Select,
  SelectClear,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const STATUSES = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'in_review', label: 'In review' },
  { value: 'done', label: 'Done' },
] as const;

const TIME_ZONES = [
  {
    region: 'Europe',
    zones: [
      { value: 'Europe/London', label: 'London (GMT)' },
      { value: 'Europe/Berlin', label: 'Berlin (CET)' },
      { value: 'Europe/Istanbul', label: 'Istanbul (TRT)' },
    ],
  },
  {
    region: 'Americas',
    zones: [
      { value: 'America/New_York', label: 'New York (EST)' },
      { value: 'America/Chicago', label: 'Chicago (CST)' },
      { value: 'America/Los_Angeles', label: 'Los Angeles (PST)' },
    ],
  },
  {
    region: 'Asia',
    zones: [
      { value: 'Asia/Dubai', label: 'Dubai (GST)' },
      { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
    ],
  },
] as const;

const COUNTRIES = [
  'Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Chile', 'Denmark', 'Egypt', 'Finland',
  'France', 'Germany', 'Greece', 'India', 'Indonesia', 'Ireland', 'Italy', 'Japan', 'Jordan', 'Kenya',
  'Mexico', 'Morocco', 'Netherlands', 'Norway', 'Poland', 'Portugal', 'Spain', 'Sweden', 'Türkiye', 'United Kingdom',
] as const;

const LABELS = ['Breaking', 'Politics', 'Economy', 'Culture', 'Sports', 'Technology'] as const;

function Uncontrolled() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-status">Status</Label>
      <Select defaultValue="in_progress">
        <SelectTrigger id="select-status" variant="default">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Placeholder() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-placeholder">Assignee</Label>
      <Select>
        <SelectTrigger id="select-placeholder">
          <SelectValue placeholder="Choose a person" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="elena">Elena Park</SelectItem>
          <SelectItem value="jonas">Jonas Weber</SelectItem>
          <SelectItem value="maya">Maya Okafor</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function Controlled() {
  const [status, setStatus] = useState<string | null>('backlog');
  return (
    <div className="max-w-xs space-y-3">
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger aria-label="Status">
          <SelectValue placeholder="No status" />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setStatus('done')}>
          Mark done
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setStatus(null)}>
          Reset
        </Button>
        <span className="text-sm text-muted-foreground">Value: {status ?? 'null'}</span>
      </div>
    </div>
  );
}

function WithClear() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-clearable">Reviewer</Label>
      <Select defaultValue="jonas">
        <div className="flex items-center gap-1">
          <SelectTrigger id="select-clearable">
            <SelectValue placeholder="Nobody" />
          </SelectTrigger>
          <SelectClear />
        </div>
        <SelectContent>
          <SelectItem value="elena">Elena Park</SelectItem>
          <SelectItem value="jonas">Jonas Weber</SelectItem>
          <SelectItem value="maya">Maya Okafor</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function Groups() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-timezone">Time zone</Label>
      <Select defaultValue="Europe/Istanbul">
        <SelectTrigger id="select-timezone">
          <SelectValue placeholder="Choose a time zone" />
        </SelectTrigger>
        <SelectContent>
          {TIME_ZONES.map((group, index) => (
            <SelectGroup key={group.region}>
              {index > 0 ? <SelectSeparator /> : null}
              <SelectLabel>{group.region}</SelectLabel>
              {group.zones.map((zone) => (
                <SelectItem key={zone.value} value={zone.value}>
                  {zone.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function States() {
  return (
    <div className="grid max-w-2xl gap-6 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="select-disabled">Disabled</Label>
        <Select defaultValue="done" disabled>
          <SelectTrigger id="select-disabled">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="select-readonly">Read-only</Label>
        <Select defaultValue="in_review" readOnly>
          <div className="flex items-center gap-1">
            <SelectTrigger id="select-readonly">
              <SelectValue />
            </SelectTrigger>
            <SelectClear />
          </div>
          <SelectContent>
            {STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="select-invalid">Invalid</Label>
        <Select>
          <SelectTrigger id="select-invalid" aria-invalid="true" aria-describedby="select-invalid-error">
            <SelectValue placeholder="Choose a status" />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id="select-invalid-error" className="text-sm text-destructive">
          A status is required.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="select-disabled-item">Disabled item</Label>
        <Select defaultValue="backlog">
          <SelectTrigger id="select-disabled-item">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="backlog">Backlog</SelectItem>
            <SelectItem value="in_progress">In progress</SelectItem>
            <SelectItem value="done" disabled>
              Done (needs review first)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function LongList() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-country">Country</Label>
      <Select defaultValue="Netherlands">
        <SelectTrigger id="select-country">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {COUNTRIES.map((country) => (
            <SelectItem key={country} value={country}>
              {country}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function LongLabels() {
  return (
    <div className="w-56 space-y-2">
      <Label htmlFor="select-long">Workflow</Label>
      <Select defaultValue="legal">
        <SelectTrigger id="select-long">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="standard">Standard</SelectItem>
          <SelectItem value="legal">Two editors, then legal review, then the managing editor signs off</SelectItem>
          <SelectItem value="fast">Breaking news fast track with post-publication review</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function Multiple() {
  const [labels, setLabels] = useState<string[]>(['Politics', 'Economy', 'Culture']);
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-multiple">Sections</Label>
      <Select multiple value={labels} onValueChange={setLabels}>
        <div className="flex items-center gap-1">
          <SelectTrigger id="select-multiple">
            <SelectValue placeholder="All sections" maxLabels={2} />
          </SelectTrigger>
          <SelectClear aria-label="Clear sections" />
        </div>
        <SelectContent>
          {LABELS.map((label) => (
            <SelectItem key={label} value={label}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-sm text-muted-foreground">{labels.length} selected</p>
    </div>
  );
}

function ItemsAsData() {
  return (
    <div className="max-w-xs space-y-2">
      <Label htmlFor="select-items">Status</Label>
      <Select items={[...STATUSES]} defaultValue="in_review">
        <SelectTrigger id="select-items">
          <SelectValue />
        </SelectTrigger>
        <SelectContent />
      </Select>
    </div>
  );
}

function Placement() {
  return (
    <div className="flex flex-wrap gap-4">
      <Select defaultValue="en">
        <SelectTrigger aria-label="Language" className="h-8 w-40">
          <Globe className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent side="top" align="end">
          <SelectItem value="en">English</SelectItem>
          <SelectItem value="tr">Türkçe</SelectItem>
          <SelectItem value="ar">العربية</SelectItem>
        </SelectContent>
      </Select>
      <Select defaultValue="25">
        <SelectTrigger aria-label="Rows per page" className="h-8 w-24">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger>
          <SelectItem value="10">10</SelectItem>
          <SelectItem value="25">25</SelectItem>
          <SelectItem value="50">50</SelectItem>
          <SelectItem value="100">100</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function InAForm() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <form
      className="max-w-xs space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSubmitted(`${String(data.get('priority'))} / ${String(data.get('status'))}`);
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="select-form-priority">Priority</Label>
        <Select name="priority" defaultValue="normal" required>
          <SelectTrigger id="select-form-priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="select-form-status">Status</Label>
        <Select name="status" required>
          <SelectTrigger id="select-form-status">
            <SelectValue placeholder="Choose a status" />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm">
          Create task
        </Button>
        <Button type="reset" size="sm" variant="ghost">
          Reset
        </Button>
      </div>
      {submitted ? <p className="text-sm text-muted-foreground">Submitted: {submitted}</p> : null}
    </form>
  );
}

function Pill() {
  const [value, setValue] = useState<string | null>('in_review');
  return (
    <div className="flex items-center gap-0.5">
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger variant="pill" aria-label="Status" className="min-w-36">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          {STATUSES.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectContent>
        <SelectClear aria-label="Clear status" />
      </Select>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Select',
  description: 'Picks one value, or several, from a list that opens under a trigger.',
  covers: [
    'Select',
    'SelectClear',
    'SelectContent',
    'SelectGroup',
    'SelectItem',
    'SelectLabel',
    'SelectSeparator',
    'SelectTrigger',
    'SelectValue',
  ],
  stories: [
    { name: 'Uncontrolled', render: Uncontrolled },
    { name: 'Placeholder', render: Placeholder },
    { name: 'Controlled', description: '`null` means nothing is selected.', render: Controlled },
    { name: 'With clear button', description: '`SelectClear` sits beside the trigger and shows only while there is a value.', render: WithClear },
    { name: 'Pill', description: '`variant="pill"`: the rounded, 32px trigger filter bars use, with `SelectClear`.', render: Pill },
    { name: 'Groups', description: '`SelectGroup`, `SelectLabel` and `SelectSeparator`.', render: Groups },
    { name: 'States', render: States },
    { name: 'Long list', render: LongList },
    { name: 'Long labels', description: 'A narrow trigger with a label that does not fit.', render: LongLabels },
    { name: 'Multiple', description: '`multiple` makes the value an array; `maxLabels` on `SelectValue` counts the rest.', render: Multiple },
    { name: 'Items as data', description: '`items` on the select renders the list.', render: ItemsAsData },
    { name: 'Placement', description: 'A compact trigger with an icon opening above, and `alignItemWithTrigger`.', render: Placement },
    { name: 'In a form', description: '`name` submits the value; `required` blocks an empty submit; reset returns to the default.', render: InAForm },
  ],
});
