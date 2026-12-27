import { describe, expect, it } from 'bun:test';
import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { NavigationRail } from '../src/components/NavigationRail';
import { createNavConfig, createNavItem } from './test-utils';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom has no real layout/paint; contrast checks are not meaningful here.
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('NavigationRail a11y and RTL', () => {
  it('has no serious axe violations for a filled rail', async () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/', pinned: true }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed', pinned: true }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
      createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks' }),
      createNavItem({ id: 'docs', name: 'Docs', href: '/docs' }),
      createNavItem({ id: 'files', name: 'Files', href: '/files' }),
    ];

    const { container } = render(
      <NavigationRail
        config={createNavConfig(items)}
        maxDisplayedItems={3}
        labels={{
          root: 'Main rail',
          navigation: 'Apps',
          more: 'More apps',
          scrollUp: 'Scroll up',
          scrollDown: 'Scroll down',
        }}
      />
    );

    await expectNoA11yViolations(container);
  });

  it('shows customize on focus when fine-pointer hover would hide it', () => {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes('(hover: hover)') && query.includes('(pointer: fine)'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      })) as typeof window.matchMedia;

    try {
      const items = [
        createNavItem({ id: 'home', name: 'Home', href: '/', pinned: true }),
        createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
      ];

      render(
        <NavigationRail
          config={createNavConfig(items)}
          labels={{ customization: { title: 'Customize nav' } }}
          classNames={{ customizeButtonHidden: 'opacity-0' }}
        />
      );

      const customize = screen.getByRole('button', { name: 'Customize nav' });
      expect(customize).toHaveAttribute('data-visible', 'false');

      // Native focus must be flushed so the rail's onFocus (focus-within) can
      // flip customizeVisible before we assert data-visible.
      act(() => {
        customize.focus();
      });
      expect(customize).toHaveFocus();
      expect(customize).toHaveAttribute('data-visible', 'true');
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  it('keeps landmarks and labels under RTL', async () => {
    const items = [
      createNavItem({ id: 'home', name: 'Ana sayfa', href: '/', pinned: true }),
      createNavItem({ id: 'feed', name: 'Akış', href: '/feed' }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
      createNavItem({ id: 'tasks', name: 'Görevler', href: '/tasks' }),
    ];

    render(
      <div dir="rtl">
        <NavigationRail
          config={createNavConfig(items)}
          maxDisplayedItems={2}
          labels={{
            root: 'Gezinme çubuğu',
            navigation: 'Ana gezinme',
            more: 'Diğer uygulamalar',
            customization: {
              title: 'Gezinmeyi özelleştir',
              pin: (name) => `Sabitle ${name}`,
            },
          }}
        />
      </div>
    );

    expect(document.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Gezinme çubuğu' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Ana gezinme' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Diğer uygulamalar' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Gezinmeyi özelleştir' }));
    expect(await screen.findByRole('button', { name: 'Sabitle Ana sayfa' })).toBeInTheDocument();
  });
});
