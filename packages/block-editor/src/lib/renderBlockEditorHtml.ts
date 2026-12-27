import { generateHTML, type JSONContent } from '@tiptap/core';
import { buildEditorExtensions } from '../editor/buildEditorExtensions';
import { migrateDocumentContent, resolveSchemaVersion } from './contentSchema';
import {
  resolveEditorPackBindings,
  type ResolveEditorPackBindingsOptions,
} from './resolveEditorPackBindings';
import { unwrapTipTapContent } from './unwrapTipTapContent';

export interface RenderBlockEditorHtmlOptions extends ResolveEditorPackBindingsOptions {
  enableHighlight?: boolean;
  schemaVersion?: number;
}

/**
 * Render TipTap JSON (or legacy HTML string) to HTML using the same extension
 * registry as the live editor. JSON rendering needs a browser DOM.
 * @throws When rendering a document without a DOM.
 */
export function renderBlockEditorHtml(options: RenderBlockEditorHtmlOptions): string {
  const { enableHighlight = true, schemaVersion, ...resolveOptions } = options;
  const unwrapped = unwrapTipTapContent(resolveOptions.content);

  let doc: JSONContent | null = null;

  if (unwrapped && typeof unwrapped === 'object') {
    doc = unwrapped as JSONContent;
  } else if (typeof unwrapped === 'string' && unwrapped.trim()) {
    // Legacy HTML blobs — return as-is for DOMPurify at the call site.
    return unwrapped;
  }

  if (!doc || doc.type !== 'doc') {
    return '<p></p>';
  }

  // TipTap core serializes through ProseMirror and document.implementation.
  // Missing browser APIs must never look like a successful export of an empty page.
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('renderBlockEditorHtml requires a browser DOM to render TipTap JSON');
  }

  const packs = resolveEditorPackBindings({
    ...resolveOptions,
    content: doc as Record<string, unknown>,
  });

  const extensions = buildEditorExtensions({
    packs,
    enableHighlight,
    includeEditorChrome: false,
    preserveDisabledPacks: true,
    collaboration: null,
  });

  try {
    const body = migrateDocumentContent(doc, resolveSchemaVersion({ schemaVersion }), packs);
    return generateHTML(body, extensions);
  } catch {
    return '<p></p>';
  }
}
