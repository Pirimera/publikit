import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { NumberScrubber } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  const [value, setValue] = useState(120);
  return (
    <div className="w-32">
      <NumberScrubber value={value} onChange={setValue} label="W" suffix="px" aria-label="Width" />
    </div>
  );
}

function Parts() {
  const [value, setValue] = useState(48);
  return (
    <div className="grid max-w-md grid-cols-[auto_8rem] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">label, suffix, spinners</span>
      <div>
        <NumberScrubber value={value} onChange={setValue} label="X" suffix="px" aria-label="X position" />
      </div>
      <span className="text-muted-foreground">no label (type or use spinners)</span>
      <div>
        <NumberScrubber value={value} onChange={setValue} suffix="px" aria-label="Offset" />
      </div>
      <span className="text-muted-foreground">no spinners</span>
      <div>
        <NumberScrubber value={value} onChange={setValue} label="Y" showSpinners={false} aria-label="Y position" />
      </div>
      <span className="text-muted-foreground">icon as label</span>
      <div>
        <NumberScrubber
          value={value}
          onChange={setValue}
          label={<RotateCw className="h-3 w-3" aria-hidden />}
          suffix="°"
          aria-label="Rotation"
        />
      </div>
    </div>
  );
}

function Limits() {
  const [opacity, setOpacity] = useState(80);
  const [scale, setScale] = useState(1.25);
  return (
    <div className="grid max-w-md grid-cols-[auto_8rem] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">0 – 100, step 5</span>
      <div>
        <NumberScrubber value={opacity} onChange={setOpacity} label="Opacity" suffix="%" min={0} max={100} step={5} aria-label="Opacity" />
      </div>
      <span className="text-muted-foreground">0.1 – 4, step 0.05</span>
      <div>
        <NumberScrubber value={scale} onChange={setScale} label="Scale" suffix="×" min={0.1} max={4} step={0.05} aria-label="Scale" />
      </div>
    </div>
  );
}

function States() {
  const [value, setValue] = useState(1234567.891);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-32">
        <NumberScrubber value={24} onChange={() => undefined} label="H" suffix="px" disabled aria-label="Height (disabled)" />
      </div>
      <div className="w-24">
        <NumberScrubber value={value} onChange={setValue} label="Area" suffix="m²" aria-label="Area" />
      </div>
      <div className="w-40">
        <NumberScrubber value={value} onChange={setValue} label="Area" className="h-9 rounded-full px-3" aria-label="Area, custom class" />
      </div>
    </div>
  );
}

function FlexRow() {
  const [x, setX] = useState(40);
  const [y, setY] = useState(64);
  return (
    <div className="flex w-64 gap-2 rounded-lg border border-dashed border-border p-2">
      <NumberScrubber value={x} onChange={setX} label="X" aria-label="X" />
      <NumberScrubber value={y} onChange={setY} label="Y" aria-label="Y" />
    </div>
  );
}

function PropertyPanel() {
  const [box, setBox] = useState({ x: 40, y: 64, w: 320, h: 180, r: 0, o: 100 });
  const set = (key: keyof typeof box) => (next: number) => setBox((current) => ({ ...current, [key]: next }));
  return (
    <div className="w-64 space-y-2 rounded-lg border border-border p-3">
      <p className="text-xs font-medium text-muted-foreground">Layout</p>
      <div className="grid grid-cols-2 gap-2">
        <NumberScrubber value={box.x} onChange={set('x')} label="X" aria-label="X" />
        <NumberScrubber value={box.y} onChange={set('y')} label="Y" aria-label="Y" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <NumberScrubber value={box.w} onChange={set('w')} label="W" min={1} aria-label="Width" />
        <NumberScrubber value={box.h} onChange={set('h')} label="H" min={1} aria-label="Height" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <NumberScrubber value={box.r} onChange={set('r')} label="R" suffix="°" min={-180} max={180} aria-label="Rotation" />
        <NumberScrubber value={box.o} onChange={set('o')} label="O" suffix="%" min={0} max={100} aria-label="Opacity" />
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Number Scrubber',
  description: 'A compact numeric field for property panels: drag the label to scrub, type, or step with keys and spinners.',
  covers: ['NumberScrubber'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Label, suffix and spinners', render: Parts },
    { name: 'Min, max and step', render: Limits },
    { name: 'States', description: 'Disabled, a value wider than the field, and a custom class.', render: States },
    { name: 'In a flex row', description: 'Two scrubbers as direct children of a `flex` container.', render: FlexRow },
    { name: 'Property panel', description: 'Pairs laid out with a two-column grid.', render: PropertyPanel },
  ],
});
