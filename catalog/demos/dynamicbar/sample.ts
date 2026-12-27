import { CalendarDays, CloudUpload, FileText, Home, Inbox, ListChecks, Phone, PhoneOff, Radio, Settings, Users } from 'lucide-react';
import type { DynamicBarPanelLabels, DynamicBarRecentPage, DynamicBarTone } from '@publikit/dynamicbar';
import type { LiveActivity, LiveCountdown } from '@publikit/live-activity';
import { placeholderImage } from '../../kit';

export const TONES: readonly DynamicBarTone[] = ['brand', 'primary', 'success', 'live', 'warning'];

export const PANEL_LABELS: DynamicBarPanelLabels = {
  now: 'Now',
  next: 'Next',
  recent: 'Recent',
  filter: 'Filter pages',
  empty: 'No recent pages',
};

export const RECENT_PAGES: readonly DynamicBarRecentPage[] = [
  { id: 'home', path: '/home', label: 'Home', icon: Home },
  { id: 'tasks', path: '/tasks', label: 'Tasks', icon: ListChecks },
  { id: 'calendar', path: '/calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'docs', path: '/docs', label: 'Docs', icon: FileText },
  { id: 'inbox', path: '/inbox', label: 'Inbox', icon: Inbox },
  { id: 'people', path: '/settings/people', label: 'People and teams', icon: Users },
  { id: 'settings', path: '/settings', label: 'Settings', icon: Settings },
];

const noop = () => undefined;

/** A fixed origin a few minutes back, so the elapsed counter shows a real value. */
export function minutesAgo(minutes: number): number {
  return Date.now() - minutes * 60_000;
}

export function minutesFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export function callActivity(): LiveActivity {
  return {
    id: 'call',
    priority: 100,
    tone: 'success',
    icon: Phone,
    title: 'Weekly planning',
    detail: '4 participants',
    since: minutesAgo(12),
    avatarUrl: placeholderImage(64, 64, 'WP', 150),
    onOpen: noop,
    actions: [{ id: 'leave', label: 'Leave', icon: PhoneOff, onSelect: noop, destructive: true }],
  };
}

export function uploadActivity(progress = 62): LiveActivity {
  return {
    id: 'upload',
    priority: 50,
    tone: 'primary',
    icon: CloudUpload,
    title: 'Uploading 3 files',
    detail: 'quarterly-report.pdf',
    progress,
    onOpen: noop,
  };
}

export function broadcastActivity(): LiveActivity {
  return {
    id: 'broadcast',
    priority: 75,
    tone: 'live',
    icon: Radio,
    title: 'Evening bulletin is on air',
    since: minutesAgo(47),
  };
}

export function incomingCallActivity(): LiveActivity {
  return {
    id: 'incoming',
    priority: 125,
    tone: 'success',
    icon: Phone,
    title: 'Dana Whitfield',
    detail: 'Incoming call',
    avatarUrl: placeholderImage(64, 64, 'DW', 20),
    expandPanel: true,
    actions: [
      { id: 'accept', label: 'Accept', icon: Phone, onSelect: noop },
      { id: 'decline', label: 'Decline', icon: PhoneOff, onSelect: noop, destructive: true },
    ],
  };
}

export function nextMeeting(minutes = 25): LiveCountdown {
  return { id: 'meeting', title: 'Design review', startsAt: minutesFromNow(minutes), onOpen: noop };
}
