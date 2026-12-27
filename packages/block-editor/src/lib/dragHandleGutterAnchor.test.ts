import { describe, expect, it, vi } from 'bun:test';
import type { Editor } from '@tiptap/core';
import { createDragHandleGutterVirtualElement, dragHandlePlacement } from './dragHandleGutterAnchor';

describe('createDragHandleGutterVirtualElement', () => {
  it('returns null without a node position', () => {
    const editor = { isDestroyed: false } as Editor;
    expect(createDragHandleGutterVirtualElement(editor, null)).toBeNull();
  });

  it('pins X to the editor content column and Y to the hovered node', () => {
    const nodeEl = document.createElement('li');
    Object.defineProperty(nodeEl, 'getBoundingClientRect', {
      value: () => new DOMRect(120, 200, 300, 24),
    });

    const editorEl = document.createElement('div');
    Object.defineProperty(editorEl, 'getBoundingClientRect', {
      value: () => new DOMRect(40, 0, 600, 800),
    });
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      paddingLeft: '48px',
    } as CSSStyleDeclaration);

    const editor = {
      isDestroyed: false,
      view: {
        dom: editorEl,
        nodeDOM: vi.fn(() => nodeEl),
      },
    } as unknown as Editor;

    const ve = createDragHandleGutterVirtualElement(editor, 10);
    if (!ve) throw new Error('expected a gutter virtual element');
    const rect = ve.getBoundingClientRect();
    // Indented list item is at x=120; gutter anchor must stay at editor.left + padding.
    expect(rect.left).toBe(88);
    expect(rect.top).toBe(200);
    expect(rect.height).toBe(24);
    expect(rect.width).toBe(0);
  });
  it('pins X to the inline-start (right) edge of the content column in RTL', () => {
    const nodeEl = document.createElement('li');
    Object.defineProperty(nodeEl, 'getBoundingClientRect', {
      value: () => new DOMRect(120, 200, 300, 24),
    });

    const editorEl = document.createElement('div');
    Object.defineProperty(editorEl, 'getBoundingClientRect', {
      value: () => new DOMRect(40, 0, 600, 800),
    });
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      paddingLeft: '16px',
      paddingRight: '48px',
    } as CSSStyleDeclaration);

    const editor = {
      isDestroyed: false,
      view: {
        dom: editorEl,
        nodeDOM: vi.fn(() => nodeEl),
      },
    } as unknown as Editor;

    const ve = createDragHandleGutterVirtualElement(editor, 10, 'rtl');
    if (!ve) throw new Error('expected a gutter virtual element');
    // editor.right (640) - padding-inline-start (48px on the right in RTL).
    expect(ve.getBoundingClientRect().left).toBe(592);
  });

  it('places the rail outside the start edge for each direction', () => {
    expect(dragHandlePlacement('ltr')).toBe('left-start');
    expect(dragHandlePlacement('rtl')).toBe('right-start');
  });
});
