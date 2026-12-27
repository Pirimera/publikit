import { describe, expect, it, vi } from 'bun:test';
import type { Editor } from '@tiptap/core';
import { openInsertBlockMenu } from './openInsertBlockMenu';

function mockEditor(options: {
  node: { isTextblock: boolean; content: { size: number }; nodeSize: number } | null;
  isDestroyed?: boolean;
}) {
  const run = vi.fn(() => true);
  const chainApi = {
    focus: vi.fn(),
    setTextSelection: vi.fn(),
    insertContent: vi.fn(),
    insertContentAt: vi.fn(),
    run,
  };
  // Fluent chain
  chainApi.focus.mockReturnValue(chainApi);
  chainApi.setTextSelection.mockReturnValue(chainApi);
  chainApi.insertContent.mockReturnValue(chainApi);
  chainApi.insertContentAt.mockReturnValue(chainApi);

  const editor = {
    isDestroyed: options.isDestroyed ?? false,
    state: {
      doc: {
        nodeAt: vi.fn(() => options.node),
      },
    },
    chain: vi.fn(() => chainApi),
  } as unknown as Editor;

  return { editor, chainApi, run };
}

describe('openInsertBlockMenu', () => {
  it('returns false when pos or node is missing', () => {
    const { editor } = mockEditor({ node: null });
    expect(openInsertBlockMenu(editor, null)).toBe(false);
    expect(openInsertBlockMenu(editor, 0)).toBe(false);
  });

  it('inserts / inside an empty textblock', () => {
    const { editor, chainApi, run } = mockEditor({
      node: { isTextblock: true, content: { size: 0 }, nodeSize: 2 },
    });

    expect(openInsertBlockMenu(editor, 10)).toBe(true);
    expect(chainApi.setTextSelection).toHaveBeenCalledWith(11);
    expect(chainApi.insertContent).toHaveBeenCalledWith('/');
    expect(chainApi.insertContentAt).not.toHaveBeenCalled();
    expect(run).toHaveBeenCalled();
  });

  it('inserts a paragraph after a non-empty block then opens slash', () => {
    const { editor, chainApi } = mockEditor({
      node: { isTextblock: true, content: { size: 4 }, nodeSize: 6 },
    });

    expect(openInsertBlockMenu(editor, 10)).toBe(true);
    expect(chainApi.insertContentAt).toHaveBeenCalledWith(16, { type: 'paragraph' });
    expect(chainApi.setTextSelection).toHaveBeenCalledWith(17);
    expect(chainApi.insertContent).toHaveBeenCalledWith('/');
  });
});
