import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { buildEditorExtensions } from '../buildEditorExtensions';
import { renderBlockEditorHtml } from '../../lib/renderBlockEditorHtml';
import { hydrateAttachmentImages } from '../../lib/hydrateAttachmentImages';

const doc = {
  type: 'doc',
  content: [{ type: 'image', attrs: { attachmentId: 'att-1', alt: 'Chart', src: null } }],
};

const editors: Editor[] = [];

function makeEditor(options: Parameters<typeof buildEditorExtensions>[0], content: object = doc) {
  const element = document.createElement('div');
  document.body.appendChild(element);
  const editor = new Editor({
    element,
    extensions: buildEditorExtensions({ includeEditorChrome: false, ...options }),
    content,
  });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
  document.body.innerHTML = '';
});

describe('stored images', () => {
  it('serialise the reference, never a URL', () => {
    const html = renderBlockEditorHtml({ content: doc });
    expect(html).toContain('data-attachment-id="att-1"');
    expect(html).not.toContain('src=');
  });

  it('round-trip the reference through HTML', () => {
    const editor = makeEditor({}, '<img data-attachment-id="att-2" alt="x">');
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: 'image',
      attrs: { attachmentId: 'att-2' },
    });
  });

  it('resolve the display URL in the editor', async () => {
    const resolve = vi.fn().mockResolvedValue('https://cdn.example/att-1.png');
    const editor = makeEditor({ resolveAttachmentUrl: resolve });
    await vi.waitFor(() => {
      const img = editor.view.dom.querySelector('img');
      expect(img?.getAttribute('src')).toBe('https://cdn.example/att-1.png');
    });
    expect(resolve).toHaveBeenCalledWith('att-1', undefined);
    expect(editor.view.dom.querySelector('img')?.getAttribute('alt')).toBe('Chart');
  });

  it('hydrate static HTML and retry once on a failed (expired) URL', async () => {
    const root = document.createElement('div');
    root.innerHTML = renderBlockEditorHtml({ content: doc });
    const resolve = vi
      .fn()
      .mockResolvedValueOnce('https://cdn.example/old.png')
      .mockResolvedValueOnce('https://cdn.example/new.png');
    hydrateAttachmentImages(root, resolve);
    const img = root.querySelector('img');
    if (!img) throw new Error('expected an attachment image');
    await vi.waitFor(() => expect(img.getAttribute('src')).toBe('https://cdn.example/old.png'));
    img.dispatchEvent(new Event('error'));
    await vi.waitFor(() => expect(img.getAttribute('src')).toBe('https://cdn.example/new.png'));
    expect(resolve).toHaveBeenLastCalledWith('att-1', { refresh: true });
    img.dispatchEvent(new Event('error'));
    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it('upload images through the host and insert stored nodes', async () => {
    const upload = vi.fn().mockResolvedValue({ attachmentId: 'att-9', name: 'photo.png' });
    const editor = makeEditor(
      { includeEditorChrome: true, uploadImage: upload },
      { type: 'doc', content: [{ type: 'paragraph' }] },
    );
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    const notImage = new File(['x'], 'notes.txt', { type: 'text/plain' });
    expect(editor.commands.uploadImages([file, notImage])).toBe(true);
    await vi.waitFor(() =>
      expect(JSON.stringify(editor.getJSON())).toContain('"attachmentId":"att-9"'),
    );
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('render a caption as a figure and read it back', () => {
    const captioned = {
      type: 'doc',
      content: [{ type: 'image', attrs: { src: 'https://cdn.example/a.png', alt: 'A', caption: 'Photo: A', size: 'medium' } }],
    };
    const html = renderBlockEditorHtml({ content: captioned });
    expect(html).toContain('<figure data-image="" data-size="medium">');
    expect(html).toContain('<figcaption>Photo: A</figcaption>');
    const editor = makeEditor({}, html);
    expect(editor.getJSON().content?.[0]?.attrs).toMatchObject({
      src: 'https://cdn.example/a.png',
      alt: 'A',
      caption: 'Photo: A',
      size: 'medium',
    });
  });

  it('update alt text, caption and size; empty text clears them', () => {
    const editor = makeEditor({}, { type: 'doc', content: [{ type: 'image', attrs: { src: 'https://cdn.example/a.png' } }] });
    editor.commands.setNodeSelection(0);
    editor.commands.updateImage({ alt: ' Chart ', caption: 'Q3', size: 'small' });
    expect(editor.getJSON().content?.[0]?.attrs).toMatchObject({ alt: 'Chart', caption: 'Q3', size: 'small' });
    expect(editor.view.dom.querySelector('figcaption')?.textContent).toBe('Q3');
    editor.commands.updateImage({ caption: '  ', size: 'full' });
    expect(editor.getJSON().content?.[0]?.attrs).toMatchObject({ caption: null, size: null });
  });

  it('report upload failures to the host', async () => {
    const onError = vi.fn();
    const editor = makeEditor(
      { includeEditorChrome: true, uploadImage: vi.fn().mockRejectedValue(new Error('quota')), onImageUploadError: onError },
      { type: 'doc', content: [{ type: 'paragraph' }] },
    );
    editor.commands.uploadImages([new File(['x'], 'big.png', { type: 'image/png' })]);
    await vi.waitFor(() => expect(onError).toHaveBeenCalled());
  });
});
