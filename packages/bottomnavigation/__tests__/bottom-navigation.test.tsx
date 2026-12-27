import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BottomNavigation, type BottomNavigationItem } from '../src';

afterEach(() => {
  cleanup();
});

function MockIcon({ className }: { className?: string }) {
  return <svg data-testid="mock-icon" className={className} aria-hidden="true" />;
}

function createNavItem(
  overrides: Partial<BottomNavigationItem> & Pick<BottomNavigationItem, 'id' | 'name' | 'href'>,
): BottomNavigationItem {
  return {
    icon: MockIcon,
    badge: null,
    visible: true,
    ...overrides,
  };
}

describe('BottomNavigation', () => {
  it('renders navigation landmark with custom labels and classNames', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
    ];

    render(
      <BottomNavigation
        config={{ items }}
        classNames={{ root: 'bottom-root', content: 'bottom-content' }}
        labels={{ navigation: 'Mobile nav' }}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Mobile nav' });
    expect(nav).toHaveAttribute('data-slot', 'bottom-navigation');
    expect(nav).toHaveClass('bottom-root');
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Feed')).toBeInTheDocument();
  });

  it('skips items with visible: false and keeps list order', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed', visible: false }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
    ];

    render(<BottomNavigation config={{ items }} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Home', 'Wiki']);
    expect(screen.queryByRole('button', { name: 'Feed' })).toBeNull();
  });

  it('omits an empty landmark but preserves a trailing control', () => {
    const items = [createNavItem({ id: 'home', name: 'Home', href: '/', visible: false })];
    const { rerender } = render(<BottomNavigation config={{ items }} />);
    expect(screen.queryByRole('navigation')).toBeNull();
    rerender(<BottomNavigation config={{ items }} trailing={<button>Account</button>} />);
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
  });

  it('marks the active item for assistive tech', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
    ];

    render(
      <BottomNavigation
        config={{ items }}
        adapters={{ routing: { isActive: (href) => href === '/feed' } }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Feed' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('renders host links through renderLink', () => {
    render(
      <BottomNavigation
        config={{ items: [createNavItem({ id: 'feed', name: 'Feed', href: '/feed' })] }}
        adapters={{
          routing: {
            isActive: () => true,
            renderLink: ({ href, end: _end, children, ...props }) => (
              <a href={href} {...props}>
                {children}
              </a>
            ),
          },
        }}
      />,
    );

    const link = screen.getByRole('link', { name: 'Feed' });
    expect(link).toHaveAttribute('href', '/feed');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('re-renders only the item whose badge changed when getItemBadge is replaced', () => {
    const renders: string[] = [];
    function countingIcon(id: string) {
      return function CountingIcon({ className }: { className?: string }) {
        renders.push(id);
        return <svg className={className} aria-hidden="true" />;
      };
    }
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/', icon: countingIcon('home') }),
      createNavItem({ id: 'mail', name: 'Mail', href: '/mail', icon: countingIcon('mail') }),
    ];
    const classNames = { root: 'bar' };

    const { rerender } = render(
      <BottomNavigation config={{ items, getItemBadge: () => null }} classNames={classNames} />,
    );
    renders.length = 0;
    rerender(
      <BottomNavigation
        config={{ items, getItemBadge: (item) => (item.id === 'mail' ? 3 : null) }}
        classNames={classNames}
      />,
    );

    expect(renders).toEqual(['mail']);
  });

  it('resolves badges through getItemBadge callback', () => {
    render(
      <BottomNavigation
        config={{
          items: [createNavItem({ id: 'mail', name: 'Mail', href: '/mail', badge: null })],
          getItemBadge: () => 7,
        }}
      />,
    );

    const button = screen.getByRole('button', { name: 'Mail 7' });
    expect(button.querySelector('[data-slot="item-badge"]')).toHaveTextContent('7');
  });

  it('renders trailing content', () => {
    render(
      <BottomNavigation
        config={{ items: [createNavItem({ id: 'home', name: 'Home', href: '/' })] }}
        trailing={<div data-testid="trailing">Switcher</div>}
      />,
    );

    expect(screen.getByTestId('trailing')).toBeInTheDocument();
    expect(document.querySelector('[data-slot="trailing-section"]')).toBeInTheDocument();
  });

  it('drives scroll snapping from the scrollSnap feature in scroll mode', () => {
    const items = [createNavItem({ id: 'home', name: 'Home', href: '/' })];
    const { rerender } = render(<BottomNavigation config={{ items }} features={{ overflow: 'scroll' }} />);

    const scrollArea = document.querySelector('[data-slot="scroll-area"]');
    expect(scrollArea).toHaveAttribute('data-scroll-snap', 'true');
    expect(scrollArea).toHaveClass('data-[scroll-snap=true]:snap-x');

    rerender(
      <BottomNavigation config={{ items }} features={{ overflow: 'scroll', scrollSnap: false }} />,
    );
    expect(scrollArea).toHaveAttribute('data-scroll-snap', 'false');
  });

  it('keeps every item in the scroll row with overflow: scroll', () => {
    const items = Array.from({ length: 8 }, (_, index) =>
      createNavItem({ id: `i${index}`, name: `Item ${index}`, href: `/i${index}` }),
    );
    render(<BottomNavigation config={{ items }} features={{ overflow: 'scroll' }} />);

    expect(screen.getAllByRole('button')).toHaveLength(8);
    expect(document.querySelector('[data-slot="more-button"]')).toBeNull();
  });

  describe('overflow: more', () => {
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
      createNavItem({ id: 'docs', name: 'Docs', href: '/docs', pinned: true }),
      createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks' }),
      createNavItem({ id: 'chat', name: 'Chat', href: '/chat' }),
    ];

    function barNames() {
      const list = document.querySelector('[data-slot="item-list"]');
      return Array.from(list?.querySelectorAll('[data-slot="item"]') ?? []).map(
        (element) => element.textContent,
      );
    }

    it('keeps pinned items while reserving a touch target for More as the available row changes', async () => {
      const original = globalThis.ResizeObserver;
      let resize: (width: number) => void = () => { throw new Error('No list observer'); };
      const disconnect = vi.fn();
      class Observer {
        constructor(private callback: ResizeObserverCallback) {}
        observe(target: Element) {
          if (target.getAttribute('data-slot') !== 'item-list') return;
          resize = (width) => this.callback(
            [{ target, contentRect: { width } } as ResizeObserverEntry], this as ResizeObserver,
          );
        }
        disconnect = disconnect;
        unobserve = vi.fn();
      }
      globalThis.ResizeObserver = Observer;
      try {
        const { unmount } = render(<BottomNavigation config={{ items: items.slice(0, 5) }} />);
        act(() => resize(160));
        expect(barNames()).toEqual(['Home', 'Docs']);
        expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'More' }));
        expect(await screen.findByRole('dialog')).toBeInTheDocument();
        act(() => resize(0));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        act(() => resize(290));
        expect(barNames()).toHaveLength(5);
        expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
        unmount();
        expect(disconnect).toHaveBeenCalled();
      } finally {
        globalThis.ResizeObserver = original;
      }
    });

    it('reselects the current overflow destination and closes the drawer', async () => {
      const onReselect = vi.fn();
      const onNavigate = vi.fn();
      render(
        <BottomNavigation
          config={{ items }}
          adapters={{ routing: { onNavigate, isActive: (href) => href === '/tasks' } }}
          onReselect={onReselect}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'More' }));
      const dialog = await screen.findByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tasks' }));
      expect(onReselect).toHaveBeenCalledWith(items[4]);
      expect(onNavigate).toHaveBeenCalledWith('/tasks');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('uses the default limit for a non-finite slot count', () => {
      render(<BottomNavigation config={{ items, maxVisibleItems: Number.NaN }} />);
      expect(barNames()).toEqual(['Home', 'Feed', 'Wiki', 'Docs']);
    });

    it('shows every item and no More button when they fit', () => {
      render(<BottomNavigation config={{ items: items.slice(0, 5) }} />);

      expect(barNames()).toHaveLength(5);
      expect(document.querySelector('[data-slot="more-button"]')).toBeNull();
    });

    it('gives the last slot to More, keeping pinned items in the bar', () => {
      render(<BottomNavigation config={{ items }} labels={{ more: 'More apps' }} />);

      // 5 slots: 4 items (pinned Docs keeps its place) + More.
      expect(barNames()).toEqual(['Home', 'Feed', 'Wiki', 'Docs']);
      expect(screen.getByRole('button', { name: 'More apps' })).toHaveAttribute(
        'data-slot',
        'more-button',
      );
    });

    it('caps pinned items at the slot count', () => {
      const allPinned = items.map((item) => ({ ...item, pinned: true }));
      render(<BottomNavigation config={{ items: allPinned, maxVisibleItems: 3 }} />);

      expect(barNames()).toEqual(['Home', 'Feed']);
    });

    it('opens the drawer with the overflow items and closes it after a choice', async () => {
      render(<BottomNavigation config={{ items }} />);

      fireEvent.click(screen.getByRole('button', { name: 'More' }));
      const dialog = await screen.findByRole('dialog', { name: 'More' });
      expect(within(dialog).getByRole('button', { name: 'Tasks' })).toBeInTheDocument();
      expect(within(dialog).getByRole('button', { name: 'Chat' })).toBeInTheDocument();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Tasks' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('marks More active and badged when an overflow item is current or has a badge', () => {
      render(
        <BottomNavigation
          config={{ items, getItemBadge: (item) => (item.id === 'chat' ? 'dot' : null) }}
          adapters={{ routing: { isActive: (href) => href === '/tasks' } }}
        />,
      );

      const more = screen.getByRole('button', { name: 'More New activity' });
      expect(more).toHaveAttribute('aria-current', 'true');
      expect(more.querySelector('[data-variant="dot"]')).toBeInTheDocument();
    });
  });

  it('exposes the variant on the root, docked by default', () => {
    const items = [createNavItem({ id: 'home', name: 'Home', href: '/' })];
    const { rerender } = render(<BottomNavigation config={{ items }} />);

    const nav = screen.getByRole('navigation');
    expect(nav).toHaveAttribute('data-variant', 'docked');

    rerender(<BottomNavigation config={{ items }} variant="floating" />);
    expect(nav).toHaveAttribute('data-variant', 'floating');
    expect(nav).toHaveClass('data-[variant=floating]:rounded-2xl');
  });

  it('shows activeIcon for the current page item', () => {
    function FilledIcon({ className }: { className?: string }) {
      return <svg data-testid="filled-icon" className={className} aria-hidden="true" />;
    }
    render(
      <BottomNavigation
        config={{ items: [createNavItem({ id: 'feed', name: 'Feed', href: '/feed', activeIcon: FilledIcon })] }}
        adapters={{ routing: { isActive: () => true } }}
      />,
    );

    expect(screen.getByTestId('filled-icon')).toBeInTheDocument();
  });

  it('renders a dot badge with a spoken label instead of a count', () => {
    render(
      <BottomNavigation
        config={{ items: [createNavItem({ id: 'mail', name: 'Mail', href: '/mail', badge: 'dot' })] }}
      />,
    );

    const button = screen.getByRole('button', { name: 'Mail New activity' });
    expect(button.querySelector('[data-slot="item-badge"]')).toHaveAttribute('data-variant', 'dot');
  });

  it('calls onReselect only when the current page item is tapped again', () => {
    const onReselect = vi.fn();
    const items = [
      createNavItem({ id: 'home', name: 'Home', href: '/' }),
      createNavItem({ id: 'feed', name: 'Feed', href: '/feed' }),
    ];
    render(
      <BottomNavigation
        config={{ items }}
        adapters={{ routing: { isActive: (href) => href === '/feed' } }}
        onReselect={onReselect}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(onReselect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Feed' }));
    expect(onReselect).toHaveBeenCalledWith(items[1]);
  });

  describe('hideOnKeyboard', () => {
    const originalViewport = window.visualViewport;
    afterEach(() => {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: originalViewport });
    });

    function openKeyboard() {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
      const viewport = Object.assign(new EventTarget(), { height: 400, scale: 1 });
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    }

    it('hides the bar and takes it out of the tab order while the keyboard is open', () => {
      openKeyboard();
      render(<BottomNavigation config={{ items: [createNavItem({ id: 'home', name: 'Home', href: '/' })] }} />);

      const nav = document.querySelector('[data-slot="bottom-navigation"]');
      expect(nav).toHaveAttribute('data-hidden', 'true');
      expect(nav).toHaveAttribute('inert');
    });

    it('stays visible when hideOnKeyboard is off', () => {
      openKeyboard();
      render(
        <BottomNavigation
          config={{ items: [createNavItem({ id: 'home', name: 'Home', href: '/' })] }}
          features={{ hideOnKeyboard: false }}
        />,
      );

      const nav = screen.getByRole('navigation');
      expect(nav).not.toHaveAttribute('data-hidden');
      expect(nav).not.toHaveAttribute('inert');
    });
  });

  it('pads the bar by the bottom safe area and sizes the row from the height token', () => {
    render(<BottomNavigation config={{ items: [createNavItem({ id: 'home', name: 'Home', href: '/' })] }} />);

    expect(screen.getByRole('navigation')).toHaveClass('pb-[var(--safe-area-bottom,env(safe-area-inset-bottom,0px))]');
    expect(document.querySelector('[data-slot="bottom-navigation-content"]')).toHaveClass(
      'h-[var(--bottom-navigation-height,4rem)]',
    );
  });
});
