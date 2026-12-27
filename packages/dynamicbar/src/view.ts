import type { LiveActivity, LiveActivityPeek } from '@publikit/live-activity';
import type { DynamicBarTone } from './tones';

export type DynamicBarView =
  | { kind: 'peek'; peek: LiveActivityPeek }
  | { kind: 'offline' }
  | { kind: 'activity'; activity: LiveActivity; more: number }
  | { kind: 'section' };

/**
 * Priority: activities that request an expanded panel (e.g. incoming call)
 * beat peeks; then peek → offline → top activity → section.
 */
export function resolveDynamicBarView(
  peek: LiveActivityPeek | null,
  online: boolean,
  activities: readonly LiveActivity[],
): DynamicBarView {
  const top = activities[0];
  const expanded = activities.find((entry) => entry.expandPanel);
  if (expanded) return { kind: 'activity', activity: expanded, more: activities.length - 1 };
  if (peek) return { kind: 'peek', peek };
  if (!online) return { kind: 'offline' };
  if (top) return { kind: 'activity', activity: top, more: activities.length - 1 };
  return { kind: 'section' };
}

/** Stable key per view so a swap replays the enter animation. */
export function dynamicBarViewKey(view: DynamicBarView, sectionKey: string): string {
  switch (view.kind) {
    case 'peek':
      return `peek:${view.peek.id}`;
    case 'offline':
      return 'offline';
    case 'activity':
      return `activity:${view.activity.id}`;
    case 'section':
      return `section:${sectionKey}`;
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}

export function dynamicBarViewTone(view: DynamicBarView): DynamicBarTone {
  switch (view.kind) {
    case 'peek':
      return view.peek.tone;
    case 'offline':
      return 'warning';
    case 'activity':
      return view.activity.tone;
    case 'section':
      return 'brand';
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}
