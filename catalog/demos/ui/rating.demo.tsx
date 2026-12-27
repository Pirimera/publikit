import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Rating } from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIZES = ['sm', 'md', 'lg'] as const;

function Basic() {
  const [value, setValue] = useState<number | undefined>(3);
  return (
    <div className="space-y-2">
      <Rating value={value} onValueChange={setValue} aria-label="Rating" />
      <p className="text-sm text-muted-foreground">Value: {value ?? 'none'}. Click the current star to clear it.</p>
    </div>
  );
}

function Sizes() {
  const [value, setValue] = useState<number | undefined>(4);
  return (
    <div className="flex flex-wrap items-center gap-6">
      {SIZES.map((size) => (
        <Rating key={size} value={value} onValueChange={setValue} size={size} aria-label={`Rating (${size})`} />
      ))}
    </div>
  );
}

function Options() {
  const [ten, setTen] = useState<number | undefined>(7);
  const [fixed, setFixed] = useState<number | undefined>(2);
  const [plain, setPlain] = useState<number | undefined>(5);
  return (
    <div className="grid max-w-lg grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">max 10</span>
      <Rating value={ten} onValueChange={setTen} max={10} aria-label="Score out of ten" />
      <span className="text-muted-foreground">not clearable</span>
      <Rating value={fixed} onValueChange={setFixed} clearable={false} aria-label="Required rating" />
      <span className="text-muted-foreground">without the value text</span>
      <Rating value={plain} onValueChange={setPlain} showValue={false} aria-label="Rating without text" />
    </div>
  );
}

function States() {
  const [empty, setEmpty] = useState<number | undefined>();
  return (
    <div className="grid max-w-lg grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">empty</span>
      <Rating value={empty} onValueChange={setEmpty} aria-label="Empty rating" />
      <span className="text-muted-foreground">disabled</span>
      <Rating value={3} onValueChange={() => undefined} disabled aria-label="Disabled rating" />
      <span className="text-muted-foreground">disabled, empty</span>
      <Rating onValueChange={() => undefined} disabled aria-label="Disabled empty rating" />
    </div>
  );
}

function Customized() {
  const [value, setValue] = useState<number | undefined>(2);
  return (
    <Rating
      value={value}
      onValueChange={setValue}
      aria-label="How much do you like it?"
      labels={{ item: '{value} of {max} hearts' }}
      slots={{ icon: Heart }}
      classNames={{
        root: 'gap-3',
        itemFilled: 'text-destructive hover:text-destructive/80',
        itemEmpty: 'text-muted-foreground/40 hover:text-destructive/40',
        icon: 'h-6 w-6',
        value: 'text-sm font-medium text-foreground',
      }}
    />
  );
}

function Review() {
  const [value, setValue] = useState<number | undefined>();
  return (
    <div className="max-w-sm space-y-2 rounded-lg border border-border p-4">
      <p className="text-sm font-medium">
        How was the briefing?
      </p>
      <Rating value={value} onValueChange={setValue} size="lg" aria-label="How was the briefing?" />
      <p className="text-xs text-muted-foreground">
        {value === undefined ? 'Not rated yet.' : value >= 4 ? 'Glad it helped.' : 'Thanks, we will improve it.'}
      </p>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Rating',
  description: 'A star rating as a radio group: arrow keys move between stars and pressing the current star clears it.',
  covers: ['Rating'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Sizes', render: Sizes },
    { name: 'Options', render: Options },
    { name: 'States', render: States },
    { name: 'Labels, slots and classNames', render: Customized },
    { name: 'In a review form', render: Review },
  ],
});
