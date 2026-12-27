import { Download, Plus, Trash2 } from 'lucide-react';
import { Button } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'link', 'destructive', 'toolbar', 'glow', 'panel'] as const;
const TEXT_SIZES = ['lg', 'default', 'sm', 'xs', 'compact'] as const;
const ICON_SIZES = ['icon', 'icon-sm', 'icon-xs'] as const;

function Variants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {TEXT_SIZES.map((size) => (
          <Button key={size} size={size}>
            <Plus />
            {size}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {ICON_SIZES.map((size) => (
          <Button key={size} size={size} variant="outline" aria-label={`Add (${size})`}>
            <Plus />
          </Button>
        ))}
      </div>
    </div>
  );
}

function States() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled>Disabled</Button>
      <Button variant="outline" disabled>
        Disabled outline
      </Button>
      <Button variant="destructive">
        <Trash2 />
        Delete
      </Button>
    </div>
  );
}

function AsLink() {
  return (
    <Button variant="outline" render={<a href="#download" />}>
      <Download />
      Download
    </Button>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Button',
  description: 'The action control. Variant sets emphasis, size sets density; icons size themselves from the button size.',
  covers: ['Button'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'Sizes', description: 'Text sizes with a leading icon, then the square icon-only sizes.', render: Sizes },
    { name: 'States', render: States },
    {
      name: 'As a link',
      description: 'The `render` prop swaps the element and keeps the button styling.',
      render: AsLink,
    },
  ],
});
