import { describe, expect, it } from 'bun:test';
import { MAX_RECENT_PAGES, recordRecentPage } from '../src/recentPages';

describe('recordRecentPage', () => {
  it('puts the visit first and keeps one entry per section', () => {
    const pages = recordRecentPage(
      [
        { sectionKey: 'feed', path: '/a/feed' },
        { sectionKey: 'tasks', path: '/a/tasks' },
      ],
      { sectionKey: 'tasks', path: '/a/tasks?view=board' },
    );
    expect(pages).toEqual([
      { sectionKey: 'tasks', path: '/a/tasks?view=board' },
      { sectionKey: 'feed', path: '/a/feed' },
    ]);
  });

  it('returns the same list for a repeated visit', () => {
    const pages = [{ sectionKey: 'feed', path: '/a/feed' }];
    expect(recordRecentPage(pages, { sectionKey: 'feed', path: '/a/feed' })).toBe(pages);
  });

  it('caps the history', () => {
    let pages = recordRecentPage([], { sectionKey: 's0', path: '/0' });
    for (let i = 1; i <= MAX_RECENT_PAGES + 2; i += 1) {
      pages = recordRecentPage(pages, { sectionKey: `s${i}`, path: `/${i}` });
    }
    expect(pages).toHaveLength(MAX_RECENT_PAGES);
    expect(pages[0]?.sectionKey).toBe(`s${MAX_RECENT_PAGES + 2}`);
  });
});
