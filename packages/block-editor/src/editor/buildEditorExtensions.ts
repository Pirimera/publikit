/**
 * Shared TipTap extension builder for edit, preview and fixture surfaces.
 *
 * Domain packs are injected by the host (Journal / Wiki / Docs). The shared
 * feature only owns core runtime extensions.
 */

import { getExtensionField, type Extensions, type Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Highlight from '@tiptap/extension-highlight';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCaret from '@tiptap/extension-collaboration-caret';
import Details, { DetailsContent, DetailsSummary } from '@tiptap/extension-details';
import NodeRange from '@tiptap/extension-node-range';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Markdown } from '@tiptap/markdown';
import type * as Y from 'yjs';
import { AttachmentImage, type ResolveAttachmentUrl } from './extensions/AttachmentImage';
import { ImageUpload, type ImageUploadOptions } from './extensions/ImageUpload';
import { HostBridge } from './HostBridge';
import { Callout } from './extensions/CalloutExtension';
import { TaskListInputRules } from './extensions/TaskListInputRules';
import { BlockKeyboard } from './extensions/BlockKeyboard';
import { MentionNode } from './extensions/MentionNode';
import { MarkdownPaste } from './extensions/MarkdownPaste';
import { SearchReplace } from './extensions/SearchReplace';
import { TextMarks } from './extensions/TextMarks';
import { codeLowlight } from './extensions/codeLanguages';
import { isAllowedEditorUrl } from '../lib/safeUrl';
import { FALLBACK_PRESENCE_COLOR } from '../lib/collaboration/types';
import type { EditorAwarenessBridge } from '../types/editor-services';
import type { EditorExtensionPack } from '../types/extension-pack';

/** Logical alignments, so a document reads the same in LTR and RTL. */
export const TEXT_ALIGNMENTS = ['start', 'center', 'end'] as const;
export type TextAlignment = (typeof TEXT_ALIGNMENTS)[number];

/** Caret identity is not an option: hosts push it with `updateUser`, so a rename never rebuilds the editor. */
export interface CollaborationExtensionOptions {
  ydoc: Y.Doc;
  provider?: EditorAwarenessBridge | null;
}

export interface EditorPackBinding {
  pack: EditorExtensionPack;
  enabled: boolean;
}

/** Copy the extension builder renders (placeholders, collaboration caret). */
export interface EditorExtensionLabels {
  /** Empty-paragraph placeholder. */
  placeholder: string;
  /** Empty-heading placeholder. */
  headingPlaceholder: (level: number) => string;
  /** Caret name when the collaborator has no display name. */
  anonymousUser: string;
}

/** English fallbacks; editor hosts pass translated labels (`chrome.*` keys). */
export const DEFAULT_EDITOR_EXTENSION_LABELS: EditorExtensionLabels = {
  placeholder: "Type '/' for commands or start writing…",
  headingPlaceholder: (level) => `Heading ${level}`,
  anonymousUser: 'Anonymous',
};

export interface BuildEditorExtensionsOptions {
  /** Host-assembled domain packs (Journal / Wiki). Docs passes []. */
  packs?: readonly EditorPackBinding[];
  /** Overrides `labels.placeholder`. */
  placeholder?: string;
  labels?: Partial<EditorExtensionLabels>;
  /** Include host-bridge, upload + node-range chrome (slash menu and drag handle mount in React). */
  includeEditorChrome?: boolean;
  /**
   * When true (default), disabled packs still register preservation
   * nodes so known JSON survives load/save.
   */
  preserveDisabledPacks?: boolean;
  enableHighlight?: boolean;
  /** Resolves stored images (`attachmentId`) to display URLs. */
  resolveAttachmentUrl?: ResolveAttachmentUrl | null;
  /** Host upload for pasted/dropped/picked images. */
  uploadImage?: ImageUploadOptions['upload'];
  onImageUploadError?: ImageUploadOptions['onError'];
  collaboration?: CollaborationExtensionOptions | null;
}

/**
 * Strip interactive NodeViews while keeping name, group, atom and attributes.
 * Used when a pack is capability-disabled but content must still round-trip.
 */
export function asPreservationNode(extension: Node): Node {
  return extension.extend({
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement('div');
        dom.className = 'block-editor-preserved-node';
        dom.dataset.type = node.type.name;
        dom.dataset.preserved = 'true';
        dom.setAttribute('contenteditable', 'false');
        return { dom };
      };
    },
  });
}

/**
 * Markdown export for a pack node that defines no `renderMarkdown`: its children, so the text
 * survives (the markdown serializer drops unknown nodes with their content).
 */
export function withMarkdownFallback(extension: Node): Node {
  if (getExtensionField(extension, 'renderMarkdown')) return extension;
  const content = getExtensionField(extension, 'content');
  const inlineContent = typeof content === 'string' && /\b(inline|text)\b/.test(content);
  return extension.extend({
    renderMarkdown: (node, helpers) =>
      node.content?.length ? helpers.renderChildren(node.content, inlineContent ? '' : '\n\n') : '',
  });
}

function packNodes(nodes: readonly Node[], enabled: boolean, preserve: boolean): Node[] {
  if (enabled) return nodes.map(withMarkdownFallback);
  if (!preserve) return [];
  return nodes.map((node) => withMarkdownFallback(asPreservationNode(node)));
}

export function buildEditorExtensions(options: BuildEditorExtensionsOptions): Extensions {
  const {
    packs = [],
    placeholder: placeholderOption,
    labels: labelsOption,
    includeEditorChrome = true,
    preserveDisabledPacks = true,
    enableHighlight = true,
    resolveAttachmentUrl = null,
    uploadImage = null,
    onImageUploadError = null,
    collaboration = null,
  } = options;

  const labels: EditorExtensionLabels = { ...DEFAULT_EDITOR_EXTENSION_LABELS, ...labelsOption };
  const placeholder = placeholderOption ?? labels.placeholder;
  const collaborationEnabled = Boolean(collaboration?.ydoc);

  const domainNodes = packs.flatMap(({ pack, enabled }) =>
    packNodes(pack.nodes, enabled, preserveDisabledPacks),
  );

  const domainExtras = packs.flatMap(({ pack, enabled }) =>
    enabled && pack.extensions ? [...pack.extensions] : [],
  );

  const extensions: Extensions = [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      bulletList: { keepMarks: true, keepAttributes: false },
      orderedList: { keepMarks: true, keepAttributes: false },
      dropcursor: { color: 'hsl(var(--primary))', width: 2 },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        HTMLAttributes: { class: 'editor-link' },
        isAllowedUri: (url, ctx) => {
          if (!ctx.defaultValidate(url)) return false;
          return isAllowedEditorUrl(url);
        },
        validate: (url) => isAllowedEditorUrl(url),
      },
      codeBlock: false,
      ...(collaborationEnabled ? { undoRedo: false } : {}),
    }),
    Placeholder.configure({
      placeholder: ({ node }) => {
        if (node.type.name === 'heading') {
          return labels.headingPlaceholder(Number(node.attrs.level));
        }
        return placeholder;
      },
      showOnlyWhenEditable: true,
      showOnlyCurrent: true,
    }),
    TaskList.configure({
      HTMLAttributes: { class: 'task-list' },
    }),
    TaskItem.configure({
      nested: true,
      HTMLAttributes: { class: 'task-item' },
    }),
    AttachmentImage.configure({
      inline: false,
      allowBase64: false,
      HTMLAttributes: { class: 'editor-image' },
      resolveAttachmentUrl,
    }),
    ...(enableHighlight ? [Highlight.configure({ multicolor: false })] : []),
    CodeBlockLowlight.configure({
      lowlight: codeLowlight,
      defaultLanguage: null,
      HTMLAttributes: { class: 'editor-code-block' },
    }),
    TableKit.configure({
      table: { resizable: includeEditorChrome, HTMLAttributes: { class: 'editor-table' } },
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
      alignments: [...TEXT_ALIGNMENTS],
      defaultAlignment: null,
    }),
    MentionNode,
    Callout,
    Details.configure({
      persist: true,
      HTMLAttributes: { class: 'editor-details' },
    }),
    DetailsSummary,
    DetailsContent,
    TaskListInputRules,
    CharacterCount,
    Markdown,
    ...(includeEditorChrome
      ? [
          HostBridge,
          ImageUpload.configure({ upload: uploadImage, onError: onImageUploadError }),
          NodeRange,
          BlockKeyboard,
          MarkdownPaste,
          SearchReplace,
          TextMarks,
        ]
      : []),
    ...domainNodes,
    ...domainExtras,
  ];

  if (collaboration?.ydoc) {
    extensions.push(
      Collaboration.configure({
        document: collaboration.ydoc,
      }),
    );

    if (collaboration.provider) {
      extensions.push(
        CollaborationCaret.configure({
          provider: collaboration.provider,
          user: {
            name: labels.anonymousUser,
            color: FALLBACK_PRESENCE_COLOR,
          },
        }),
      );
    }
  }

  return extensions;
}
