export interface DynamicBarRecentVisit {
  /** Stable section / area key (one entry per key). */
  sectionKey: string;
  /** Last visited path (with search) inside that section. */
  path: string;
}

export const MAX_RECENT_PAGES = 8;

/** Newest first, one entry per section (the latest path wins). */
export function recordRecentPage(
  pages: readonly DynamicBarRecentVisit[],
  visit: DynamicBarRecentVisit,
): readonly DynamicBarRecentVisit[] {
  if (pages[0]?.sectionKey === visit.sectionKey && pages[0].path === visit.path) return pages;
  return [visit, ...pages.filter((page) => page.sectionKey !== visit.sectionKey)].slice(0, MAX_RECENT_PAGES);
}
