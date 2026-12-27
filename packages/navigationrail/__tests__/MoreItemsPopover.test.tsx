import { describe, it, expect, vi } from 'bun:test';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MoreItemsPopover } from '../src/components/MoreItemsPopover';
import { DEFAULT_NAVIGATION_RAIL_CLASS_NAMES } from '../src/lib/class-names';
import { createNavItem } from './test-utils';

describe('MoreItemsPopover', () => {
  it('returns null when there are no overflow items', () => {
    const { container } = render(
      <MoreItemsPopover items={[]} label="More" />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders trigger and overflow items after opening', () => {
    render(
      <MoreItemsPopover
        items={[
          createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
          createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks' }),
        ]}
        label="More apps"
        classNames={{ moreButton: 'more-btn' }}
      />
    );

    const trigger = screen.getByRole('button', { name: 'More apps' });
    expect(trigger).toHaveClass('more-btn');
    expect(screen.queryByText('Wiki')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(document.querySelector('[data-slot="more-grid"]')).toHaveTextContent('Wiki');
  });

  it('is styled with the package defaults when used on its own', () => {
    render(
      <MoreItemsPopover items={[createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' })]} label="More" />
    );

    expect(screen.getByRole('button', { name: 'More' })).toHaveClass(...(DEFAULT_NAVIGATION_RAIL_CLASS_NAMES.moreButton ?? '').split(' '));
  });

  it('navigates through the adapter and closes after a choice', async () => {
    const onNavigate = vi.fn();
    render(
      <MoreItemsPopover
        items={[createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' })]}
        label="More"
        routingAdapter={{ onNavigate }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('button', { name: /Wiki/ }));
    expect(onNavigate).toHaveBeenCalledWith('/wiki');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('excludes hidden routes and forgets open state when the last visible item disappears', async () => {
    const hidden = createNavItem({ id: 'secret', name: 'Secret', href: '/secret', visible: false });
    const item = createNavItem({ id: 'docs', name: 'Docs', href: '/docs' });
    const popup = <MoreItemsPopover items={[hidden, item]} routingAdapter={{ isActive: href => href === '/secret' }} />;
    const view = render(popup);
    const more = screen.getByRole('button', { name: 'More items' });
    expect(more).not.toHaveAttribute('aria-current');
    fireEvent.click(more);
    expect(await screen.findByText('Docs')).toBeInTheDocument();
    expect(screen.queryByText('Secret')).not.toBeInTheDocument();
    view.rerender(<MoreItemsPopover items={[hidden]} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    view.rerender(popup);
    expect(screen.queryByText('Docs')).not.toBeInTheDocument();
  });

  it('marks the trigger active when an overflow item is the current route', () => {
    render(
      <MoreItemsPopover
        items={[
          createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki' }),
          createNavItem({ id: 'tasks', name: 'Tasks', href: '/tasks' }),
        ]}
        label="More"
        routingAdapter={{
          isActive: (href) => href === '/tasks',
        }}
        classNames={{ moreButtonActive: 'more-active' }}
      />
    );

    const trigger = screen.getByRole('button', { name: 'More' });
    expect(trigger).toHaveAttribute('data-active', 'true');
    expect(trigger).toHaveAttribute('aria-current', 'true');
    expect(trigger).toHaveClass('more-active');
  });
});
