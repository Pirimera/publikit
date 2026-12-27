import { afterEach, beforeAll, describe, expect, it, vi } from 'bun:test';
import { render } from '@testing-library/react';
import { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { ContextToolbar } from './ContextToolbar';

const isParagraph = (editor: Editor) => editor.isActive('paragraph');

let editor: Editor | null = null;

beforeAll(() => {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe('ContextToolbar', () => {
  it('does not re-dispatch bubble menu options when its parent re-renders', () => {
    editor = new Editor({ extensions: [StarterKit], content: '<p>Hi</p>' });
    const ed = editor;
    const toolbar = () => (
      <ContextToolbar editor={ed} pluginKey="testToolbar" label="Test" isActive={isParagraph}>
        <span />
      </ContextToolbar>
    );
    const { rerender } = render(toolbar());
    const dispatch = vi.spyOn(ed.view, 'dispatch');

    // A transaction re-renders editor-state consumers; a fresh `options` / `shouldShow` would
    // dispatch `updateOptions`, which is another transaction: an endless loop.
    rerender(toolbar());
    rerender(toolbar());

    expect(dispatch).not.toHaveBeenCalled();
  });
});
