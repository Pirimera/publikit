/**
 * Shared TipTap block editor — `@publikit/block-editor`.
 *
 * Pack authors: `@publikit/block-editor/pack-kit`.
 * Preview: `BlockEditorPreview` · `renderBlockEditorHtml`.
 */

// Keep TipTap's command and storage augmentations in the emitted declaration graph.
export type { HostBridgeStorage, HostMediaFilter } from './editor/HostBridge';

export {
  BlockEditorRoot,
  useBlockEditorConfig,
  useEntityAdapter,
  useEntityType,
  useEditorFeatureFlags,
  useEditorFeature,
  useEditorNavigation,
  useEntityId,
  useEditorNavigate,
  useEditorUser,
  useEditorProfileId,
  useEditorCurrentWorkspace,
  useEditorMentionMembers,
  useEditorOptionalComponents,
  type BlockEditorConfig,
  type BlockEditorRootProps,
} from './host';

export {
  useBlockEditorAi,
  type BlockEditorAiDisabledReason,
  type RunTextActionOptions,
  type BlockEditorAiPreviewMode,
  type BlockEditorAiTextPreviewState,
} from './host';

export {
  BlockEditorSession,
  useBlockEditorSession,
  type BlockEditorSessionProps,
  type BlockEditorSessionValue,
} from './session';

export type {
  EntityAdapter,
  EntityDocument,
  EntityStatus,
  EntityCollaborationMode,
} from './types/entity-adapter';

export {
  DEFAULT_EDITOR_FEATURE_FLAGS,
  mergeEditorFeatureFlags,
  type EditorFeatureFlags,
} from './types/feature-flags';

export type { EditorExtensionPack } from './types/extension-pack';
export type { EditorPackBinding } from './editor/buildEditorExtensions';
export {
  buildEditorExtensions,
  asPreservationNode,
  DEFAULT_EDITOR_EXTENSION_LABELS,
} from './editor/buildEditorExtensions';
export type { EditorExtensionLabels } from './editor/buildEditorExtensions';
export { EMPTY_EDITOR_PACKS } from './editor/emptyPacks';
export {
  renderBlockEditorHtml,
  type RenderBlockEditorHtmlOptions,
} from './lib/renderBlockEditorHtml';
export { hydrateAttachmentImages } from './lib/hydrateAttachmentImages';
export type { ResolveAttachmentUrl } from './editor/extensions/AttachmentImage';
export {
  resolveEditorPackBindings,
  collectDocumentNodeTypes,
  packNodeTypes,
  type EditorPackRegistry,
  type EditorPackRegistryEntry,
  type ResolveEditorPackBindingsOptions,
} from './lib/resolveEditorPackBindings';
export { unwrapTipTapContent } from './lib/unwrapTipTapContent';
export { migrateDocumentContent, CURRENT_SCHEMA_VERSION } from './lib/contentSchema';
export {
  BlockEditorPreview,
  type BlockEditorPreviewProps,
} from './preview/BlockEditorPreview';

export type {
  EditorServices,
  EditorAssetService,
  EditorUploadedAsset,
  EditorRealtimeService,
  EditorRealtimeBroadcast,
  EditorCollaborationBackend,
  EditorAwarenessBridge,
  EditorCollabPeer,
  BlockEditorAiService,
  BlockEditorAiTextActionMode,
  BlockEditorAiRequestContext,
  BlockEditorAiCapabilities,
  BlockEditorAiCapabilitiesResult,
  BlockEditorAiTextResult,
  BlockEditorAiVisionResult,
  BlockEditorAiFeedback,
  BlockEditorAiActions,
  EditorI18nBridge,
  EditorI18nApi,
  EditorTranslate,
  EditorErrorReporter,
  EditorErrorScope,
} from './types/editor-services';

export { useEditorI18n } from './i18n/useEditorI18n';

export type {
  EditorNavigationConfig,
  EditorAuthConfig,
  EditorWorkspaceConfig,
  EditorMentionMember,
  EditorOptionalComponents,
  ActivityPanelProps,
  ProofreadPanelProps,
  CoverDesignerProps,
  CoverDesignedAsset,
  PreviewPanelProps,
  PublishingWorkflowSlotProps,
  PublishingStatusBadgeProps,
  MediaAsset,
  MediaPickerProps,
  WorkflowStatusProps,
  HeaderStatusProps,
  AssigneeSelectProps,
  ChannelSelectorProps,
  MetadataWriteStatus,
  SidebarPropertiesProps,
  EditorUser,
  EditorWorkspace,
} from './types/config-provider';

export { BlockEditor, type BlockEditorProps } from './surface/presets/BlockEditor';
export {
  BlockEditorComposer,
  type BlockEditorComposerProps,
} from './surface/composer/BlockEditorComposer';
export {
  useBlockEditorComposer,
  type BlockEditorComposerValue,
} from './surface/composer/BlockEditorComposerContext';
export { BlockEditorHeader, type BlockEditorHeaderProps } from './surface/parts/BlockEditorHeader';
export { BlockEditorTitle } from './surface/parts/BlockEditorTitle';
export { BlockEditorContent } from './surface/parts/BlockEditorContent';
export { BlockEditorFooter } from './surface/parts/BlockEditorFooter';
export { BlockEditorOutline } from './surface/parts/BlockEditorOutline';
export type { OutlineHeading } from './lib/documentOutline';
export {
  BlockEditorSidebar,
  type BlockEditorSidebarProps,
  type BlockEditorSidebarTab,
} from './surface/parts/BlockEditorSidebar';
export { BlockEditorRecoveryBanner } from './surface/parts/BlockEditorRecoveryBanner';
export {
  BlockEditorHeaderAddNew,
  type BlockEditorHeaderAddNewProps,
} from './surface/parts/BlockEditorHeaderAddNew';
export { BlockEditorHeaderProofread } from './surface/parts/BlockEditorHeaderProofread';
export {
  BlockEditorHeaderCollectionsToggle,
  type BlockEditorHeaderCollectionsToggleProps,
} from './surface/parts/BlockEditorHeaderCollectionsToggle';
export {
  BlockEditorSidebarLayout,
  type BlockEditorSidebarLayoutProps,
} from './surface/layouts/BlockEditorSidebarLayout';
export {
  entityDocumentQueryOptions,
  type EntityDocumentSnapshot,
} from './session/entityDocumentQuery';

export {
  getDocumentText,
  setDocumentTextMarks,
  revealDocumentRange,
  replaceDocumentText,
  type DocumentText,
  type DocumentTextRange,
} from './lib/documentText';
export type { TextMark } from './editor/extensions/TextMarks';

export type { LocalizedName } from './lib/localizedName';

export type {
  EditorEntity,
  ContentStatus,
  Collaborator,
  TipTapEditorProps,
  CollaborativeTipTapEditorProps,
} from './types';

export {
  saveRecoveryData,
  loadRecoveryData,
  clearRecoveryData,
  hasUnsavedChanges,
  type RecoverySaveResult,
} from './lib/storage';
