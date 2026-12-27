import { describe, expect, it, vi } from 'bun:test';
import { createBlockEditorAiHandle } from './editorAiHandle';

function createMockEditor(selection: { from: number; to: number; empty: boolean }, text: string) {
  const chain = {
    focus: vi.fn().mockReturnThis(),
    insertContentAt: vi.fn().mockReturnThis(),
    run: vi.fn(),
  };

  return {
    state: {
      selection,
      doc: {
        content: { size: text.length },
        textBetween: vi.fn((_from: number, _to: number) => text),
        nodesBetween: vi.fn((_from: number, _to: number, f: (node: { isText: boolean; marks: unknown[]; text?: string }) => void) => {
          f({ isText: true, marks: [], text });
        }),
        resolve: vi.fn((_pos: number) => ({
          depth: 1,
          node: vi.fn(() => ({ isTextblock: true })),
          start: vi.fn(() => 0),
          end: vi.fn(() => text.length),
        })),
      },
    },
    chain: vi.fn(() => chain),
    commands: { undo: vi.fn(), redo: vi.fn() },
    can: vi.fn(() => ({ undo: vi.fn(() => true), redo: vi.fn(() => false) })),
  } as unknown as Parameters<typeof createBlockEditorAiHandle>[0];
}

describe('createBlockEditorAiHandle', () => {
  it('reads selected text and replaces it', () => {
    const editor = createMockEditor({ from: 0, to: 5, empty: false }, 'hello');
    const handle = createBlockEditorAiHandle(editor);

    expect(handle.getActionText()).toBe('hello');
    handle.replaceActionText('world');

    expect(editor.chain).toHaveBeenCalled();
  });

  it('falls back to current text block when selection is empty', () => {
    const editor = createMockEditor({ from: 2, to: 2, empty: true }, 'block text');
    const handle = createBlockEditorAiHandle(editor);

    expect(handle.getActionText()).toBe('block text');
  });
});
