/** Up to two initials from a display name, `?` when there is none. */
export function actorInitials(name: string, initials?: string): string {
  if (initials) return initials;
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.match(/^.\p{M}*/u)?.[0])
      .join('')
      .toLocaleUpperCase() || '?'
  );
}

export type ActivityTimelineFilter = 'all' | 'comments' | 'activity';

export type ActivityTimelineLayout = 'sidebar' | 'inline';

export type ActivityTimelineOrder = 'oldest-first' | 'newest-first';

export interface ActivityActor {
  name: string;
  initials?: string;
  avatarUrl?: string;
}

export interface ActivityMentionCandidate extends ActivityActor {
  id: string;
  subtitle?: string;
}
