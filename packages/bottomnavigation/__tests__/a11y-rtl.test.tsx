import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { BottomNavigation, type BottomNavigationItem } from '../src';

afterEach(() => {
  cleanup();
});

function MockIcon({ className }: { className?: string }) {
  return <svg className={className} aria-hidden="true" />;
}

function createNavItem(
  overrides: Partial<BottomNavigationItem> & Pick<BottomNavigationItem, 'id' | 'name' | 'href'>,
): BottomNavigationItem {
  return { icon: MockIcon, badge: null, visible: true, ...overrides };
}

const ITEMS = [
  createNavItem({ id: 'home', name: 'Home', href: '/' }),
  createNavItem({ id: 'feed', name: 'Feed', href: '/feed', badge: 3 }),
  createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki', badge: 'dot' }),
  createNavItem({ id: 'docs', name: 'Docs', href: '/docs' }),
  createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks', badge: 'dot' }),
  createNavItem({ id: 'chat', name: 'Chat', href: '/chat' }),
];

const routing = { isActive: (href: string) => href === '/feed' };

async function expectNoA11yViolations(container: Element) {
  const results = await axe.run(container, {
    rules: {
      // jsdom has no real layout/paint; contrast checks are not meaningful here.
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('BottomNavigation a11y and RTL', () => {
  it('has no axe violations with More, badges and an active item', async () => {
    const { container } = render(
      <BottomNavigation config={{ items: ITEMS }} adapters={{ routing }} labels={{ navigation: 'Apps' }} />,
    );

    await expectNoA11yViolations(container);
  });

  it('has no axe violations with the More drawer open', async () => {
    render(<BottomNavigation config={{ items: ITEMS }} adapters={{ routing }} />);

    fireEvent.click(screen.getByRole('button', { name: /^More/ }));
    const dialog = await screen.findByRole('dialog', { name: 'More' });

    await expectNoA11yViolations(dialog);
  });

  it('has no axe violations in scroll overflow mode', async () => {
    const { container } = render(
      <BottomNavigation config={{ items: ITEMS }} adapters={{ routing }} features={{ overflow: 'scroll' }} />,
    );

    await expectNoA11yViolations(container);
  });

  it('keeps every destination reachable by keyboard', () => {
    render(<BottomNavigation config={{ items: ITEMS }} />);

    const nav = screen.getByRole('navigation');
    const focusable = within(nav).getAllByRole('button');
    // 4 bar items + More; the rest are one activation away in the drawer.
    expect(focusable).toHaveLength(5);
    for (const element of focusable) {
      expect(element).not.toHaveAttribute('tabindex', '-1');
    }
  });

  it('closes the More drawer on Escape and returns focus to the trigger', async () => {
    render(<BottomNavigation config={{ items: ITEMS }} />);

    const more = screen.getByRole('button', { name: /^More/ });
    more.focus();
    fireEvent.click(more);
    const dialog = await screen.findByRole('dialog', { name: 'More' });

    fireEvent.keyDown(dialog, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(more).toHaveFocus());
  });

  it('keeps landmarks, labels and badge placement under RTL', async () => {
    render(
      <div dir="rtl">
        <BottomNavigation
          config={{ items: ITEMS.map((item, index) => ({ ...item, name: `عنصر ${index + 1}` })) }}
          labels={{ navigation: 'التنقل', more: 'المزيد' }}
        />
      </div>,
    );

    expect(screen.getByRole('navigation', { name: 'التنقل' })).toBeInTheDocument();
    const more = screen.getByRole('button', { name: /^المزيد/ });

    // Logical (-end / -top) offsets so badges mirror to the icon's top-left in RTL.
    const badge = document.querySelector('[data-slot="item-badge"]:not([data-variant="dot"])');
    expect(badge?.className).toMatch(/-end-/);
    expect(badge?.className).not.toMatch(/\b(left|right)-/);

    fireEvent.click(more);
    expect(await screen.findByRole('dialog', { name: 'المزيد' })).toBeInTheDocument();
  });
});
