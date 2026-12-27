/**
 * Lightweight TipTap nodes for fixture characterization without importing apps.
 * Real Interactive NodeViews live in content / wiki packs; stubs only
 * preserve JSON attrs for schema / preservation tests.
 */

import { Node } from '@tiptap/core';
import type { EditorPackBinding } from '../../editor/buildEditorExtensions';
import {
  BROADCASTING_NODE_TYPES,
  PUBLISHING_NODE_TYPES,
  SPORTS_NODE_TYPES,
  WIKI_NODE_TYPES,
} from './schemaManifest';

function stubNode(name: string, extraAttrs: string[] = []): Node {
  const attrEntries = Object.fromEntries(
    [
      'id',
      'label',
      'text',
      'url',
      'title',
      'description',
      'type',
      'rows',
      'items',
      'colors',
      'platforms',
      'highlightedTeams',
      'competition',
      'metaTitle',
      'metaDescription',
      'keywords',
      'ogTitle',
      'ogDescription',
      'ogImage',
      'ogType',
      'canonicalUrl',
      'noIndex',
      'noFollow',
      // note: deliberately omit legacy tvScript `segments` attr — migration lifts it
      ...extraAttrs,
    ].map((key) => [
      key,
      {
        default: null,
      },
    ]),
  );

  return Node.create({
    name,
    group: 'block',
    atom: name !== 'tvScript' && name !== 'tvSegment',
    content: name === 'tvScript' ? 'tvSegment*' : name === 'tvSegment' ? 'block*' : undefined,
    defining: name === 'tvSegment',
    addAttributes() {
      return attrEntries;
    },
    parseHTML() {
      return [{ tag: `div[data-type="${name}"]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return ['div', { 'data-type': name, ...HTMLAttributes }];
    },
  });
}

function pack(
  id: string,
  names: readonly string[],
  enabled: boolean,
): EditorPackBinding {
  return {
    pack: {
      id,
      nodes: names.map((name) => stubNode(name)),
    },
    enabled,
  };
}

/** All domain packs enabled — full corpus JSON load. */
export function stubAllDomainPackBindings(): EditorPackBinding[] {
  return [
    pack('broadcasting', BROADCASTING_NODE_TYPES, true),
    pack('publishing', PUBLISHING_NODE_TYPES, true),
    pack('wiki', WIKI_NODE_TYPES, true),
    pack('sports', SPORTS_NODE_TYPES, true),
  ];
}

/** Sports off (preserved), others on. */
export function stubSportsPreservedPackBindings(): EditorPackBinding[] {
  return [
    pack('broadcasting', BROADCASTING_NODE_TYPES, true),
    pack('publishing', PUBLISHING_NODE_TYPES, true),
    pack('wiki', WIKI_NODE_TYPES, true),
    pack('sports', SPORTS_NODE_TYPES, false),
  ];
}

/** All domain packs disabled but preserved. */
export function stubAllPreservedPackBindings(): EditorPackBinding[] {
  return [
    pack('broadcasting', BROADCASTING_NODE_TYPES, false),
    pack('publishing', PUBLISHING_NODE_TYPES, false),
    pack('wiki', WIKI_NODE_TYPES, false),
    pack('sports', SPORTS_NODE_TYPES, false),
  ];
}
