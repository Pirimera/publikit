/**
 * Resolve which domain packs a preview/HTML render needs.
 *
 * Authoring flags stay on the live editor. Preview loads packs for render only:
 * use explicit bindings when supplied, otherwise combine metadata and stored node types.
 */

import type { EditorPackBinding } from '../editor/buildEditorExtensions';
import type { EditorExtensionPack } from '../types/extension-pack';
import { unwrapTipTapContent } from './unwrapTipTapContent';

export interface EditorPackRegistryEntry {
  pack: EditorExtensionPack;
  /** Override node inventory; defaults to `pack.nodes.map((n) => n.name)`. */
  nodeTypes?: readonly string[];
}

export type EditorPackRegistry = readonly EditorPackRegistryEntry[];

export interface ResolveEditorPackBindingsOptions {
  registry?: EditorPackRegistry;
  content?: Record<string, unknown> | string | null;
  enabledNodeTypes?: readonly string[];
  /** Host-resolved bindings (e.g. live Journal session) — wins over registry. */
  packs?: readonly EditorPackBinding[];
}

export function packNodeTypes(entry: EditorPackRegistryEntry): string[] {
  if (entry.nodeTypes?.length) {
    return [...entry.nodeTypes];
  }
  return entry.pack.nodes.map((node) => node.name);
}

export function collectDocumentNodeTypes(content: unknown): Set<string> {
  const types = new Set<string>();

  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const record = node as { type?: unknown; content?: unknown };
    if (typeof record.type === 'string') {
      types.add(record.type);
    }
    if (Array.isArray(record.content)) {
      record.content.forEach(walk);
    }
  };

  walk(content);
  return types;
}

/**
 * Bindings for preview/HTML: only packs that own needed node types, all `enabled`.
 * Empty result → core TipTap schema only.
 */
export function resolveEditorPackBindings(
  options: ResolveEditorPackBindingsOptions,
): EditorPackBinding[] {
  if (options.packs) {
    return [...options.packs];
  }

  const registry = options.registry ?? [];
  if (registry.length === 0) {
    return [];
  }

  const needed = new Set<string>();

  if (options.enabledNodeTypes?.length) {
    for (const type of options.enabledNodeTypes) {
      needed.add(type);
    }
  }
  // Saves only list authorable nodes. A disabled pack can still have data in the body.
  if (options.content != null) {
    const unwrapped = unwrapTipTapContent(options.content);
    if (typeof unwrapped === 'string') {
      // Legacy HTML / opaque string — load full registry so custom tags can parse.
      return registry.map((entry) => ({ pack: entry.pack, enabled: true }));
    }
    if (unwrapped && typeof unwrapped === 'object') {
      for (const type of collectDocumentNodeTypes(unwrapped)) {
        needed.add(type);
      }
    }
  }

  if (needed.size === 0) {
    return [];
  }

  return registry
    .filter((entry) => packNodeTypes(entry).some((type) => needed.has(type)))
    .map((entry) => ({ pack: entry.pack, enabled: true }));
}
