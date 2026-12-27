import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import type { EditorUploadedAsset } from '../../types/editor-services';

export interface ImageUploadOptions {
  /** Host upload; null disables paste/drop/picker uploads. */
  upload: ((file: File) => Promise<EditorUploadedAsset>) | null;
  onError: ((error: unknown, file: File) => void) | null;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    imageUpload: {
      /** Upload image files and insert them at `pos` (default: selection). */
      uploadImages: (files: File[], pos?: number) => ReturnType;
    };
  }
}

export function imageFiles(list: FileList | File[] | null | undefined): File[] {
  return Array.from(list ?? []).filter((file) => file.type.startsWith('image/'));
}

async function uploadAndInsert(
  view: EditorView,
  upload: (file: File) => Promise<EditorUploadedAsset>,
  onError: ImageUploadOptions['onError'],
  files: File[],
  pos: number,
): Promise<void> {
  let insertAt = pos;
  for (const file of files) {
    try {
      const asset = await upload(file);
      const node = view.state.schema.nodes.image?.create({
        attachmentId: asset.attachmentId,
        alt: asset.name || null,
        src: null,
      });
      if (!node) return;
      const at = Math.min(insertAt, view.state.doc.content.size);
      view.dispatch(view.state.tr.insert(at, node));
      insertAt = at + node.nodeSize;
    } catch (error) {
      onError?.(error, file);
    }
  }
}

/** Paste / drop image files → host upload → stored image nodes. */
export const ImageUpload = Extension.create<ImageUploadOptions>({
  name: 'imageUpload',

  addOptions() {
    return { upload: null, onError: null };
  },

  addCommands() {
    return {
      uploadImages:
        (files, pos) =>
        ({ editor }) => {
          const { upload, onError } = this.options;
          const images = imageFiles(files);
          if (!upload || images.length === 0) return false;
          void uploadAndInsert(editor.view, upload, onError, images, pos ?? editor.state.selection.to);
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const { upload, onError } = this.options;
    if (!upload) return [];
    return [
      new Plugin({
        key: new PluginKey('imageUpload'),
        props: {
          handlePaste: (view, event) => {
            const images = imageFiles(event.clipboardData?.files);
            if (images.length === 0) return false;
            event.preventDefault();
            void uploadAndInsert(view, upload, onError, images, view.state.selection.to);
            return true;
          },
          handleDrop: (view, event, _slice, moved) => {
            if (moved) return false;
            const images = imageFiles(event.dataTransfer?.files);
            if (images.length === 0) return false;
            event.preventDefault();
            const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
            void uploadAndInsert(view, upload, onError, images, coords?.pos ?? view.state.selection.to);
            return true;
          },
        },
      }),
    ];
  },
});
