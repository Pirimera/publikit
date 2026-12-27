/**
 * Public surface for TipTap domain packs (Journal / Wiki).
 * Prefer this entry over deep imports into internals.
 */

// Keep TipTap's command and storage augmentations in the emitted declaration graph.
export type { HostBridgeStorage, HostMediaFilter } from './editor/HostBridge';

export {
  withDataAttributeSerialization,
  type AttrKind,
  type DataAttrSpec,
} from './lib/attrSerialization';
export {
  isNodeViewEditable,
  stopNodeViewInputPropagation,
} from './lib/nodeViewGuards';
export { sanitizeEditorUrl } from './lib/safeUrl';
export { NodeViewControls } from './editor/NodeViewControls';
export { StructuredRowsEditor } from './editor/extensions/StructuredRowsEditor';
export { BlockEditorAiLoadingIcon } from './ai/ui/BlockEditorAiLoadingIcon';
export type {
  EditorExtensionPack,
  EditorPackMediaContext,
  EditorPackMigration,
  EditorSlashCategory,
} from './types/extension-pack';
export type { MediaAsset } from './types/config-provider';
export type { EditorPackBinding } from './editor/buildEditorExtensions';
export type { CommandItem, CommandCategory } from './editor/extensions/slashCommandItems';
export type { TipTapNode } from './lib/contentSchema';
export {
  useEditorOptionalComponents,
  useBlockEditorConfig,
} from './host/BlockEditorRootContext';
