import { useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  LayoutGrid,
  List,
  Strikethrough,
  Table2,
  Underline,
} from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'outline'] as const;
const SIZES = ['sm', 'default', 'lg'] as const;

function Single() {
  const [align, setAlign] = useState('left');
  return (
    <div className="space-y-3">
      <ToggleGroup aria-label="Text alignment" value={align} onValueChange={setAlign}>
        <ToggleGroupItem value="left" aria-label="Align left">
          <AlignLeft />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align center">
          <AlignCenter />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <AlignRight />
        </ToggleGroupItem>
        <ToggleGroupItem value="justify" aria-label="Justify">
          <AlignJustify />
        </ToggleGroupItem>
      </ToggleGroup>
      <p className="text-sm text-muted-foreground">Value: {align === '' ? '(empty string)' : align}</p>
    </div>
  );
}

function Multiple() {
  const [marks, setMarks] = useState<string[]>(['bold']);
  return (
    <div className="space-y-3">
      <ToggleGroup type="multiple" aria-label="Text formatting" value={marks} onValueChange={setMarks}>
        <ToggleGroupItem value="bold" aria-label="Bold">
          <Bold />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <Italic />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <Underline />
        </ToggleGroupItem>
        <ToggleGroupItem value="strike" aria-label="Strikethrough">
          <Strikethrough />
        </ToggleGroupItem>
      </ToggleGroup>
      <p className="text-sm text-muted-foreground">Value: {marks.length > 0 ? marks.join(', ') : '(none)'}</p>
    </div>
  );
}

function VariantsAndSizes() {
  return (
    <div className="space-y-4">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-6">
          {SIZES.map((size) => (
            <ToggleGroup
              key={size}
              variant={variant}
              size={size}
              defaultValue="week"
              aria-label={`Period (${variant}, ${size})`}
            >
              <ToggleGroupItem value="day">Day</ToggleGroupItem>
              <ToggleGroupItem value="week">Week</ToggleGroupItem>
              <ToggleGroupItem value="month">Month</ToggleGroupItem>
            </ToggleGroup>
          ))}
        </div>
      ))}
    </div>
  );
}

function Joined() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {VARIANTS.map((variant) => (
        <ToggleGroup key={variant} variant={variant} spacing={0} defaultValue="list" aria-label={`View (${variant}, joined)`}>
          <ToggleGroupItem value="list">
            <List />
            List
          </ToggleGroupItem>
          <ToggleGroupItem value="grid">
            <LayoutGrid />
            Grid
          </ToggleGroupItem>
          <ToggleGroupItem value="table">
            <Table2 />
            Table
          </ToggleGroupItem>
        </ToggleGroup>
      ))}
    </div>
  );
}

function Vertical() {
  return (
    <div className="flex flex-wrap items-start gap-10">
      <ToggleGroup orientation="vertical" variant="outline" defaultValue="grid" aria-label="View (vertical)">
        <ToggleGroupItem value="list">
          <List />
          List
        </ToggleGroupItem>
        <ToggleGroupItem value="grid">
          <LayoutGrid />
          Grid
        </ToggleGroupItem>
        <ToggleGroupItem value="table">
          <Table2 />
          Table
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        orientation="vertical"
        variant="outline"
        spacing={0}
        defaultValue="grid"
        aria-label="View (vertical, joined)"
      >
        <ToggleGroupItem value="list">
          <List />
          List
        </ToggleGroupItem>
        <ToggleGroupItem value="grid">
          <LayoutGrid />
          Grid
        </ToggleGroupItem>
        <ToggleGroupItem value="table">
          <Table2 />
          Table
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

function Disabled() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ToggleGroup variant="outline" defaultValue="week" disabled aria-label="Period (disabled)">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup variant="outline" defaultValue="day" aria-label="Period (one item disabled)">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month" disabled>
          Month
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

function AlwaysOne() {
  return (
    <ToggleGroup variant="outline" spacing={0} defaultValue="week" deselectable={false} aria-label="Period (always one)">
      <ToggleGroupItem value="day">Day</ToggleGroupItem>
      <ToggleGroupItem value="week">Week</ToggleGroupItem>
      <ToggleGroupItem value="month">Month</ToggleGroupItem>
    </ToggleGroup>
  );
}

function EditorToolbar() {
  const [marks, setMarks] = useState<string[]>([]);
  const [align, setAlign] = useState('left');
  return (
    <div className="flex w-fit flex-wrap items-center gap-2 rounded-lg border p-1">
      <ToggleGroup type="multiple" size="sm" spacing={1} value={marks} onValueChange={setMarks} aria-label="Formatting">
        <ToggleGroupItem value="bold" aria-label="Bold">
          <Bold />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <Italic />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <Underline />
        </ToggleGroupItem>
      </ToggleGroup>
      <span className="h-5 w-px bg-border" aria-hidden="true" />
      <ToggleGroup size="sm" spacing={1} value={align} onValueChange={setAlign} aria-label="Alignment">
        <ToggleGroupItem value="left" aria-label="Align left">
          <AlignLeft />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align center">
          <AlignCenter />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <AlignRight />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Toggle Group',
  description: 'A set of toggles sharing one value: a string for single selection, an array for multiple.',
  covers: ['ToggleGroup', 'ToggleGroupItem'],
  stories: [
    { name: 'Single', description: 'Pressing the active item again clears the value to an empty string.', render: Single },
    { name: 'Multiple', description: '`type="multiple"` makes the value an array.', render: Multiple },
    { name: 'Variants and sizes', description: 'Set on the group; items inherit them.', render: VariantsAndSizes },
    { name: 'Joined', description: '`spacing={0}` joins the items into one segmented control.', render: Joined },
    { name: 'Vertical', render: Vertical },
    { name: 'Disabled', render: Disabled },
    { name: 'Always one pressed', description: '`deselectable={false}` keeps one item pressed.', render: AlwaysOne },
    { name: 'Editor toolbar', render: EditorToolbar },
  ],
});
