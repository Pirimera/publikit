export interface DynamicBarPanelLabels {
  now: string;
  next: string;
  recent: string;
  filter: string;
  empty: string;
}

export const DEFAULT_DYNAMIC_BAR_PANEL_LABELS: DynamicBarPanelLabels = {
  now: 'Now',
  next: 'Next',
  recent: 'Recent',
  filter: 'Filter pages',
  empty: 'No matching pages',
};

export interface DynamicBarClockLabels {
  clock: string;
  startingNow: string;
  upcoming: (vars: { title: string; time: string }) => string;
}

export const DEFAULT_DYNAMIC_BAR_CLOCK_LABELS: DynamicBarClockLabels = {
  clock: 'Date and time',
  startingNow: 'Now',
  upcoming: ({ title, time }) => `${title} at ${time}`,
};

export interface DynamicBarCapsuleContentLabels {
  /** Label shown in the capsule while the host is offline. */
  offline: string;
  /** Accessible name of the panel and the trigger's screen-reader suffix. */
  openPanel: string;
}

export const DEFAULT_DYNAMIC_BAR_CAPSULE_CONTENT_LABELS: DynamicBarCapsuleContentLabels = {
  offline: 'Offline',
  openPanel: 'Open the activity panel',
};
