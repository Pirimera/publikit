import { afterEach, expect, it } from 'bun:test';
import { act, render, screen, waitFor } from '@testing-library/react';
import { StrictMode, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Toaster, toast } from '@publikit/ui/toast';
import { LiveActivityProvider, useLiveActivityPeek, useLiveActivityPresenter } from '../src';

const message = { id: 'shared', tone: 'primary' as const, icon: Bell, title: 'Private' };
let send: ReturnType<typeof useLiveActivityPeek>;

function Publisher() {
  const publish = useLiveActivityPeek();
  useEffect(() => { send = publish; }, [publish]);
  return <span data-testid="child" />;
}

function Presenter() {
  const { peek } = useLiveActivityPresenter();
  return <span data-testid="peek">{peek?.title}</span>;
}

function tree(key?: string, presenter?: string) {
  return (
    <StrictMode>
      <Toaster />
      <LiveActivityProvider scopeKey={key}>
        <Publisher />
        {presenter && <Presenter key={presenter} />}
      </LiveActivityProvider>
    </StrictMode>
  );
}

afterEach(() => { act(() => toast.dismiss()); });

it('replaces the presenter in place and discards queued work and stale callbacks on sign-out', async () => {
  const { rerender } = render(tree('one', 'desktop'));
  const child = screen.getByTestId('child');
  const previous = send;
  act(() => previous(message));
  rerender(tree('one', 'compact'));
  await act(() => Promise.resolve());
  expect(screen.getByTestId('peek')).toHaveTextContent('Private');
  rerender(tree(undefined, 'compact'));
  act(() => previous(message));
  await act(() => Promise.resolve());
  expect(screen.getByTestId('child')).toBe(child);
  expect(screen.queryByText('Private')).toBeNull();
  act(() => send({ ...message, title: 'Public' }));
  expect(screen.getByTestId('peek')).toHaveTextContent('Public');
});

it('updates its toast in place and dismisses only its own fallback on account change', async () => {
  const { rerender } = render(tree('one'));
  act(() => {
    toast({ id: message.id, title: 'Unrelated' });
    send({ ...message, title: 'Before' });
    send(message);
  });
  await screen.findByText('Private');
  expect(screen.queryByText('Before')).toBeNull();
  expect(screen.getByText('Unrelated')).toBeVisible();
  rerender(tree('two'));
  await waitFor(() => expect(screen.queryByText('Private')).toBeNull());
  expect(screen.getByText('Unrelated')).toBeVisible();
});

it('routes mount-time effects to the presenter even when it follows the publisher in Strict Mode', async () => {
  function InitialAnnouncement() {
    const publish = useLiveActivityPeek();
    useEffect(() => publish(message), [publish]);
    return null;
  }
  render(
    <StrictMode>
      <Toaster />
      <LiveActivityProvider>
        <InitialAnnouncement />
        <Presenter />
      </LiveActivityProvider>
    </StrictMode>,
  );
  await act(() => Promise.resolve());
  expect(screen.getByTestId('peek')).toHaveTextContent('Private');
  expect(screen.getAllByText('Private')).toHaveLength(1);
});
