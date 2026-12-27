import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'bun:test';
import {
  ActivityComment,
  ActivityCommentBody,
  ActivityCommentContent,
  ActivityCommentStatus,
  type ActivityDeliveryStatus,
} from '../src';

function Sent({ status, onRetry, onDiscard }: { status: ActivityDeliveryStatus; onRetry?: () => void; onDiscard?: () => void }) {
  return (
    <ActivityComment status={status}>
      <ActivityCommentContent>
        <ActivityCommentBody>Hello</ActivityCommentBody>
        <ActivityCommentStatus status={status} onRetry={onRetry} onDiscard={onDiscard} />
      </ActivityCommentContent>
    </ActivityComment>
  );
}

describe('ActivityCommentStatus', () => {
  it('announces sending, then the failure in the same status region with retry and discard', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onDiscard = vi.fn();
    const { container, rerender } = render(<Sent status="pending" onRetry={onRetry} onDiscard={onDiscard} />);

    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Sending…');
    expect(container.querySelector('[data-status="pending"]')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();

    rerender(<Sent status="failed" onRetry={onRetry} onDiscard={onDiscard} />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent("Couldn't send");
    expect(container.querySelector('[data-status="failed"]')).not.toHaveAttribute('aria-busy');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onDiscard).toHaveBeenCalledTimes(1);

    rerender(<Sent status="sent" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toBeEmptyDOMElement();
    expect(container.querySelector('[data-status]')).toBeNull();
  });
});
