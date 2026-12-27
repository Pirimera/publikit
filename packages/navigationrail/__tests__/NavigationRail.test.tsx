import { describe, it, expect, vi, beforeEach } from 'bun:test';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NavigationRail } from '../src/components/NavigationRail';
import { createNavConfig, createNavItem } from './test-utils';

let canGoBack = true;
const scrollBackward = vi.fn();
const scrollForward = vi.fn();

vi.mock('@publikit/hooks', async () => {
  const actual = await vi.importActual<typeof import('@publikit/hooks')>('@publikit/hooks');
  return {
    ...actual,
    useScrollOverflow: () => ({
      canScrollBackward: canGoBack,
      canScrollForward: false,
      scrollBackward,
      scrollForward,
    }),
    useScrollRestoration: () => undefined,
  };
});

describe('NavigationRail', () => {
  beforeEach(() => {
    canGoBack = true;
    vi.clearAllMocks();
  });

  it('renders complementary landmark with custom labels and classNames', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/', pinned: true }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
    ];

    render(
      <NavigationRail
        config={createNavConfig(items)}
        classNames={{ root: 'rail-root', nav: 'rail-nav' }}
        labels={{ root: 'Main rail', navigation: 'Apps' }}
      />
    );

    const rail = screen.getByRole('complementary', { name: 'Main rail' });
    expect(rail).toHaveAttribute('data-slot', 'navigation-rail');
    expect(rail).toHaveClass('rail-root');
    expect(screen.getByRole('navigation', { name: 'Apps' })).toHaveClass('rail-nav');
  });

  it('limits displayed items and moves overflow into more popover', async () => {
    const items = Array.from({ length: 7 }, (_, index) =>
      createNavItem({
        id: `item-${index}`,
        name: `Item ${index}`,
        href: `/item-${index}`,
        pinned: index === 0,
      })
    );

    render(
      <NavigationRail
        config={createNavConfig(items)}
        maxDisplayedItems={3}
        labels={{ more: 'More apps' }}
      />
    );

    expect(screen.getByRole('button', { name: 'Item 0' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Item 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Item 2' })).toBeInTheDocument();
    expect(screen.queryByText('Item 3')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'More apps' }));
    await screen.findByRole('dialog');
    expect(document.querySelector('[data-slot="more-grid"]')).toHaveTextContent('Item 3');
  });

  it('respects feature flags and omits customization when config has none', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
      createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks' }),
    ];

    render(
      <NavigationRail
        config={{ items }}
        maxDisplayedItems={2}
        features={{
          scrollButtons: false,
          overflow: false,
        }}
      />
    );

    expect(screen.queryByLabelText('Scroll up')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Scroll down')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('More items')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Customize Navigation')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Feed' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Wiki' })).not.toBeInTheDocument();
  });

  it('applies scroll button visibility data attributes', () => {
    render(
      <NavigationRail
        config={createNavConfig([
          createNavItem({ id: 'home', name: 'Home', href: '/', pinned: true }),
        ])}
        labels={{ scrollUp: 'Up', scrollDown: 'Down' }}
      />
    );

    expect(screen.getByLabelText('Up')).toHaveAttribute('data-visible', 'true');
    expect(screen.getByLabelText('Down')).toHaveAttribute('data-visible', 'false');
  });

  it('keeps the focused arrow accessible at the scroll limit until focus leaves', () => {
    const config = createNavConfig([createNavItem({ id: 'home', name: 'Home', href: '/' })]);
    const view = render(<NavigationRail config={config} />);
    const up = screen.getByRole('button', { name: 'Scroll up' });
    act(() => up.focus());
    canGoBack = false;
    view.rerender(<NavigationRail config={config} />);
    expect(up).toHaveFocus();
    expect(up).toHaveAttribute('aria-hidden', 'false');
    expect(up).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(up);
    expect(scrollBackward).not.toHaveBeenCalled();
    act(() => up.blur());
    expect(up).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps all visible pinned items in order when they exceed the cap', () => {
    const rows = ['One', 'Two', 'Three', 'Four'].map(name =>
      createNavItem({ id: name, name, href: '/' + name, pinned: true, visible: name !== 'Two' }));
    render(<NavigationRail config={{ items: rows }} maxDisplayedItems={1} features={{ scrollButtons: false }} />);
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['One', 'Three', 'Four']);
  });

  it('resolves badges through getItemBadge callback', () => {
    const items = [createNavItem({ id: 'mail', name: 'Mail', href: '/mail' })];

    render(
      <NavigationRail
        config={createNavConfig(items, {
          getItemBadge: () => 5,
        })}
      />
    );

    expect(screen.getByRole('button', { name: 'Mail 5' })).toHaveTextContent('5');
  });

  it('renders footer content', () => {
    render(
      <NavigationRail
        config={createNavConfig([
          createNavItem({ id: 'home', name: 'Home', href: '/', pinned: true }),
        ])}
        footer={<div data-testid="rail-footer">Footer</div>}
      />
    );

    expect(screen.getByTestId('rail-footer')).toBeInTheDocument();
  });
});
