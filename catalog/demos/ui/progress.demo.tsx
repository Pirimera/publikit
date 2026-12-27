import { useEffect, useState } from 'react';
import { Button, Progress, ProgressLabel, ProgressValue } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VALUES = [0, 25, 60, 100] as const;

function Values() {
  return (
    <div className="grid max-w-md gap-4">
      {VALUES.map((value) => (
        <div key={value} className="grid gap-1.5">
          <span className="text-xs text-muted-foreground">{value}%</span>
          <Progress value={value} aria-label={`Upload at ${value} percent`} />
        </div>
      ))}
    </div>
  );
}

function Indeterminate() {
  return (
    <div className="grid max-w-md gap-4">
      <Progress value={null} aria-label="Preparing upload" />
      <Progress value={null} trackClassName="h-1" aria-label="Loading" />
    </div>
  );
}

function Bounds() {
  return (
    <div className="grid max-w-md gap-4">
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">3 of 12 files (`max={'{12}'}`)</span>
        <Progress value={3} max={12} aria-label="Files uploaded" getValueLabel={(value) => `${value ?? 0} of 12 files`} />
      </div>
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">Between 50 and 150, at 75</span>
        <Progress value={75} min={50} max={150} aria-label="Calibration" />
      </div>
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">Value above `max` (140 of 100)</span>
        <Progress value={140} aria-label="Over the limit" />
      </div>
    </div>
  );
}

function Sizes() {
  return (
    <div className="grid max-w-md gap-4">
      <Progress value={40} trackClassName="h-1" aria-label="Thin" />
      <Progress value={40} trackClassName="h-2" aria-label="Small" />
      <Progress value={40} aria-label="Default" />
      <Progress value={40} trackClassName="h-6 rounded-md" aria-label="Tall with square corners" />
      <Progress value={40} className="w-24" aria-label="Narrow" />
    </div>
  );
}

function Upload() {
  const [value, setValue] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setValue((current) => {
        const next = Math.min(100, current + 7);
        if (next === 100) {
          setRunning(false);
        }
        return next;
      });
    }, 300);
    return () => window.clearInterval(timer);
  }, [running]);

  return (
    <div className="grid max-w-md gap-3">
      <Progress value={value} trackClassName="h-2">
        <ProgressLabel>{value === 100 ? 'Uploaded front-page.pdf' : 'Uploading front-page.pdf'}</ProgressLabel>
        <ProgressValue />
      </Progress>
      <div className="flex gap-2">
        <Button size="sm" disabled={running || value === 100} onClick={() => setRunning(true)}>
          {value > 0 && value < 100 ? 'Resume' : 'Start'}
        </Button>
        <Button size="sm" variant="outline" disabled={!running} onClick={() => setRunning(false)}>
          Pause
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setRunning(false);
            setValue(0);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Progress',
  description: 'How far a task has come, as a bar. For a ring use `ProgressRing`.',
  covers: ['Progress', 'ProgressLabel', 'ProgressValue'],
  stories: [
    { name: 'Values', render: Values },
    {
      name: 'Indeterminate',
      description: '`value={null}`: a segment sweeps from start to end (mirrored in RTL); a pulse under reduced motion.',
      render: Indeterminate,
    },
    { name: 'Bounds', description: '`min`, `max` and a value label for screen readers.', render: Bounds },
    { name: 'Sizes', description: 'Bar height and radius come from `trackClassName`, width from `className`.', render: Sizes },
    { name: 'Upload', description: 'A controlled value that changes over time, with `ProgressLabel` and `ProgressValue`.', render: Upload },
  ],
});
