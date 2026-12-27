import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface SearchMatch {
  from: number;
  to: number;
}

export interface SearchState {
  open: boolean;
  query: string;
  caseSensitive: boolean;
  matches: readonly SearchMatch[];
  /** Index into `matches`, or -1 when there are none. */
  current: number;
  /** Bumped on every open, so an already-open find bar can take focus again. */
  focusRequest: number;
  decorations: DecorationSet;
}

type SearchMeta =
  | { type: 'open'; query?: string }
  | { type: 'close' }
  | { type: 'query'; query: string; caseSensitive: boolean }
  | { type: 'current'; index: number };

export const searchPluginKey = new PluginKey<SearchState>('blockEditorSearch');

/** Inline atoms (mentions) and hard breaks read as one character, so text offsets stay positions. */
const LEAF_TEXT = '\uFFFC';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches inside each textblock; a match never spans two blocks. */
export function findMatches(doc: ProseMirrorNode, query: string, caseSensitive: boolean): SearchMatch[] {
  if (!query) return [];
  // Unicode-aware case folding on the raw text keeps offsets exact (lower-casing "İ" adds a character).
  const pattern = new RegExp(escapeRegExp(query), caseSensitive ? 'gu' : 'giu');
  const matches: SearchMatch[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    const start = pos + 1;
    const text = node.textBetween(0, node.content.size, undefined, LEAF_TEXT);
    for (const found of text.matchAll(pattern)) {
      if (!found[0]) continue;
      matches.push({ from: start + found.index, to: start + found.index + found[0].length });
    }
    return false;
  });
  return matches;
}

function decorate(doc: ProseMirrorNode, matches: readonly SearchMatch[], current: number): DecorationSet {
  return DecorationSet.create(
    doc,
    matches.map((match, index) =>
      Decoration.inline(match.from, match.to, {
        class: index === current ? 'block-editor-search-match is-current' : 'block-editor-search-match',
      }),
    ),
  );
}

function nearestMatch(matches: readonly SearchMatch[], pos: number): number {
  if (!matches.length) return -1;
  const after = matches.findIndex((match) => match.from >= pos);
  return after === -1 ? 0 : after;
}

function withMatches(state: SearchState, doc: ProseMirrorNode, selectionFrom: number): SearchState {
  const matches = state.open ? findMatches(doc, state.query, state.caseSensitive) : [];
  const current =
    state.current >= 0 && state.current < matches.length ? state.current : nearestMatch(matches, selectionFrom);
  return { ...state, matches, current, decorations: decorate(doc, matches, current) };
}

const CLOSED: SearchState = {
  open: false,
  query: '',
  caseSensitive: false,
  matches: [],
  current: -1,
  focusRequest: 0,
  decorations: DecorationSet.empty,
};

function apply(tr: Transaction, value: SearchState, _oldState: EditorState, newState: EditorState): SearchState {
  const meta = tr.getMeta(searchPluginKey) as SearchMeta | undefined;
  if (meta) {
    switch (meta.type) {
      case 'open':
        return withMatches(
          {
            ...value,
            open: true,
            query: meta.query ?? value.query,
            current: -1,
            focusRequest: value.focusRequest + 1,
          },
          newState.doc,
          newState.selection.from,
        );
      case 'close':
        // Keep the query and options so reopening resumes the last search.
        return {
          ...CLOSED,
          query: value.query,
          caseSensitive: value.caseSensitive,
          focusRequest: value.focusRequest,
        };
      case 'query':
        return withMatches(
          { ...value, query: meta.query, caseSensitive: meta.caseSensitive, current: -1 },
          newState.doc,
          newState.selection.from,
        );
      case 'current':
        // A replace moves the matches after it: recount, keeping the index.
        if (tr.docChanged) return withMatches({ ...value, current: meta.index }, newState.doc, newState.selection.from);
        return { ...value, current: meta.index, decorations: decorate(newState.doc, value.matches, meta.index) };
      default: {
        const exhaustive: never = meta;
        return exhaustive;
      }
    }
  }
  if (tr.docChanged && value.open) return withMatches(value, newState.doc, newState.selection.from);
  return value;
}

export function getSearchState(state: EditorState): SearchState {
  return searchPluginKey.getState(state) ?? CLOSED;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    searchReplace: {
      /** Open the find bar, seeded with `query` or the selected text. */
      openSearch: (query?: string) => ReturnType;
      closeSearch: () => ReturnType;
      setSearchQuery: (query: string, options?: { caseSensitive?: boolean }) => ReturnType;
      findNext: () => ReturnType;
      findPrevious: () => ReturnType;
      replaceCurrent: (replacement: string) => ReturnType;
      replaceAll: (replacement: string) => ReturnType;
    };
  }
}

function step(direction: 1 | -1) {
  return ({ state, dispatch }: { state: EditorState; dispatch?: (tr: Transaction) => void }) => {
    const search = getSearchState(state);
    if (!search.matches.length) return false;
    const index = (search.current + direction + search.matches.length) % search.matches.length;
    const match = search.matches[index];
    if (dispatch && match) {
      dispatch(
        state.tr
          .setMeta(searchPluginKey, { type: 'current', index } satisfies SearchMeta)
          .setSelection(TextSelection.create(state.doc, match.from, match.to))
          .scrollIntoView(),
      );
    }
    return true;
  };
}

/** In-document find and replace (Mod-F). Matches show as decorations; nothing is stored. */
export const SearchReplace = Extension.create({
  name: 'searchReplace',

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchState>({
        key: searchPluginKey,
        state: {
          init: () => CLOSED,
          apply,
        },
        props: {
          decorations: (state) => getSearchState(state).decorations,
        },
      }),
    ];
  },

  addCommands() {
    return {
      openSearch:
        (query) =>
        ({ state, dispatch }) => {
          const { from, to, empty } = state.selection;
          const selected = empty ? '' : state.doc.textBetween(from, to, ' ');
          const seed = query ?? (selected && !selected.includes('\n') ? selected : undefined);
          dispatch?.(state.tr.setMeta(searchPluginKey, { type: 'open', query: seed } satisfies SearchMeta));
          return true;
        },
      closeSearch:
        () =>
        ({ state, dispatch }) => {
          dispatch?.(state.tr.setMeta(searchPluginKey, { type: 'close' } satisfies SearchMeta));
          return true;
        },
      setSearchQuery:
        (query, options) =>
        ({ state, dispatch }) => {
          const caseSensitive = options?.caseSensitive ?? getSearchState(state).caseSensitive;
          dispatch?.(state.tr.setMeta(searchPluginKey, { type: 'query', query, caseSensitive } satisfies SearchMeta));
          return true;
        },
      findNext: () => step(1),
      findPrevious: () => step(-1),
      replaceCurrent:
        (replacement) =>
        ({ state, dispatch }) => {
          const search = getSearchState(state);
          const match = search.matches[search.current];
          if (!match) return false;
          if (dispatch) {
            const tr = replacement
              ? state.tr.insertText(replacement, match.from, match.to)
              : state.tr.delete(match.from, match.to);
            // Stay on the next match, which now sits where this one was.
            dispatch(tr.setMeta(searchPluginKey, { type: 'current', index: search.current } satisfies SearchMeta));
          }
          return true;
        },
      replaceAll:
        (replacement) =>
        ({ state, dispatch }) => {
          const { matches } = getSearchState(state);
          if (!matches.length) return false;
          if (dispatch) {
            const tr = state.tr;
            for (const match of [...matches].reverse()) {
              if (replacement) tr.insertText(replacement, match.from, match.to);
              else tr.delete(match.from, match.to);
            }
            dispatch(tr);
          }
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-f': ({ editor }) => editor.commands.openSearch(),
      Escape: ({ editor }) => (getSearchState(editor.state).open ? editor.commands.closeSearch() : false),
    };
  },
});
