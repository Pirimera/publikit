/**
 * TipTap document schema versioning and parse helpers (plan 028 Phase 1).
 *
 * Production documents carry `schemaVersion` + `enabledNodeTypes` in entity
 * metadata. Pre-version rows are treated as version 0 and migrated explicitly.
 */

import { CORE_CONTENT_NODE_TYPES, FIXTURE_SCHEMA_VERSION } from './schemaManifest';
import type { EditorPackBinding } from '../editor/buildEditorExtensions';
import type { EditorExtensionPack } from '../types/extension-pack';

/** Current schema version written on save. */
export const CURRENT_SCHEMA_VERSION = 3;

/** Fixture / legacy documents without metadata.schemaVersion. */
export const LEGACY_SCHEMA_VERSION = FIXTURE_SCHEMA_VERSION;

export type TipTapDocParseError = 'invalid_json' | 'not_document';

export type TipTapDocParseResult =
  | { ok: true; doc: Record<string, unknown> }
  | { ok: false; error: TipTapDocParseError };

export type DocumentUpdateResult =
  | {
      ok: true;
      title: string;
      content: Record<string, unknown>;
      metadata: Record<string, unknown>;
    }
  | { ok: false; error: TipTapDocParseError | 'write_barrier' };

const EMPTY_DOC: Record<string, unknown> = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

export function resolveSchemaVersion(metadata?: Record<string, unknown> | null): number {
  const raw = metadata?.schemaVersion;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return raw;
  }
  return LEGACY_SCHEMA_VERSION;
}

export type TipTapNode = {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  text?: string;
  [key: string]: unknown;
};

/** TipTap 3.35 validates table widths on JSON input. Only repair sizing
 * metadata. Never mutate the host's document or change pack attributes.
 * A zero width means an unsized column within a merged cell.
 */
export function normalizeTableWidths(node: TipTapNode): TipTapNode {
  if (!node || typeof node !== 'object') return node;
  let result = node;
  if ((node.type === 'tableCell' || node.type === 'tableHeader') && node.attrs?.colwidth != null) {
    const raw = node.attrs.colwidth;
    const widths = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [raw];
    if (!Array.isArray(raw) || widths.some((value) => !Number.isFinite(value) || value < 0)) {
      const sizes = widths.map((value) => {
        const width = typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim())
          ? Number(value)
          : value;
        return typeof width === 'number' && Number.isFinite(width) && width >= 0 ? width : 0;
      });
      result = { ...node, attrs: { ...node.attrs, colwidth: sizes.some(Boolean) ? sizes : null } };
    }
  }
  const content = node.content;
  if (Array.isArray(content)) {
    let changed: TipTapNode[] | undefined;
    content.forEach((child, index) => {
      const normalized = normalizeTableWidths(child);
      if (normalized === child) return;
      changed ??= content.slice();
      changed[index] = normalized;
    });
    if (changed) result = { ...result, content: changed };
  }
  return result;
}

/** Rewrite legacy CSS-only `toggle` nodes into TipTap Details. */
export function migrateToggleNodesToDetails(node: TipTapNode): TipTapNode {
  if (!node || typeof node !== 'object') return node;
  if (node.type === 'toggle') {
    const summary =
      typeof node.attrs?.summary === 'string' && node.attrs.summary.trim()
        ? node.attrs.summary
        : 'Toggle';
    const open = node.attrs?.open !== false;
    const nested = Array.isArray(node.content)
      ? node.content.map((child) => migrateToggleNodesToDetails(child))
      : [{ type: 'paragraph' }];

    return {
      type: 'details',
      attrs: { open },
      content: [
        {
          type: 'detailsSummary',
          content: [{ type: 'text', text: summary }],
        },
        {
          type: 'detailsContent',
          content: nested.length > 0 ? nested : [{ type: 'paragraph' }],
        },
      ],
    };
  }

  if (Array.isArray(node.content)) {
    return {
      ...node,
      content: node.content.map((child) => migrateToggleNodesToDetails(child)),
    };
  }

  return node;
}

/**
 * Core steps from an older schema version: v0 → v1 is identity (metadata fields
 * are added on the next save); v1 → v2 rewrites `toggle` → `details` /
 * `detailsSummary` / `detailsContent`. Future versions are returned as-is (the
 * load path fail-closes via the content check).
 */
export function migrateCoreContent(
  content: Record<string, unknown>,
  fromVersion: number,
): Record<string, unknown> {
  if (fromVersion > CURRENT_SCHEMA_VERSION) return content;
  return normalizeTableWidths(fromVersion < 2 ? migrateToggleNodesToDetails(content) : content);
}

/**
 * Pack steps: every pack migration whose `toVersion` is above `fromVersion`, in
 * version order (packs own the legacy shapes of their nodes).
 */
export function migratePackContent(
  content: Record<string, unknown>,
  fromVersion: number,
  packs: readonly { pack: EditorExtensionPack }[],
): Record<string, unknown> {
  if (fromVersion > CURRENT_SCHEMA_VERSION) return content;
  return packs
    .flatMap(({ pack }) => pack.migrations ?? [])
    .filter((migration) => migration.toVersion > fromVersion)
    .sort((a, b) => a.toVersion - b.toVersion)
    .reduce((doc, migration) => migration.migrate(doc), content);
}

/** Migrate TipTap JSON to CURRENT_SCHEMA_VERSION: core steps, then pack steps. */
export function migrateDocumentContent(
  content: Record<string, unknown>,
  fromVersion: number,
  packs: readonly { pack: EditorExtensionPack }[] = [],
): Record<string, unknown> {
  return migratePackContent(migrateCoreContent(content, fromVersion), fromVersion, packs);
}

export function parseTipTapDocumentJson(raw: string | undefined | null): TipTapDocParseResult {
  if (raw == null || raw.trim() === '') {
    return { ok: true, doc: { ...EMPTY_DOC, content: [{ type: 'paragraph' }] } };
  }

  const trimmed = raw.trim();
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      (parsed as { type?: unknown }).type !== 'doc'
    ) {
      return { ok: false, error: 'not_document' };
    }
    return { ok: true, doc: normalizeTableWidths(parsed as TipTapNode) };
  } catch {
    return { ok: false, error: 'invalid_json' };
  }
}

/** Core node types plus the nodes of every enabled (not preserve-only) pack. */
export function enabledNodeTypesForPacks(packs: readonly EditorPackBinding[]): string[] {
  const types = new Set<string>(CORE_CONTENT_NODE_TYPES);
  for (const binding of packs) {
    if (!binding.enabled) continue;
    for (const node of binding.pack.nodes) types.add(node.name);
  }
  return [...types];
}

export function buildContentMetadata(args: {
  packs: readonly EditorPackBinding[];
  existing?: Record<string, unknown>;
}): Record<string, unknown> {
  return {
    ...args.existing,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    enabledNodeTypes: enabledNodeTypesForPacks(args.packs),
  };
}
