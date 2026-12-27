import { useEffect, useState } from 'react';
import { Button, ProgressRing } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VALUES = [0, 25, 50, 75, 100];

function Values() {
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      {VALUES.map((value) => (
        <span key={value} className="inline-flex items-center gap-2">
          <ProgressRing value={value} label={`${value}% complete`} />
          {value}%
        </span>
      ))}
    </div>
  );
}

function Clamped() {
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      <span className="inline-flex items-center gap-2">
        <ProgressRing value={-20} label="Below range" />
        -20 → 0
      </span>
      <span className="inline-flex items-center gap-2">
        <ProgressRing value={140} label="Above range" />
        140 → 100
      </span>
    </div>
  );
}

function Indeterminate() {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <ProgressRing value={null} label="Preparing the export" />
      Preparing the export…
    </span>
  );
}

function Scaled() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ProgressRing value={60} label="Default size" />
      <ProgressRing value={60} label="Medium" className="h-6 w-6" />
      <ProgressRing value={60} label="Large" className="h-12 w-12" />
      <ProgressRing
        value={60}
        label="Custom colours"
        classNames={{ root: 'h-12 w-12', track: 'stroke-destructive/20', indicator: 'stroke-destructive' }}
      />
    </div>
  );
}

function Upload() {
  const [value, setValue] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = window.setInterval(() => {
      setValue((current) => {
        if (current >= 100) {
          setRunning(false);
          return 100;
        }
        return current + 5;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="inline-flex w-56 items-center gap-2 rounded-md border border-border px-3 py-2">
        <ProgressRing value={value} label="Uploading press-kit.zip" />
        <span className="min-w-0 flex-1 truncate">press-kit.zip</span>
        <span className="tabular-nums text-muted-foreground">{value}%</span>
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setValue(0);
          setRunning(true);
        }}
      >
        {value === 0 ? 'Start upload' : 'Restart'}
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Progress Ring',
  description: 'A compact circular progress indicator, icon-sized by default.',
  covers: ['ProgressRing'],
  stories: [
    { name: 'Values', render: Values },
    { name: 'Out-of-range values are clamped', render: Clamped },
    { name: 'Indeterminate', description: '`value={null}` for work whose length is unknown.', render: Indeterminate },
    { name: 'Scale and classNames', render: Scaled },
    { name: 'Upload row', render: Upload },
  ],
});
