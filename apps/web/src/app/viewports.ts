/**
 * Frame sizes the toolbar offers. `null` fills the available space.
 * Mobile is a phone: shorter than the shell, with a home-indicator inset the
 * frame applies as `--safe-area-bottom`.
 */
export const VIEWPORTS = [
  { id: 'full', label: 'Full', width: null, height: null, safeAreaBottom: 0 },
  { id: 'tablet', label: '768', width: 768, height: null, safeAreaBottom: 0 },
  { id: 'mobile', label: '390', width: 390, height: 720, safeAreaBottom: 34 },
] as const;

export type ViewportId = (typeof VIEWPORTS)[number]['id'];
