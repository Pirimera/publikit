import { Avatar, AvatarFallback, AvatarImage } from '@publikit/ui';
import { cn } from '@publikit/utils';
import type { LiveActivityPeek, LiveActivityTone } from './types';

/** The fallback badge carries the peek's tone. */
const toneBadgeClassName: Record<LiveActivityTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  live: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/10 text-warning',
};

export function PeekToastCard({ peek, onDismiss }: { peek: LiveActivityPeek; onDismiss: () => void }) {
  const Icon = peek.icon;
  const content = (
    <>
      <Avatar className="h-10 w-10 shrink-0">
        {peek.avatarUrl && <AvatarImage src={peek.avatarUrl} alt="" />}
        <AvatarFallback className={toneBadgeClassName[peek.tone]}>
          <span aria-hidden><Icon className="h-4 w-4" /></span>
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate text-sm font-semibold">{peek.title}</span>
        {peek.body && <span className="mt-0.5 line-clamp-2 wrap-anywhere text-xs text-muted-foreground">{peek.body}</span>}
      </span>
    </>
  );
  const className =
    'flex w-full min-w-0 max-w-sm items-start gap-3 rounded-lg border border-border bg-background/95 p-3 shadow-lg backdrop-blur-sm';

  if (!peek.onOpen) {
    return (
      <div role="status" className={className}>
        {content}
      </div>
    );
  }
  const open = peek.onOpen;
  return (
    <button
      type="button"
      onClick={() => {
        try {
          open();
        } finally {
          onDismiss();
        }
      }}
      className={cn(className, 'cursor-pointer transition-colors hover:bg-accent focus-visible:outline-none motion-reduce:transition-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-ring')}
    >
      {content}
    </button>
  );
}
