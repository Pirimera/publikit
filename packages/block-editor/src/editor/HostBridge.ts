/**
 * Per-editor host bridge — replaces window CustomEvents for media, embed, SEO.
 * TipTap React host binds callbacks on `editor.storage.hostBridge` via `bindHostBridge`.
 */

import { Extension, type Editor } from '@tiptap/core';

export type HostMediaFilter = 'all' | 'image' | 'video' | 'audio' | 'document';

export interface HostBridgeStorage {
  requestMedia: ((filter?: HostMediaFilter) => void) | null;
  requestEmbed: (() => void) | null;
  /** Opens the host file chooser for image uploads. */
  requestImageUpload: (() => void) | null;
  runAiTool: (<TResult>(tool: string, input: unknown) => Promise<TResult>) | null;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    hostBridge: {
      openMediaPicker: (filter?: HostMediaFilter) => ReturnType;
      requestEmbedUrl: () => ReturnType;
      openImageUpload: () => ReturnType;
    };
  }

  interface Storage {
    hostBridge: HostBridgeStorage;
  }
}

/**
 * Attach host callbacks to an editor's bridge storage. Returns the unbind
 * cleanup so React hosts can pair it with an effect.
 */
export function bindHostBridge(editor: Editor, handlers: HostBridgeStorage): () => void {
  const storage = editor.storage.hostBridge;
  storage.requestMedia = handlers.requestMedia;
  storage.requestEmbed = handlers.requestEmbed;
  storage.runAiTool = handlers.runAiTool;
  storage.requestImageUpload = handlers.requestImageUpload;
  return () => {
    storage.requestMedia = null;
    storage.requestEmbed = null;
    storage.runAiTool = null;
    storage.requestImageUpload = null;
  };
}

export const HostBridge = Extension.create({
  name: 'hostBridge',

  addStorage(): HostBridgeStorage {
    return {
      requestMedia: null,
      requestEmbed: null,
      requestImageUpload: null,
      runAiTool: null,
    };
  },

  addCommands() {
    return {
      openMediaPicker:
        (filter: HostMediaFilter = 'all') =>
        ({ editor }) => {
          editor.storage.hostBridge.requestMedia?.(filter);
          return true;
        },
      requestEmbedUrl:
        () =>
        ({ editor }) => {
          editor.storage.hostBridge.requestEmbed?.();
          return true;
        },
      openImageUpload:
        () =>
        ({ editor }) => {
          editor.storage.hostBridge.requestImageUpload?.();
          return true;
        },
    };
  },
});
