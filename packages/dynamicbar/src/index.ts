/**
 * @publikit/dynamicbar — compact live chrome (capsule, clock, expandable panel).
 *
 * Pair with `@publikit/live-activity`. Hosts inject copy and route labels;
 * import `./styles.css` (or `@publikit/dynamicbar/styles.css`) once for orbit animations.
 *
 * @packageDocumentation
 */

export { DynamicBarCapsule, dynamicBarTriggerClassName } from './DynamicBarCapsule';
export type { DynamicBarCapsuleProps } from './DynamicBarCapsule';

export { DynamicBarCapsuleContent } from './DynamicBarCapsuleContent';
export type { DynamicBarCapsuleContentProps, DynamicBarSection } from './DynamicBarCapsuleContent';

export type { DynamicBarIcon } from './icons';

export { DynamicBarClock } from './DynamicBarClock';
export type { DynamicBarClockProps } from './DynamicBarClock';
export {
  DEFAULT_DYNAMIC_BAR_CAPSULE_CONTENT_LABELS,
  DEFAULT_DYNAMIC_BAR_CLOCK_LABELS,
  DEFAULT_DYNAMIC_BAR_PANEL_LABELS,
} from './labels';
export type { DynamicBarCapsuleContentLabels, DynamicBarClockLabels, DynamicBarPanelLabels } from './labels';

export { DynamicBarPanel } from './DynamicBarPanel';
export type {
  DynamicBarPanelProps,
  DynamicBarRecentPage,
} from './DynamicBarPanel';

export { DynamicBarPanelHalo } from './DynamicBarPanelHalo';
export { DynamicBarPanelChrome } from './DynamicBarPanelChrome';
export { applyDynamicBarPanelMorph, useDynamicBarPanelMorph } from './panelMorph';
export type { DynamicBarPanelAlign } from './panelMorph';

export {
  ActivityActionButton,
  ActivityAvatar,
  ElapsedTime,
  ToneDot,
  ToneIcon,
} from './parts';

export {
  dynamicBarBorderClassName,
  dynamicBarHaloClassName,
  dynamicBarPanelBodyClassName,
  dynamicBarPanelHaloClassName,
  dynamicBarPanelMotionClassName,
  dynamicBarPanelPopupClassName,
  dynamicBarPanelGlowClassName,
} from './tones';
export type { DynamicBarTone } from './tones';

export {
  dynamicBarViewKey,
  dynamicBarViewTone,
  resolveDynamicBarView,
} from './view';
export type { DynamicBarView } from './view';

export {
  getWindowControlsEdge,
  measureTitlebarArea,
  resetWindowControlsEdgeCache,
  resolveWindowControlsEdge,
  subscribeWindowControlsEdge,
} from './windowControlsEdge';
export type { WindowControlsEdge } from './windowControlsEdge';

export { MAX_RECENT_PAGES, recordRecentPage } from './recentPages';
export type { DynamicBarRecentVisit } from './recentPages';
