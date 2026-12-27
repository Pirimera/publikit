import { useState } from 'react';
import { Bold, Bookmark, Italic, Pin, Star, Underline } from 'lucide-react';
import { Toggle, toggleVariants } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'outline'] as const;
const SIZES = ['sm', 'default', 'lg'] as const;

function Variants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Toggle key={variant} variant={variant} aria-label={`Bold (${variant})`}>
          <Bold />
        </Toggle>
      ))}
      {VARIANTS.map((variant) => (
        <Toggle key={variant} variant={variant} defaultPressed>
          <Italic />
          {variant}, pressed
        </Toggle>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <div className="space-y-4">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-3">
          {SIZES.map((size) => (
            <Toggle key={size} variant={variant} size={size}>
              <Underline />
              {size}
            </Toggle>
          ))}
          {SIZES.map((size) => (
            <Toggle key={size} variant={variant} size={size} aria-label={`Underline (${size})`}>
              <Underline />
            </Toggle>
          ))}
        </div>
      ))}
    </div>
  );
}

function Controlled() {
  const [pinned, setPinned] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <Toggle variant="outline" pressed={pinned} onPressedChange={setPinned}>
        <Pin />
        {pinned ? 'Pinned' : 'Pin'}
      </Toggle>
      <span className="text-sm text-muted-foreground">{pinned ? 'Stays at the top of the list.' : 'Not pinned.'}</span>
    </div>
  );
}

function States() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Toggle disabled>
        <Star />
        Disabled
      </Toggle>
      <Toggle disabled defaultPressed variant="outline">
        <Star />
        Disabled, pressed
      </Toggle>
      <Toggle aria-invalid="true" variant="outline">
        <Star />
        Invalid
      </Toggle>
    </div>
  );
}

function VariantsOnAnotherElement() {
  return (
    <a
      href="#saved"
      aria-current="page"
      className={cn(toggleVariants({ variant: 'outline', size: 'lg' }), 'aria-[current=page]:bg-muted')}
    >
      <Bookmark />
      Saved items
    </a>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Toggle',
  description: 'A button that stays pressed. For a set of them, use Toggle Group.',
  covers: ['Toggle', 'toggleVariants'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'Sizes', description: 'With text, then icon-only, for each variant.', render: Sizes },
    { name: 'Controlled', render: Controlled },
    { name: 'States', render: States },
    {
      name: 'Variants on another element',
      description: '`toggleVariants` gives a link the toggle look.',
      render: VariantsOnAnotherElement,
    },
  ],
});
