import { useState, type CSSProperties } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Slider } from '@publikit/ui';
import { defineDemo } from '../../kit';

const STEPS = [
  ['rounded-sm', 'calc(var(--radius) - 4px)'],
  ['rounded-md', 'calc(var(--radius) - 2px)'],
  ['rounded-lg', 'var(--radius)'],
  ['rounded-xl', '0.75rem'],
  ['rounded-full', '9999px'],
] as const;

function Scale() {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
      {STEPS.map(([utility, value]) => (
        <li key={utility} className="space-y-2">
          <div className={`${utility} aspect-square border-2 border-primary bg-accent`} />
          <p dir="ltr" className="text-start font-mono text-xs">
            {utility}
          </p>
          <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
            {value}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Adjustable() {
  const [radius, setRadius] = useState(8);
  return (
    <div className="space-y-6">
      <div className="max-w-xs space-y-2">
        <Label htmlFor="radius-slider">
          <span dir="ltr">--radius: {radius / 16}rem</span>
        </Label>
        <Slider
          id="radius-slider"
          aria-label="Radius"
          min={0}
          max={20}
          step={1}
          value={[radius]}
          onValueChange={(value) => setRadius(Array.isArray(value) ? value[0] : value)}
        />
      </div>
      {/* `--radius` is a plain custom property, so a subtree can set its own. */}
      <div style={{ '--radius': `${radius / 16}rem` } as CSSProperties} className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Morning edition</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input aria-label="Headline" defaultValue="Budget vote delayed until spring" />
            <div className="flex gap-2">
              <Button>Publish</Button>
              <Button variant="outline">Preview</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default defineDemo({
  kind: 'foundation',
  entry: '@publikit/ui',
  title: 'Radius',
  description: 'One token, `--radius`, sets the corners; the smaller steps derive from it.',
  covers: [],
  stories: [
    { name: 'Scale', render: Scale },
    { name: 'Adjustable', description: 'Set `--radius` on any element and everything inside follows.', render: Adjustable },
  ],
});
