import { libraries } from '../workspace.mjs';
import { releaseManifest } from '../pack.mjs';
import { createCatalog } from './index.mjs';
import { invalidate } from './extract.ts';

// Rebuild from this checkout on each request. The compiler retains a program
// across calls when the CLI or the site runs in a long-lived process.
export function sourceCatalog() {
  invalidate();
  const manifests = libraries();
  const packages = [];
  const sources = {};
  const build = createCatalog(manifests, (_, file, code) => {
    if (file === 'publikit.manifest.json') packages.push(JSON.parse(code));
    if (!file.startsWith('docs/examples/')) return;
    const [, , id, name] = file.split('/');
    (sources[id] ??= {})[name] = code;
  });
  for (const pkg of manifests.values()) build(null, releaseManifest(pkg, true));
  return { packages, sources };
}
