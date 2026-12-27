/**
 * BlockEditorRoot context + hooks
 *
 * Config/seed contexts provided by <BlockEditorRoot> and the hooks that read them.
 */

import { createContext, useContext } from 'react';
import type { EntityAdapter } from '../types/entity-adapter';
import type { EditorFeatureFlags } from '../types/feature-flags';
import type {
  EditorNavigationConfig,
  EditorAuthConfig,
  EditorWorkspaceConfig,
  EditorOptionalComponents,
  MediaAsset,
} from '../types/config-provider';
import type { EditorServices } from '../types/editor-services';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';

// ============================================================================
// Context Value Types
// ============================================================================

/**
 * Block editor host configuration
 * All required dependencies for the generic editor
 */
export interface BlockEditorConfig<TEntity = unknown> {
  /**
   * Entity adapter for data operations
   * REQUIRED: Defines how to read/write entity data
   */
  adapter: EntityAdapter<TEntity>;

  /**
   * Feature flags controlling which optional editor features are enabled
   */
  flags: EditorFeatureFlags;

  /** Host-assembled TipTap domain packs */
  extensionPacks: EditorPackBinding[];

  /**
   * Navigation configuration (router abstraction)
   */
  navigation: EditorNavigationConfig;

  /**
   * Authentication/user configuration
   */
  auth: EditorAuthConfig;

  /**
   * Workspace configuration
   */
  workspace: EditorWorkspaceConfig;

  /**
   * Optional components for integrations (MediaPicker, WorkflowStatus, etc.)
   */
  components?: EditorOptionalComponents;

  /**
   * Resolve a media asset to a URL the editor can insert (host-injected).
   * When omitted, falls back to `asset.url`.
   */
  resolveMediaAssetUrl?: (asset: MediaAsset) => string | null;

  /**
   * Optional infrastructure services (realtime, later collab/ai).
   */
  services?: EditorServices;
}

// ============================================================================
// Context
// ============================================================================

export const BlockEditorRootContext = createContext<BlockEditorConfig | null>(null);

/** Runtime seed for the session query — kept off the static config memo. */
export const BlockEditorSeedContext = createContext<unknown | null>(null);

// ============================================================================
// Hooks
// ============================================================================

/**
 * Get the full entity editor configuration
 */
export function useBlockEditorConfig<TEntity = unknown>(): BlockEditorConfig<TEntity> {
  const context = useContext(BlockEditorRootContext);
  if (!context) {
    throw new Error(
      'useBlockEditorConfig must be used within BlockEditorRoot. ' +
      'Wrap your component tree with <BlockEditorRoot adapter={...} ...>.'
    );
  }
  return context as BlockEditorConfig<TEntity>;
}

/** Host-seeded entity for the session query (may change without rebuilding config). */
export function useBlockEditorSeed<TEntity = unknown>(): TEntity | null {
  return useContext(BlockEditorSeedContext) as TEntity | null;
}

/**
 * Get the entity adapter
 */
export function useEntityAdapter<TEntity = unknown>(): EntityAdapter<TEntity> {
  const { adapter } = useBlockEditorConfig<TEntity>();
  return adapter;
}

/**
 * Get the entity type from the adapter
 */
export function useEntityType(): string {
  const { adapter } = useBlockEditorConfig();
  return adapter.entityType;
}

/**
 * Get editor feature flags
 */
export function useEditorFeatureFlags(): EditorFeatureFlags {
  const { flags } = useBlockEditorConfig();
  return flags;
}

/**
 * Check if a specific feature is enabled
 */
export function useEditorFeature(feature: keyof EditorFeatureFlags): boolean {
  const flags = useEditorFeatureFlags();
  return flags[feature];
}

/**
 * Get navigation configuration
 */
export function useEditorNavigation(): EditorNavigationConfig {
  const { navigation } = useBlockEditorConfig();
  return navigation;
}

/**
 * Get the open entity id from navigation
 */
export function useEntityId(): string | undefined {
  const { navigation } = useBlockEditorConfig();
  return navigation.entityId;
}

/**
 * Get navigate function
 */
export function useEditorNavigate() {
  const { navigation } = useBlockEditorConfig();
  return navigation.navigate;
}

/**
 * Path used when the last open document is closed
 */
export function useEditorCloseFallbackPath(): string {
  const { navigation } = useBlockEditorConfig();
  return navigation.closeFallbackPath;
}

/**
 * Get current user
 */
export function useEditorUser() {
  const { auth } = useBlockEditorConfig();
  return auth.user;
}

/**
 * Profile id for activity ownership (falls back to auth user id).
 */
export function useEditorProfileId(): string | undefined {
  const { auth } = useBlockEditorConfig();
  return auth.profileId ?? auth.user?.id;
}

/**
 * Get current workspace
 */
export function useEditorCurrentWorkspace() {
  const { workspace } = useBlockEditorConfig();
  return workspace.currentWorkspace;
}

/**
 * Mention candidates for `@` in the document and in activity comments (host-injected).
 */
export function useEditorMentionMembers() {
  const { workspace } = useBlockEditorConfig();
  return workspace.mentionMembers ?? [];
}

/**
 * Get optional components
 */
export function useEditorOptionalComponents(): EditorOptionalComponents {
  const { components } = useBlockEditorConfig();
  return components ?? {};
}

/**
 * Resolve media asset URL via host callback, else asset.url.
 */
export function useResolveMediaAssetUrl(): (asset: MediaAsset) => string | null {
  const { resolveMediaAssetUrl } = useBlockEditorConfig();
  return (asset) => {
    if (resolveMediaAssetUrl) return resolveMediaAssetUrl(asset);
    return asset.url ?? null;
  };
}

/**
 * Host-injected infrastructure services (realtime, …).
 */
export function useEditorServices(): EditorServices {
  const { services } = useBlockEditorConfig();
  return services ?? {};
}
