import { afterEach, describe, expect, it, vi } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ActivityCommentEditForm } from '../src';

afterEach(() => {
  cleanup();
});

function renderForm(value = 'Edited') {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(
    <ActivityCommentEditForm value={value} onValueChange={vi.fn()} onSave={onSave} onCancel={onCancel} />,
  );
  return { field: screen.getByRole('textbox', { name: 'Edit comment' }), onSave, onCancel };
}

describe('ActivityCommentEditForm', () => {
  it('saves on Enter and cancels on Escape', () => {
    const { field, onSave, onCancel } = renderForm();

    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.keyDown(field, { key: 'Escape' });

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('leaves Enter and Escape to the input method while composing', () => {
    const { field, onSave, onCancel } = renderForm();

    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field, { key: 'Escape', isComposing: true });

    expect(onSave).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('does not save blank text', () => {
    const { field, onSave } = renderForm('   ');

    fireEvent.keyDown(field, { key: 'Enter' });

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
