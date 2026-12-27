import { mergeAttributes } from '@tiptap/core';
import Image, { type ImageOptions } from '@tiptap/extension-image';

/** `refresh`: the last URL failed to load — skip any cache. */
export type ResolveAttachmentUrl = (
  attachmentId: string,
  options?: { refresh?: boolean },
) => Promise<string | null>;

/** Display widths relative to the text column; no size means full width. */
export const IMAGE_SIZES = ['small', 'medium', 'full'] as const;
export type ImageSize = (typeof IMAGE_SIZES)[number];

export function isImageSize(value: unknown): value is ImageSize {
  return typeof value === 'string' && (IMAGE_SIZES as readonly string[]).includes(value);
}

export interface AttachmentImageOptions {
  /** Turns `attachmentId` into a display URL; images without it keep `src`. */
  resolveAttachmentUrl: ResolveAttachmentUrl | null;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    attachmentImage: {
      /** Insert an image stored by the host (no URL kept in the document). */
      setAttachmentImage: (options: { attachmentId: string; alt?: string }) => ReturnType;
      /** Update alt text, caption or size of the selected image; empty strings clear them. */
      updateImage: (attrs: { alt?: string | null; caption?: string | null; size?: ImageSize | null }) => ReturnType;
    };
  }
}

function emptyToNull(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value?.trim() ?? '';
  return trimmed ? trimmed : null;
}

/**
 * TipTap `image` with an optional host `attachmentId`, caption and size. Stored images render as
 * `<img data-attachment-id>` (no `src`); the editor and previews resolve the id through the host
 * and retry once when an expired URL fails to load. A caption wraps the image in `<figure>`.
 */
export const AttachmentImage = Image.extend<ImageOptions & AttachmentImageOptions>({
  addOptions() {
    return {
      ...(this.parent?.() as ImageOptions),
      resolveAttachmentUrl: null,
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-image]',
        getAttrs: (figure) => {
          const img = figure.querySelector('img');
          if (!img) return false;
          return {
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt'),
            title: img.getAttribute('title'),
            attachmentId: img.getAttribute('data-attachment-id'),
          };
        },
      },
      // Stored images have no `src`; the base rule only matches `img[src]`.
      { tag: 'img[data-attachment-id]' },
      ...(this.parent?.() ?? []),
    ];
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      attachmentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-attachment-id'),
        renderHTML: (attributes) =>
          attributes.attachmentId ? { 'data-attachment-id': attributes.attachmentId } : {},
      },
      caption: {
        default: null,
        parseHTML: (element) =>
          element.tagName === 'FIGURE' ? element.querySelector('figcaption')?.textContent?.trim() || null : null,
        // Rendered as the figcaption, not as an attribute.
        renderHTML: () => ({}),
      },
      size: {
        default: null,
        parseHTML: (element) => {
          const size = element.getAttribute('data-size');
          return isImageSize(size) ? size : null;
        },
        renderHTML: (attributes) => (isImageSize(attributes.size) ? { 'data-size': attributes.size } : {}),
      },
    };
  },

  renderHTML({ node, HTMLAttributes }) {
    const img = ['img', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)] as const;
    const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption : '';
    if (!caption) return img;
    const size = isImageSize(node.attrs.size) ? { 'data-size': node.attrs.size } : {};
    return ['figure', { 'data-image': '', ...size }, img, ['figcaption', {}, caption]];
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setAttachmentImage:
        ({ attachmentId, alt }) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { attachmentId, alt: alt ?? null, src: null },
          }),
      updateImage:
        ({ alt, caption, size }) =>
        ({ commands }) => {
          const attrs: Record<string, unknown> = {};
          if (alt !== undefined) attrs.alt = emptyToNull(alt);
          if (caption !== undefined) attrs.caption = emptyToNull(caption);
          if (size !== undefined) attrs.size = size === 'full' ? null : size;
          return commands.updateAttributes(this.name, attrs);
        },
    };
  },

  addNodeView() {
    const resolve = this.options.resolveAttachmentUrl;
    const htmlAttributes = this.options.HTMLAttributes as Record<string, string>;
    return ({ node }) => {
      const figure = document.createElement('figure');
      figure.className = 'editor-figure';
      figure.dataset.image = '';
      const img = document.createElement('img');
      for (const [key, value] of Object.entries(htmlAttributes)) img.setAttribute(key, value);
      const figcaption = document.createElement('figcaption');
      figure.append(img, figcaption);
      let current = node;
      let retried = false;

      const apply = (refresh = false) => {
        const { src, alt, title, attachmentId, caption, size } = current.attrs as Record<string, string | null>;
        if (alt) img.alt = alt;
        else img.removeAttribute('alt');
        if (title) img.title = title;
        else img.removeAttribute('title');
        figcaption.textContent = caption ?? '';
        figcaption.hidden = !caption;
        if (isImageSize(size)) figure.dataset.size = size;
        else delete figure.dataset.size;
        if (attachmentId) {
          img.dataset.attachmentId = attachmentId;
          img.removeAttribute('src');
          if (resolve) {
            void resolve(attachmentId, refresh ? { refresh } : undefined).then((url) => {
              if (url && current.attrs.attachmentId === attachmentId) img.src = url;
            });
          }
        } else {
          delete img.dataset.attachmentId;
          if (src) img.src = src;
          else img.removeAttribute('src');
        }
      };

      img.addEventListener('error', () => {
        // Host URLs expire: ask once more for a fresh one.
        if (!retried && resolve && current.attrs.attachmentId) {
          retried = true;
          apply(true);
        }
      });

      apply();

      return {
        dom: figure,
        update: (updated) => {
          if (updated.type !== current.type) return false;
          const sourceChanged =
            updated.attrs.attachmentId !== current.attrs.attachmentId || updated.attrs.src !== current.attrs.src;
          current = updated;
          if (sourceChanged) retried = false;
          apply();
          return true;
        },
      };
    };
  },
});
