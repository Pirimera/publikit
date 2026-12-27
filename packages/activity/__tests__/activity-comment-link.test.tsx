import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  ActivityComment,
  ActivityCommentActions,
  ActivityCommentContent,
  ActivityCommentCopyLink,
  ActivityTimelineLinkMissing,
} from '../src';

const HREF = 'https://example.test/tasks/1?comment=c1';

function Linked({ onCopyError }: { onCopyError?: (error: unknown) => void }) {
  return (
    <ActivityComment id="comment-c1" highlighted>
      <ActivityCommentContent>
        <ActivityCommentActions>
          <ActivityCommentCopyLink href={HREF} onCopyError={onCopyError} />
        </ActivityCommentActions>
      </ActivityCommentContent>
    </ActivityComment>
  );
}

afterEach(() => vi.useRealTimers());

describe('ActivityCommentCopyLink', () => {
  it('copies the link, confirms and announces it, then goes back', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { container } = render(<Linked />);

    expect(container.querySelector('#comment-c1')).toHaveAttribute('data-highlighted');
    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    await expect(navigator.clipboard.readText()).resolves.toBe(HREF);
    expect(screen.getByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Link copied');

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('does not announce the previous comment as copied after changing the link', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ActivityCommentCopyLink href={HREF} />);
    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(screen.getByRole('status')).toHaveTextContent('Link copied');
    rerender(<ActivityCommentCopyLink href="https://example.test/second" />);
    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  it('reports a refused clipboard and keeps the copy label', async () => {
    const user = userEvent.setup();
    const refused = new Error('denied');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(refused);
    const onCopyError = vi.fn();
    render(<Linked onCopyError={onCopyError} />);

    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(onCopyError).toHaveBeenCalledWith(refused);
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });
});

describe('ActivityTimelineLinkMissing', () => {
  it('says the linked comment is gone, as a status', () => {
    render(<ActivityTimelineLinkMissing />);
    expect(screen.getByRole('status')).toHaveTextContent('The linked comment is no longer here.');
  });
});
