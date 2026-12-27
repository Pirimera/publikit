import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ComponentApi } from '../../../scripts/catalog/extract';

export interface Example {
  id: string;
  demo: string;
  story: string;
  description: string;
  dependencies: string[];
  styles: string[];
  files: string[];
  recipe: boolean;
  links: { docs: string };
}

export interface SymbolDoc extends ComponentApi {
  id: string;
  name: string;
  entry: string;
  variants: string[];
  slots: string[];
  subcomponents: string[];
  guidance?: Record<string, string | string[]>;
  examples: string[];
}

export interface Demo {
  id: string;
  title: string;
  entry: string;
  owner: string;
  description: string;
  components: SymbolDoc[];
  examples: Example[];
}

interface Library {
  name: string;
  version: string;
  styles: string[];
  peers: Record<string, string>;
  dependencies: Record<string, string>;
  exports: Record<string, { name: string; kind: string }[]>;
}

interface Snapshot {
  packages: Library[];
  demos: Demo[];
  sources: Record<string, Record<string, string>>;
}

// This module runs in Astro at build time. Client code imports types only.
let data: Snapshot | undefined;
export function catalog(): Snapshot {
  return data ??= JSON.parse(readFileSync(resolve('.catalog/data.json'), 'utf8')) as Snapshot;
}
