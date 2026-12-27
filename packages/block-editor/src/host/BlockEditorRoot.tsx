/**
 * BlockEditorRoot
 *
 * Unified context that provides all configuration for the generic entity editor:
 * an EntityAdapter for data, host-assembled extension packs, EditorFeatureFlags
 * for optional features, and host
 * navigation/auth/workspace dependencies.
 */

import { useMemo, type ReactNode } from 'react';
import { BlockEditorAiProvider } from '../ai';
import type { EntityAdapter } from '../types/entity-adapter';
import type { EditorFeatureFlags } from '../types/feature-flags';
import { mergeEditorFeatureFlags } from '../types/feature-flags';
import type {
  EditorNavigationConfig,
  EditorAuthConfig,
  EditorWorkspaceConfig,
  EditorOptionalComponents,
  MediaAsset,
} from '../types/config-provider';
import type { EditorServices } from '../types/editor-services';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';
import { EMPTY_EDITOR_PACKS } from '../editor/emptyPacks';
import {
  BlockEditorRootContext,
  BlockEditorSeedContext,
  type BlockEditorConfig,
} from './BlockEditorRootContext';

/**
 * Provider props
 */
export interface BlockEditorRootProps<TEntity = unknown> {
  children: ReactNode;

  /**
   * Entity adapter for data operations
   */
  adapter: EntityAdapter<TEntity>;

  /**
   * Feature flags (merged with `DEFAULT_EDITOR_FEATURE_FLAGS`)
   */
  flags?: Partial<EditorFeatureFlags>;

  /**
   * Host-assembled TipTap domain packs; `enabled: false` bindings only preserve
   * their nodes. Hosts without packs pass EMPTY_EDITOR_PACKS (stable identity),
   * never a fresh [].
   */
  extensionPacks?: EditorPackBinding[];

  /**
   * Seed the session from already-loaded entity data (avoids a second fetch).
   */
  initialEntity?: TEntity | null;

  /**
   * Navigation configuration
   */
  navigation: EditorNavigationConfig;

  /**
   * Authentication configuration
   */
  auth: EditorAuthConfig;

  /**
   * Workspace configuration
   */
  workspace: EditorWorkspaceConfig;

  /**
   * Optional UI components for integrations
   */
  components?: EditorOptionalComponents;

  /**
   * Resolve a media asset to a URL the editor can insert (host-injected).
   */
  resolveMediaAssetUrl?: (asset: MediaAsset) => string | null;

  /**
   * Optional infrastructure services (realtime, later collab/ai).
   */
  services?: EditorServices;
}

// ============================================================================
// Provider
// ============================================================================

/**
 * BlockEditorRoot
 *
 * Wraps the editor with all required configuration.
 *
 * @example
 * ```tsx
 * import { BlockEditorRoot } from '@publikit/block-editor';
 * // host supplies adapter + services (no package → app imports)
 *
 * function EditorPage() {
 *   return (
 *     <BlockEditorRoot
 *       adapter={contentAdapter}
 *       flags={{ enableAI: true }}
 *       extensionPacks={packBindings}
 *       navigation={{ entityId: id, navigate, basePath, closeFallbackPath }}
 *       auth={{ user }}
 *       workspace={{ currentWorkspace }}
 *     >
 *       <BlockEditor />
 *     </BlockEditorRoot>
 *   );
 * }
 * ```
 */
export function BlockEditorRoot<TEntity = unknown>({
  children,
  adapter,
  flags: partialFlags,
  extensionPacks = EMPTY_EDITOR_PACKS,
  initialEntity = null,
  navigation,
  auth,
  workspace,
  components,
  resolveMediaAssetUrl,
  services,
}: BlockEditorRootProps<TEntity>) {
  // Merge flags with defaults
  const flags = useMemo(() => mergeEditorFeatureFlags(partialFlags || {}), [partialFlags]);

  // Static host config — exclude initialEntity so host refetches do not rebuild TipTap.
  const config = useMemo<BlockEditorConfig<TEntity>>(() => ({
    adapter,
    flags,
    extensionPacks,
    navigation,
    auth,
    workspace,
    components,
    resolveMediaAssetUrl,
    services,
  }), [adapter, flags, extensionPacks, navigation, auth, workspace, components, resolveMediaAssetUrl, services]);

  return (
    <BlockEditorRootContext.Provider value={config as BlockEditorConfig}>
      <BlockEditorSeedContext.Provider value={initialEntity ?? null}>
        <BlockEditorAiProvider>{children}</BlockEditorAiProvider>
      </BlockEditorSeedContext.Provider>
    </BlockEditorRootContext.Provider>
  );
}
