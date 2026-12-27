import { useEffect, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { cn } from '@publikit/utils';
import { buildEditorExtensions } from '../editor/buildEditorExtensions';
import { migrateDocumentContent, resolveSchemaVersion } from '../lib/contentSchema';
import {
  resolveEditorPackBindings,
  type EditorPackRegistry,
} from '../lib/resolveEditorPackBindings';
import { unwrapTipTapContent } from '../lib/unwrapTipTapContent';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';
import { BlockEditorSkeleton } from '../editor/BlockEditorSkeleton';
import type { ResolveAttachmentUrl } from '../editor/extensions/AttachmentImage';

export interface BlockEditorPreviewProps {
  /** TipTap JSON, i18n map of docs, or HTML/JSON string. */
  content: Record<string, unknown> | string | undefined;
  schemaVersion?: number;
  enabledNodeTypes?: readonly string[];
  /** Host-resolved bindings (wins over registry). */
  packs?: readonly EditorPackBinding[];
  /** Domain pack catalog — resolve from metadata / content scan. */
  registry?: EditorPackRegistry;
  /** Resolves stored images (`attachmentId`) to display URLs. */
  resolveAttachmentUrl?: ResolveAttachmentUrl;
  /** Accessible name for the read-only document surface. */
  label?: string;
  className?: string;
}

/**
 * Read-only TipTap surface for in-app detail panes.
 * Uses the same pack resolution as `renderBlockEditorHtml` (NodeViews included).
 */
export function BlockEditorPreview({
  content,
  schemaVersion,
  enabledNodeTypes,
  packs,
  registry,
  resolveAttachmentUrl,
  label = 'Document preview',
  className,
}: BlockEditorPreviewProps) {
  // Packs resolve from the stored node types (migrations keep node names), then migrate the body.
  const resolvedPacks = useMemo(
    () => resolveEditorPackBindings({ packs, registry, enabledNodeTypes, content }),
    [packs, registry, enabledNodeTypes, content],
  );

  const resolvedContent = useMemo(() => {
    const unwrapped = unwrapTipTapContent(content);
    if (unwrapped && typeof unwrapped === 'object') {
      return migrateDocumentContent(
        unwrapped,
        resolveSchemaVersion({ schemaVersion }),
        resolvedPacks,
      );
    }
    return unwrapped || '';
  }, [content, schemaVersion, resolvedPacks]);

  const extensions = useMemo(
    () =>
      buildEditorExtensions({
        packs: resolvedPacks,
        enableHighlight: true,
        includeEditorChrome: false,
        preserveDisabledPacks: true,
        resolveAttachmentUrl: resolveAttachmentUrl ?? null,
      }),
    [resolvedPacks, resolveAttachmentUrl],
  );

  const editor = useEditor(
    {
      extensions,
      content: resolvedContent,
      immediatelyRender: false,
      editable: false,
      editorProps: {
        attributes: {
          class: 'focus:outline-none',
          'aria-label': label,
          'aria-readonly': 'true',
          'aria-multiline': 'true',
        },
      },
    },
    [extensions, label],
  );

  useEffect(() => {
    if (!editor) return;
    // The editor can be destroyed before the microtask runs (unmount, a new
    // `extensions` instance, StrictMode's double mount): skip it then.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || editor.isDestroyed) return;
      editor.commands.setContent(resolvedContent || '', { emitUpdate: false });
    });
    return () => {
      cancelled = true;
    };
  }, [editor, resolvedContent]);

  if (!editor) {
    return <BlockEditorSkeleton lines={3} className={className} />;
  }

  return (
    <div className={cn('block-editor read-only', className)} data-density="compact">
      <EditorContent editor={editor} />
    </div>
  );
}
