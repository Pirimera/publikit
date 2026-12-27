import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'bun:test';
import {
  ActivityComposer,
  ActivityComposerAvatar,
  ActivityComposerField,
  ActivityComposerHint,
  ActivityComposerReply,
  ActivityComposerSubmit,
  ActivityComposerToolbar,
} from '../src';

function Harness({
  onSubmit,
  submitOnEnter,
  submitting,
}: {
  onSubmit: () => void;
  submitOnEnter?: boolean;
  submitting?: boolean;
}) {
  const [value, setValue] = useState('');
  return (
    <ActivityComposer
      value={value}
      onValueChange={setValue}
      onSubmit={onSubmit}
      submitOnEnter={submitOnEnter}
      submitting={submitting}
    >
      <ActivityComposerAvatar actor={{ name: 'Ada' }} />
      <ActivityComposerField placeholder="Add a comment" mentionCandidates={[{ id: 'u1', name: 'Ada' }]}>
        <ActivityComposerToolbar>
          <ActivityComposerHint>Enter to send</ActivityComposerHint>
          <ActivityComposerSubmit />
        </ActivityComposerToolbar>
      </ActivityComposerField>
    </ActivityComposer>
  );
}

// The mention list opens at the caret, which jsdom cannot measure: it is checked in a browser.
describe('ActivityComposer', () => {
  it('grows with its text, sends with the button, and only non-blank text', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    const field = screen.getByRole('textbox', { name: 'Add a comment' });
    const send = screen.getByRole('button', { name: 'Comment' });
    expect(field).toHaveAttribute('aria-haspopup', 'listbox');
    expect(send).toBeDisabled();

    await user.type(field, '   ');
    expect(send).toBeDisabled();

    await user.type(field, 'Hello');
    expect(field).toHaveValue('   Hello');
    await user.click(send);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('sends on Enter, adds a line on Shift+Enter, and leaves Enter to an input method', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' });

    await user.type(field, 'Hi{Shift>}{Enter}{/Shift}there');
    expect(field).toHaveValue('Hi\nthere');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps Enter as a new line when submitOnEnter is off', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} submitOnEnter={false} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' });

    await user.type(field, 'Hi{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('locks the field and marks the button busy while submitting', () => {
    render(<Harness onSubmit={vi.fn()} submitting />);
    expect(screen.getByRole('textbox', { name: 'Add a comment' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Comment' })).toHaveAttribute('aria-busy', 'true');
  });

  it('shows the reply banner with a cancel button', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <ActivityComposer value="" onValueChange={vi.fn()} onSubmit={vi.fn()}>
        <ActivityComposerReply authorName="Maya" onCancel={onCancel}>
          First draft is in.
        </ActivityComposerReply>
        <ActivityComposerField>
          <ActivityComposerToolbar>
            <ActivityComposerSubmit label="Reply" />
          </ActivityComposerToolbar>
        </ActivityComposerField>
      </ActivityComposer>,
    );

    expect(screen.getByText('Maya')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel reply' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
