import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'bun:test';
import {
  ActivityComment,
  ActivityCommentActions,
  ActivityCommentContent,
  ActivityCommentResolve,
  ActivityCommentResolved,
  ActivityCommentResolvedMark,
  ActivityCommentThread,
  ActivityCommentThreadError,
  ActivityCommentThreadToggle,
  ActivityLabelsProvider,
} from '../src';

describe('ActivityCommentThreadToggle', () => {
  it('names the reply count folded and controls the thread once open', () => {
    const { rerender } = render(<ActivityCommentThreadToggle count={3} expanded={false} onToggle={vi.fn()} controls="t1" />);
    const folded = screen.getByRole('button', { name: '3 replies' });
    expect(folded).toHaveAttribute('aria-expanded', 'false');
    expect(folded).not.toHaveAttribute('aria-controls');

    rerender(<ActivityCommentThreadToggle count={1} expanded onToggle={vi.fn()} controls="t1" loading />);
    const open = screen.getByRole('button', { name: 'Hide replies' });
    expect(open).toHaveAttribute('aria-expanded', 'true');
    expect(open).toHaveAttribute('aria-controls', 't1');
    expect(open).toHaveAttribute('aria-busy', 'true');
  });

  it('uses one reply in the singular and translated counts', () => {
    render(
      <ActivityLabelsProvider labels={{ replies: (count) => `${count} yanıt` }}>
        <ActivityCommentThreadToggle count={1} expanded={false} onToggle={vi.fn()} />
      </ActivityLabelsProvider>,
    );
    expect(screen.getByRole('button', { name: '1 yanıt' })).toBeInTheDocument();
  });
});

describe('ActivityCommentThread', () => {
  it('carries the id the toggle controls and reports a failed load with retry', async () => {
    const onRetry = vi.fn();
    const { container } = render(
      <ActivityCommentThread id="t1">
        <ActivityCommentThreadError onRetry={onRetry} />
      </ActivityCommentThread>,
    );
    expect(container.querySelector('#t1')).not.toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the replies.");
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ActivityCommentResolve', () => {
  it('resolves an open thread and reopens a resolved one', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <ActivityComment>
        <ActivityCommentContent>
          <ActivityCommentActions>
            <ActivityCommentResolve resolved={false} onToggle={onToggle} />
          </ActivityCommentActions>
        </ActivityCommentContent>
      </ActivityComment>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<ActivityCommentResolve resolved onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
  });
});

describe('ActivityCommentResolved', () => {
  it('folds to who resolved it and an excerpt, with Show and Reopen', async () => {
    const onShow = vi.fn();
    const onReopen = vi.fn();
    render(
      <ActivityCommentResolved resolvedBy="Ada" onShow={onShow} onReopen={onReopen}>
        Can you check the headline?
      </ActivityCommentResolved>,
    );
    expect(screen.getByText('Resolved by Ada')).toBeInTheDocument();
    expect(screen.getByText(/Can you check the headline\?/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(onReopen).toHaveBeenCalledTimes(1);
  });

  it('has no Reopen for a viewer who cannot reopen it', () => {
    render(<ActivityCommentResolved resolvedBy="Ada" onShow={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Reopen' })).toBeNull();
  });

  it('marks a shown resolved comment', () => {
    render(<ActivityCommentResolvedMark />);
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });
});
