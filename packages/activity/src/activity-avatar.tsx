import { Avatar, AvatarFallback, AvatarImage } from '@publikit/ui';
import { cn } from '@publikit/utils';
import { actorInitials, type ActivityActor } from './types';

export type ActivityAvatarSize = 'sm' | 'md';

const SIZE_CLASS: Record<ActivityAvatarSize, string> = {
  sm: 'size-6 text-xs',
  md: 'size-7 text-xs',
};

export interface ActivityAvatarProps {
  actor: ActivityActor;
  /** `sm` 24px (lists), `md` 28px (comments, composer). Default `md`. */
  size?: ActivityAvatarSize;
  className?: string;
}

/** Decorative: the actor's name is always written next to it. */
export function ActivityAvatar({ actor, size = 'md', className }: ActivityAvatarProps) {
  return (
    <Avatar aria-hidden className={cn('ring-2 ring-background', SIZE_CLASS[size], className)}>
      <AvatarImage src={actor.avatarUrl} alt="" />
      <AvatarFallback className="bg-primary/10 font-medium text-foreground">
        {actorInitials(actor.name, actor.initials)}
      </AvatarFallback>
    </Avatar>
  );
}
