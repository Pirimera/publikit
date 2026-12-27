import { describe, expect, it, vi } from 'bun:test';
import { renderHook } from '@testing-library/react';
import type { Editor } from '@tiptap/react';
import { useEditorPersistence } from './useEditorPersistence';

function setup() {
  const json = { type: 'doc', content: [{ type: 'paragraph' }] };
  const editor = { getJSON: () => json } as unknown as Editor;
  const onChange = vi.fn();
  const onJsonChange = vi.fn();
  const writeBarrierRef = { current: false };
  const isInternalChangeRef = { current: false };
  const view = renderHook(() => useEditorPersistence({
    onChange, onJsonChange, writeBarrierRef, isInternalChangeRef,
  }));
  return { ...view, json, editor, onChange, onJsonChange, writeBarrierRef };
}

describe('editor persistence during teardown', () => {
  it('does not turn a remote transaction into a local write', () => {
    const { result, unmount, editor, json, onChange, onJsonChange } = setup();
    result.current.scheduleJsonOnly(editor);
    unmount();
    expect(onJsonChange).toHaveBeenCalledWith(json);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the local edit if a remote transaction arrives during the debounce', () => {
    const { result, unmount, editor, json, onChange } = setup();
    result.current.schedulePersist(editor);
    result.current.scheduleJsonOnly(editor);
    unmount();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(JSON.stringify(json));
  });

  it('respects a newly activated write barrier', () => {
    const { result, unmount, editor, onChange, writeBarrierRef } = setup();
    result.current.schedulePersist(editor);
    writeBarrierRef.current = true;
    unmount();
    expect(onChange).not.toHaveBeenCalled();
  });
});
