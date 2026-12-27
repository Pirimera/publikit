/**
 * Plan 028 Phase 1 — fail-closed load + preservation (flipped from Phase 0 baselines).
 */

import { afterEach, describe, expect, it, vi } from 'bun:test';
import type { Editor } from '@tiptap/core';
import {
  createFixtureEditor,
  destroyFixtureEditor,
  loadWithAllPacksPreserved,
  loadWithSportsPreserved,
} from '../testing/createFixtureEditor';
import { stubAllPreservedPackBindings } from '../testing/stubDomainPacks';
import {
  COLLAB_SEED_DOC,
  DOCS_WITH_WIKI_NODE_DOC,
  UNKNOWN_NODE_DOC,
} from './documents';

const editors: Editor[] = [];

afterEach(() => {
  while (editors.length) {
    const editor = editors.pop();
    if (editor) destroyFixtureEditor(editor);
  }
});

function track(editor: Editor): Editor {
  editors.push(editor);
  return editor;
}

function isEffectivelyEmpty(doc: ReturnType<Editor['getJSON']>): boolean {
  const content = doc.content ?? [];
  if (content.length === 0) return true;
  return content.every((node) => {
    if (node.type !== 'paragraph') return false;
    return !node.content || node.content.length === 0;
  });
}

describe('P1-1: invalid / disabled-pack content', () => {
  it('unknown node with enableContentCheck rejects setContent without emptying the prior doc', () => {
    const editor = track(
      createFixtureEditor(COLLAB_SEED_DOC, { enableContentCheck: true }),
    );

    const onUpdate = vi.fn();
    editor.on('update', onUpdate);

    // TipTap 3.31 setContent throws on invalid JSON when enableContentCheck is on
    // (unlike insertContentAt which returns false). Host code must catch this.
    expect(() => editor.commands.setContent(UNKNOWN_NODE_DOC)).toThrow(/Invalid JSON content/);
    expect(onUpdate).not.toHaveBeenCalled();
    expect(isEffectivelyEmpty(editor.getJSON())).toBe(false);
    expect(editor.getJSON().content?.some((node) => node.type === 'paragraph')).toBe(true);
  });

  it('a disabled wiki pack preserves known wiki nodes via preservation extensions', () => {
    const editor = track(loadWithAllPacksPreserved(DOCS_WITH_WIKI_NODE_DOC));
    expect(editor.getJSON().content?.some((node) => node.type === 'wikiPerson')).toBe(true);
    expect(isEffectivelyEmpty(editor.getJSON())).toBe(false);
  });

  it('an enabled wiki pack loads the same wiki node (control)', () => {
    const editor = track(loadWithSportsPreserved(DOCS_WITH_WIKI_NODE_DOC));
    expect(editor.getJSON().content?.some((node) => node.type === 'wikiPerson')).toBe(true);
  });

  it('without preservation packs, a disabled wiki pack wipes wiki nodes (control)', () => {
    const editor = track(
      createFixtureEditor(DOCS_WITH_WIKI_NODE_DOC, {
        packs: stubAllPreservedPackBindings(),
        preserveDisabledPacks: false,
      }),
    );
    expect(editor.getJSON().content?.some((node) => node.type === 'wikiPerson')).toBe(false);
  });
});

describe('P1-3: external setContent without autosave re-entry', () => {
  it('setContent with emitUpdate: false does not emit update', () => {
    const editor = track(loadWithSportsPreserved(COLLAB_SEED_DOC));
    const onUpdate = vi.fn();
    editor.on('update', onUpdate);

    editor.commands.setContent(COLLAB_SEED_DOC, { emitUpdate: false });
    expect(onUpdate).not.toHaveBeenCalled();
  });
});
