import { describe, it, expect, vi } from 'bun:test';
import { act, render, screen, waitFor, fireEvent } from '@testing-library/react';
import { NavigationCustomizationPopover } from '../src/components/NavigationCustomizationPopover';
import { createNavItem, createNavConfig } from './test-utils';

describe('NavigationCustomizationPopover', () => {
  const items = [
    createNavItem({ id: 'home', name: 'Home', href: '/', visible: true, pinned: true }),
    createNavItem({ id: 'feed', name: 'Feed', href: '/feed', visible: false, pinned: false }),
  ];

  it('renders customize trigger with custom labels', () => {
    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={vi.fn(() => Promise.resolve())}
        labels={{
          title: 'Nav settings',
          description: 'Reorder and toggle',
          reset: 'Restore defaults',
        }}
      />
    );

    expect(screen.getByRole('button', { name: 'Nav settings' })).toBeInTheDocument();
  });

  it('hides trigger when not visible and popover is closed', () => {
    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={vi.fn(() => Promise.resolve())}
        isVisible={false}
        classNames={{ customizeButtonHidden: 'hidden' }}
      />
    );

    expect(screen.getByRole('button', { name: 'Customize Navigation' })).toHaveAttribute(
      'data-visible',
      'false'
    );
  });

  it('calls onActionError when toggle visibility fails', async () => {
    const onActionError = vi.fn();
    const onToggleVisibility = vi.fn(() => Promise.reject(new Error('visibility failed')));

    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={onToggleVisibility}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={vi.fn(() => Promise.resolve())}
        onActionError={onActionError}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));

    const switches = await screen.findAllByRole('switch');
    fireEvent.click(switches[0]);

    await waitFor(() => {
      expect(onToggleVisibility).toHaveBeenCalledWith('home');
      expect(onActionError).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'toggle-visibility',
          itemId: 'home',
        })
      );
    });
  });

  it('calls onActionError when reset fails', async () => {
    const onActionError = vi.fn();
    const onReset = vi.fn(() => Promise.reject(new Error('reset failed')));

    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={onReset}
        onActionError={onActionError}
        labels={{ reset: 'Reset nav' }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reset nav' }));

    await waitFor(() => {
      expect(onReset).toHaveBeenCalledOnce();
      expect(onActionError).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'reset' })
      );
    });
  });

  it('shows the latest host defaults after Reset', async () => {
    const defaults = [
      createNavItem({ id: 'home', name: 'Home', href: '/', visible: true, pinned: true }),
      createNavItem({ id: 'wiki', name: 'Wiki', href: '/wiki', visible: true, pinned: false }),
    ];
    let current = items;
    const onReset = vi.fn(() => {
      current = defaults;
      return Promise.resolve();
    });

    const view = render(
      <NavigationCustomizationPopover
        items={current}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={onReset}
        labels={{ reset: 'Reset nav' }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    expect(await screen.findByRole('switch', { name: 'Show Feed' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset nav' }));
    await waitFor(() => expect(onReset).toHaveBeenCalledOnce());

    view.rerender(
      <NavigationCustomizationPopover
        items={current}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={onReset}
        labels={{ reset: 'Reset nav' }}
      />
    );

    expect(screen.getByRole('switch', { name: 'Show Wiki' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Show Feed' })).not.toBeInTheDocument();
  });

  it('rolls back a rejected pin and reports a synchronous failure too', async () => {
    const error = new Error('write denied');
    const onActionError = vi.fn();
    const onTogglePinned = vi.fn().mockRejectedValueOnce(error).mockImplementationOnce(() => {
      throw error;
    });
    const { customization } = createNavConfig(items);
    if (!customization) throw new Error('Missing callbacks');
    render(<NavigationCustomizationPopover items={items} {...customization}
      onTogglePinned={onTogglePinned} onActionError={onActionError} />);
    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    const pin = await screen.findByRole('button', { name: 'Pin Feed' });
    for (const count of [1, 2]) {
      fireEvent.click(pin);
      await waitFor(() => expect(onActionError).toHaveBeenCalledTimes(count));
      expect(onActionError).toHaveBeenLastCalledWith({ action: 'toggle-pinned', itemId: 'feed', error });
      expect(pin).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('reflects host edits to implicit visibility, names and membership while open', async () => {
    const home = { ...items[0], visible: undefined };
    const onToggleVisibility = vi.fn(() => Promise.resolve());
    const { customization } = createNavConfig(items);
    if (!customization) throw new Error('Missing callbacks');
    const menu = (rows: typeof items) => (
      <NavigationCustomizationPopover items={rows} {...customization} onToggleVisibility={onToggleVisibility} />
    );
    const view = render(menu([home, items[1]]));
    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    const toggle = await screen.findByRole('switch', { name: 'Show Home' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    await waitFor(() => expect(onToggleVisibility).toHaveBeenCalledWith('home'));
    view.rerender(menu([{ ...home, visible: false, name: 'Start' }]));
    expect(screen.getByRole('switch', { name: 'Show Start' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByText('Feed')).not.toBeInTheDocument();
  });

  it('prevents overlapping writes and accepts the next edit after settlement', async () => {
    let finish: () => void;
    const saving = new Promise<void>(resolve => { finish = resolve; });
    const onReset = vi.fn(() => Promise.resolve());
    const onToggleVisibility = vi.fn(() => saving);
    const { customization } = createNavConfig(items);
    if (!customization) throw new Error('Missing callbacks');
    render(<NavigationCustomizationPopover items={items} {...customization}
      onToggleVisibility={onToggleVisibility} onReset={onReset} />);
    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    const toggle = await screen.findByRole('switch', { name: 'Show Home' });
    const reset = screen.getByRole('button', { name: 'Reset' });
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    fireEvent.click(reset);
    expect(onToggleVisibility).toHaveBeenCalledOnce();
    expect(onReset).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-busy', 'true');
    await act(async () => {
      finish();
      await saving;
    });
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-busy', 'false');
    fireEvent.click(reset);
    await waitFor(() => expect(onReset).toHaveBeenCalledOnce());
  });

  it('names the grip, pin and visibility controls of each row', async () => {
    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={vi.fn(() => Promise.resolve())}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={vi.fn(() => Promise.resolve())}
        labels={{ pin: (name) => `Sabitle ${name}` }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    expect(await screen.findByRole('button', { name: 'Reorder Home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sabitle Feed' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('switch', { name: 'Show Home' })).toBeInTheDocument();
  });

  it('reorders a row with the keyboard, reports the new order and announces it with its labels', async () => {
    const onReorder = vi.fn(() => Promise.resolve());
    render(
      <NavigationCustomizationPopover
        items={items}
        onReorder={onReorder}
        onToggleVisibility={vi.fn(() => Promise.resolve())}
        onTogglePinned={vi.fn(() => Promise.resolve())}
        onReset={vi.fn(() => Promise.resolve())}
        labels={{
          dragInstructions: 'Boşluk ile alın.',
          dragEnd: (name, overName) => `${name}, ${overName} yerine bırakıldı.`,
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize Navigation' }));
    const grip = await screen.findByRole('button', { name: 'Reorder Home' });
    expect(grip).toHaveAccessibleDescription('Boşluk ile alın.');

    grip.focus();
    fireEvent.keyDown(grip, { key: ' ' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Reorder Home' }), { key: 'ArrowDown' });
    await waitFor(() =>
      expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['Feed', 'Home'])
    );
    expect(onReorder).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('button', { name: 'Reorder Home' }), { key: ' ' });
    await waitFor(() => expect(onReorder).toHaveBeenCalledOnce());
    expect(onReorder.mock.calls[0][0].map((item: { id: string }) => item.id)).toEqual(['feed', 'home']);
    await waitFor(() =>
      expect(document.querySelector('[data-ui-sdk-announcer]')).toHaveTextContent(
        'Home, Feed yerine bırakıldı.'
      )
    );
  });
});
