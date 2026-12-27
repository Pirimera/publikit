import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Slider } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Uncontrolled() {
  return (
    <div className="max-w-sm">
      <Slider thumbLabel="Opacity" defaultValue={40} />
    </div>
  );
}

function Controlled() {
  const [value, setValue] = useState(65);
  return (
    <div className="max-w-sm space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span id="slider-zoom-label" className="font-medium">
          Zoom
        </span>
        <span className="text-muted-foreground tabular-nums">{value}%</span>
      </div>
      <Slider<number> thumbLabel="Zoom" aria-labelledby="slider-zoom-label" value={value} onValueChange={setValue} min={25} max={200} step={5} />
    </div>
  );
}

function Range() {
  const [range, setRange] = useState<number[]>([120, 480]);
  return (
    <div className="max-w-sm space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span id="slider-price-label" className="font-medium">
          Price range
        </span>
        <span className="text-muted-foreground tabular-nums">
          ${range[0]} – ${range[1]}
        </span>
      </div>
      <Slider<number[]>
        thumbLabel={(index) => (index === 0 ? 'Minimum price' : 'Maximum price')}
        aria-labelledby="slider-price-label"
        value={range}
        onValueChange={setRange}
        min={0}
        max={600}
        step={10}
        minStepsBetweenThumbs={2}
      />
    </div>
  );
}

function ThreeThumbs() {
  return (
    <div className="max-w-sm">
      <Slider
        aria-label="Gradient stops"
        thumbLabel={(index) => ['Low stop', 'Mid stop', 'High stop'][index] ?? 'Stop'}
        defaultValue={[10, 50, 90]}
      />
    </div>
  );
}

function Steps() {
  const [value, setValue] = useState(2);
  return (
    <div className="max-w-sm space-y-3">
      <Slider<number> thumbLabel="Quality" aria-label="Quality" value={value} onValueChange={setValue} min={0} max={4} step={1} />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Draft</span>
        <span>Low</span>
        <span>Medium</span>
        <span>High</span>
        <span>Print</span>
      </div>
    </div>
  );
}

function Vertical() {
  return (
    <div className="flex h-48 items-stretch gap-10">
      <Slider thumbLabel="Bass" orientation="vertical" defaultValue={30} />
      <Slider thumbLabel="Mid" orientation="vertical" defaultValue={60} />
      <Slider
        aria-label="Treble range"
        thumbLabel={(index) => (index === 0 ? 'Treble minimum' : 'Treble maximum')}
        orientation="vertical"
        defaultValue={[20, 75]}
      />
    </div>
  );
}

function States() {
  return (
    <div className="max-w-sm space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Disabled</p>
        <Slider thumbLabel="Disabled slider" aria-label="Disabled slider" defaultValue={50} disabled />
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Read-only</p>
        <Slider thumbLabel="Read-only slider" aria-label="Read-only slider" defaultValue={70} readOnly />
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">At the minimum and at the maximum</p>
        <Slider thumbLabel="Minimum" aria-label="Minimum" defaultValue={0} />
        <Slider thumbLabel="Maximum" aria-label="Maximum" defaultValue={100} />
      </div>
    </div>
  );
}

function VolumeControl() {
  const [volume, setVolume] = useState(35);
  const [committed, setCommitted] = useState(35);
  return (
    <div className="max-w-sm space-y-2">
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <Volume2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <Slider<number> thumbLabel="Volume" aria-label="Volume" value={volume} onValueChange={setVolume} onValueCommit={setCommitted} />
        <span className="w-8 text-end text-sm tabular-nums">{volume}</span>
      </div>
      <p className="text-xs text-muted-foreground">Saved on release: {committed}</p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Slider',
  description: 'Picks a number, or a range, by dragging. One thumb per value.',
  covers: ['Slider'],
  stories: [
    { name: 'Uncontrolled', render: Uncontrolled },
    { name: 'Controlled', description: 'With `min`, `max` and `step`.', render: Controlled },
    { name: 'Range', description: 'An array value renders two thumbs that keep two steps apart.', render: Range },
    { name: 'Three thumbs', render: ThreeThumbs },
    { name: 'Steps', render: Steps },
    { name: 'Vertical', render: Vertical },
    { name: 'States', render: States },
    { name: 'Volume control', description: '`onValueCommit` reports once, when the drag ends.', render: VolumeControl },
  ],
});
