import type { Demo } from 'publikit-catalog/define-demo';

/** Every demo module, loaded up front (the app loads them on demand). */
const modules = import.meta.glob<{ default: Demo }>('../../../../catalog/demos/*/*.demo.tsx', { eager: true });

export interface LoadedDemo {
  /** `<folder>/<slug>` */
  id: string;
  folder: string;
  demo: Demo;
}

export const LOADED_DEMOS: LoadedDemo[] = Object.entries(modules)
  .map(([path, module]) => {
    const [folder, file] = path.split('/').slice(-2);
    return { id: `${folder}/${file.replace(/\.demo\.tsx$/, '')}`, folder, demo: module.default };
  })
  .sort((a, b) => a.id.localeCompare(b.id));
