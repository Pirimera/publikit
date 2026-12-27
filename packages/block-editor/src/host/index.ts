/**
 * Context exports for BlockEditor
 */

// Entity Editor Context (new adapter-based architecture)
export { BlockEditorRoot, type BlockEditorRootProps } from './BlockEditorRoot';
export {
  BlockEditorRootContext,
  useBlockEditorConfig,
  useBlockEditorSeed,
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
  useResolveMediaAssetUrl,
  useEditorServices,
  type BlockEditorConfig,
} from './BlockEditorRootContext';

export {
  useBlockEditorAi,
  type BlockEditorAiDisabledReason,
  type RunTextActionOptions,
  type BlockEditorAiPreviewMode,
  type BlockEditorAiTextPreviewState,
} from '../ai';

export { useEditorI18n } from '../i18n/useEditorI18n';


// Host dependency contracts consumed by BlockEditorRoot
export type {
  EditorNavigationConfig,
  EditorAuthConfig,
  EditorWorkspaceConfig,
  EditorOptionalComponents,
  CoverDesignerProps,
  CoverDesignedAsset,
} from '../types/config-provider';
