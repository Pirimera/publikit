import type { Editor, Extensions, Node } from '@tiptap/core';
import type { ReactNode } from 'react';
import type { CommandItem } from '../editor/extensions/slashCommandItems';
import type { MediaAsset } from './config-provider';

/** Slash-menu group a pack adds for its items (`CommandItem.category`). */
export interface EditorSlashCategory {
  id: string;
  /** Host i18n key; may name another namespace (`content:packs.slash.categories.broadcasting`). */
  labelKey: string;
  /** Built-in text when the host has no translation for `labelKey`. */
  label: string;
  icon: ReactNode;
}

/**
 * Rewrites legacy JSON of the pack's own nodes. Runs when a stored document's
 * `schemaVersion` is below `toVersion`, after the core migrations, whether the
 * pack is enabled or preserve-only.
 */
export interface EditorPackMigration {
  toVersion: number;
  migrate(doc: Record<string, unknown>): Record<string, unknown>;
}

export interface EditorPackMediaContext {
  /** Translated title for an asset without a file name. */
  untitledLabel: string;
}

/**
 * Host-owned TipTap extension pack.
 * Assembled by the host product — never imported the other way.
 */
export interface EditorExtensionPack {
  /** Stable pack id. */
  id: string;
  /** Full interactive nodes when the pack is enabled. */
  nodes: readonly Node[];
  /** Optional slash-command items contributed by this pack. */
  slashCommands?: readonly CommandItem[];
  /** Slash-menu groups for the pack's items (core groups need none). */
  slashCategories?: readonly EditorSlashCategory[];
  /** Extra TipTap extensions (marks/plugins) beyond nodes. */
  extensions?: Extensions;
  /** Legacy-shape rewrites for the pack's nodes. */
  migrations?: readonly EditorPackMigration[];
  /**
   * Insert a picked media asset as one of the pack's nodes (enabled packs only, in
   * binding order). Return false to let the next pack, then the core image / link
   * fallback, handle it.
   */
  insertMedia?(editor: Editor, asset: MediaAsset, context: EditorPackMediaContext): boolean;
}
