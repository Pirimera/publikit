import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'bun:test';
import { ActivityCommentOwnerActions } from '../src';

describe('ActivityCommentOwnerActions', () => {
  it('edits at once and deletes only after the confirmation', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<ActivityCommentOwnerActions onEdit={onEdit} onDelete={onDelete} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this comment?' });
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('locks delete while this comment is being deleted', () => {
    render(<ActivityCommentOwnerActions onEdit={vi.fn()} onDelete={vi.fn()} deleting />);
    const remove = screen.getByRole('button', { name: 'Delete' });
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    expect(remove).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(remove);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
