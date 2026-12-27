import type { ComponentType } from 'react';
import type { PackageEntry } from './entries';

export interface Story {
  /** Unique within the demo; shown as the section heading and used in links. */
  name: string;
  /** One or two sentences: what this story shows that the others do not. */
  description?: string;
  /** A component, so it may hold state and call hooks. */
  render: ComponentType;
  /** Height in pixels of the box a full-height layout fills with `h-full`. */
  height?: number;
  /**
   * The story has elements fixed to the viewport. Its box stands in for the
   * viewport, so they stay inside the example. Needs `height`.
   */
  fixed?: boolean;
  /**
   * The story opens a popup or takes the focus as soon as it mounts, which would
   * interrupt someone scrolling past. The page mounts it when the reader asks for it.
   */
  onDemand?: boolean;
}

/** One import line: the names a story copies, from one package entry. */
export interface DemoImport {
  entry: PackageEntry;
  names: readonly string[];
}

export interface Demo {
  /**
   * `component` (default): shows the exports in `covers`. `foundation`: shows
   * tokens and conventions (colour, type, direction…); it covers no export.
   * `recipe`: composes several packages the way a host does, and lives under
   * `catalog/demos/recipes/` rather than the folder of `entry`.
   */
  kind?: 'component' | 'foundation' | 'recipe';
  /** The import path the covered components come from. */
  entry: PackageEntry;
  /** Sidebar and page title. */
  title: string;
  /** What the component is for, in a sentence or two. */
  description?: string;
  /**
   * Names exported by `entry` that this demo renders. Every component an entry
   * exports must be covered by a demo — the coverage test enforces it.
   */
  covers: readonly string[];
  /**
   * Import lines shown above the stories and prepended when a story is copied.
   * Defaults to `covers` from `entry`. A recipe lists every package it composes.
   */
  imports?: readonly DemoImport[];
  stories: readonly Story[];
}

/** Declares a demo. Default-export the result from a `*.demo.tsx` file. */
export function defineDemo(demo: Demo): Demo {
  return demo;
}
