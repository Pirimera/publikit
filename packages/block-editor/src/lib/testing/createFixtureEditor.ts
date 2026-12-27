/**
 * Headless TipTap editor factory for fixture characterization tests.
 * Domain packs default to stub nodes (no app imports). Host HTML tests that
 * need real serialization inject their own pack bindings.
 */

import { Editor, type JSONContent } from '@tiptap/core';
import { buildEditorExtensions, type EditorPackBinding } from '../../editor/buildEditorExtensions';
import {
  stubAllDomainPackBindings,
  stubAllPreservedPackBindings,
  stubSportsPreservedPackBindings,
} from './stubDomainPacks';

export interface FixtureEditorOptions {
  /** Pack bindings; defaults to every stub pack enabled except sports (preserved). */
  packs?: readonly EditorPackBinding[];
  /** @default true */
  enableHighlight?: boolean;
  enableContentCheck?: boolean;
  /** @default true */
  preserveDisabledPacks?: boolean;
}

export function buildFixtureExtensions(
  packs: readonly EditorPackBinding[] = stubAllDomainPackBindings(),
) {
  return buildEditorExtensions({
    packs,
    enableHighlight: true,
    placeholder: 'fixture',
    includeEditorChrome: false,
    preserveDisabledPacks: true,
  });
}

export function createFixtureEditor(
  content: JSONContent | string | undefined,
  options: FixtureEditorOptions = {},
): Editor {
  const element = document.createElement('div');
  document.body.appendChild(element);

  return new Editor({
    element,
    extensions: buildEditorExtensions({
      packs: options.packs ?? stubSportsPreservedPackBindings(),
      enableHighlight: options.enableHighlight ?? true,
      placeholder: 'fixture',
      includeEditorChrome: false,
      preserveDisabledPacks: options.preserveDisabledPacks ?? true,
    }),
    content,
    editable: false,
    enableContentCheck: options.enableContentCheck ?? false,
  });
}

export function destroyFixtureEditor(editor: Editor): void {
  const element = editor.options.element;
  editor.destroy();
  if (element instanceof HTMLElement) {
    element.remove();
  }
}

/** Every stub pack disabled (preserve-only). */
export function loadWithAllPacksPreserved(
  content: JSONContent,
  packs: readonly EditorPackBinding[] = stubAllPreservedPackBindings(),
): Editor {
  return createFixtureEditor(content, { packs });
}

/** Every stub pack enabled except sports (preserve-only). */
export function loadWithSportsPreserved(
  content: JSONContent,
  packs: readonly EditorPackBinding[] = stubSportsPreservedPackBindings(),
): Editor {
  return createFixtureEditor(content, { packs });
}

/** Every stub pack enabled. */
export function loadWithAllPacks(
  content: JSONContent,
  packs: readonly EditorPackBinding[] = stubAllDomainPackBindings(),
): Editor {
  return createFixtureEditor(content, { packs });
}
