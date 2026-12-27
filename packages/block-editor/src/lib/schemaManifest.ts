/**
 * Core TipTap content node inventory for the shared block editor. Domain packs
 * declare their own nodes (`EditorExtensionPack.nodes`).
 */

/** Documents without metadata.schemaVersion (legacy / fixtures). */
export const FIXTURE_SCHEMA_VERSION = 0;

/** Content nodes registered by TipTap StarterKit + core feature extensions. */
export const CORE_CONTENT_NODE_TYPES = [
  'doc',
  'paragraph',
  'text',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'taskList',
  'taskItem',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'hardBreak',
  'image',
  'callout',
  'details',
  'detailsSummary',
  'detailsContent',
  'table',
  'tableRow',
  'tableHeader',
  'tableCell',
  'mention',
] as const;
