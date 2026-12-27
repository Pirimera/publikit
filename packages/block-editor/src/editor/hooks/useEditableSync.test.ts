import { afterEach, describe, expect, it, vi } from 'bun:test';
import { renderHook } from '@testing-library/react';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { useEditableSync } from './useEditableSync';

let editor: Editor | null = null;

afterEach(() => {
  editor?.destroy();
  editor = null;
});

function createEditor(onUpdate: () => void) {
  editor = new Editor({
    extensions: [StarterKit],
    content: '<p>Saved body</p>',
    editable: false,
    onUpdate,
  });
  return editor;
}

describe('useEditableSync', () => {
  it('toggles editability without emitting an update (which hosts persist as an edit)', () => {
    const onUpdate = vi.fn();
    const created = createEditor(onUpdate);
    const barrier = { current: false };

    const { rerender } = renderHook(
      ({ readOnly }) => useEditableSync(created, readOnly, barrier, false),
      { initialProps: { readOnly: true } },
    );
    expect(created.isEditable).toBe(false);

    rerender({ readOnly: false });
    expect(created.isEditable).toBe(true);

    rerender({ readOnly: true });
    expect(created.isEditable).toBe(false);

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('keeps the editor read-only behind the write barrier or a content error', () => {
    const onUpdate = vi.fn();
    const created = createEditor(onUpdate);

    const { rerender } = renderHook(
      ({ barrier, contentError }) =>
        useEditableSync(created, false, { current: barrier }, contentError),
      { initialProps: { barrier: true, contentError: null as Error | null } },
    );
    expect(created.isEditable).toBe(false);

    rerender({ barrier: false, contentError: new Error('invalid content') });
    expect(created.isEditable).toBe(false);

    expect(onUpdate).not.toHaveBeenCalled();
  });
});
