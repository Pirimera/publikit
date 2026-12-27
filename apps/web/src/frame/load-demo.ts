import type { Demo } from 'publikit-catalog/define-demo';
import type { DemoRef } from 'publikit-catalog/registry';

/** One promise per demo, so `use` sees the same one on every render. */
const loads = new Map<string, Promise<Demo>>();

export function loadDemo(ref: DemoRef): Promise<Demo> {
  let load = loads.get(ref.id);
  if (!load) {
    load = ref.load();
    loads.set(ref.id, load);
  }
  return load;
}
