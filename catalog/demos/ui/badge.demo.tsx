import { Bell, Check, Inbox, Mail } from 'lucide-react';
import { Badge, Button } from '@publikit/ui';
import { defineDemo } from '../../kit';

const VARIANTS = ['default', 'count', 'status', 'destructive', 'outline'] as const;
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const POSITIONS = ['top-end', 'top-start', 'bottom-end', 'bottom-start'] as const;

function Variants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant} size="md">
          {variant}
        </Badge>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {SIZES.map((size) => (
        <Badge key={size} variant="count" size={size} value={8} aria-label={`8 unread (${size})`} />
      ))}
      {SIZES.map((size) => (
        <Badge key={size} variant="status" size={size}>
          {size}
        </Badge>
      ))}
    </div>
  );
}

function Numbers() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
      <Badge variant="count" size="md" value={5} />
      <Badge variant="count" size="md" value={99} />
      <span>100 becomes</span>
      <Badge variant="count" size="md" value={100} />
      <span>0 is hidden</span>
      <Badge variant="count" size="md" value={0} />
      <span>unless showZero</span>
      <Badge variant="count" size="md" value={0} showZero />
    </div>
  );
}

function Positions() {
  return (
    <div className="flex flex-wrap items-center gap-8 p-2">
      {POSITIONS.map((position) => (
        <div key={position} className="relative inline-flex">
          <Bell className="h-6 w-6" aria-hidden />
          <Badge variant="count" value={3} position={position} aria-label={`3 notifications (${position})`} />
        </div>
      ))}
    </div>
  );
}

function CustomContent() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="status" size="md">
        <Check className="h-3 w-3" />
        Verified
      </Badge>
      <Badge variant="outline" size="md" aria-label="Beta feature">
        Beta
      </Badge>
      <Badge variant="default" size="md" classNames={{ root: 'rounded-md', content: 'uppercase tracking-wide' }}>
        Custom classNames
      </Badge>
    </div>
  );
}

function InContext() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline">
        <Inbox />
        Inbox
        <Badge variant="count" value={12} aria-label="12 unread" />
      </Button>
      <Button variant="outline" size="icon" aria-label="Mail, 99+ unread" className="relative">
        <Mail />
        <Badge variant="count" value={128} position="top-end" aria-hidden />
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Badge',
  description: 'Counts and icon-corner overlays. Text labels are `Pill`.',
  covers: ['Badge'],
  stories: [
    { name: 'Variants', render: Variants },
    { name: 'Sizes', render: Sizes },
    { name: 'Number formatting', description: 'Values above 99 show as 99+; zero is hidden unless `showZero`.', render: Numbers },
    { name: 'Positions', description: 'Absolute positions anchor to a `relative` parent.', render: Positions },
    { name: 'Custom content and classNames', render: CustomContent },
    { name: 'In context', render: InContext },
  ],
});
