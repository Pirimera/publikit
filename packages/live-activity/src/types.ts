import type { ComponentType } from 'react';

export type LiveActivityTone = 'primary' | 'success' | 'live' | 'warning';

/** Any icon that accepts an optional `className` (Lucide, custom SVG, …). */
export type LiveActivityIcon = ComponentType<{ className?: string }>;

/** Higher wins the compact presenter slot; ties keep publish order. */
export const LIVE_ACTIVITY_PRIORITY = {
  /** Incoming ring — above an already-joined call. */
  urgent: 125,
  critical: 100,
  high: 75,
  normal: 50,
  low: 10,
} as const;

export interface LiveActivityAction {
  id: string;
  label: string;
  icon: LiveActivityIcon;
  onSelect: () => void;
  destructive?: boolean;
}

/**
 * Ongoing work the user should see from anywhere in the app (call, upload,
 * broadcast, pending update). Publishers pass already-translated strings.
 */
export interface LiveActivity {
  id: string;
  priority: number;
  tone: LiveActivityTone;
  icon: LiveActivityIcon;
  title: string;
  detail?: string;
  /** Origin of a live elapsed-time counter (ISO string or epoch ms). */
  since?: string | number;
  /** Determinate progress, 0–100. */
  progress?: number;
  avatarUrl?: string | null;
  onOpen?: () => void;
  /** At most two are shown in the compact presenter. */
  actions?: readonly LiveActivityAction[];
  /**
   * When true, the presenter opens its expanded panel on first appearance and
   * closes it when this flag leaves the snapshot (e.g. incoming call answered).
   * While present, the panel stays in focus mode (no recent-pages chrome) and
   * peeks are held (timer paused) until it clears.
   */
  expandPanel?: boolean;
}

/** Short-lived announcement (new message, push) that expands the presenter briefly. */
export interface LiveActivityPeek {
  id: string;
  tone: LiveActivityTone;
  icon: LiveActivityIcon;
  title: string;
  body?: string;
  avatarUrl?: string | null;
  onOpen?: () => void;
}

/** Next scheduled event; the presenter shows a countdown for the soonest one. */
export interface LiveCountdown {
  id: string;
  title: string;
  /** Start time (ISO string or epoch ms). */
  startsAt: string | number;
  onOpen?: () => void;
}

export interface LiveActivitySnapshot {
  activities: readonly LiveActivity[];
  peek: LiveActivityPeek | null;
  countdown: LiveCountdown | null;
}

/** Parses an ISO string or epoch ms; `NaN` when invalid. */
export function parseLiveInstant(value: string | number): number {
  return typeof value === 'number' ? new Date(value).getTime() : Date.parse(value);
}

/**
 * How long after `startsAt` a countdown stays in the snapshot / clock chip
 * as “starting now” before it drops. Shared with `@publikit/dynamicbar`.
 */
export const LIVE_COUNTDOWN_GRACE_MS = 5 * 60_000;
