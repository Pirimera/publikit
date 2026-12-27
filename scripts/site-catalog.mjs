import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { libraries, repo } from './workspace.mjs';
import { createCatalog } from './catalog/index.mjs';
import { buildDemoIndex } from './catalog/demo-index.ts';
import { releaseManifest } from './pack.mjs';

// The archive writer and site share a producer. Collect examples in memory so
// building the site needs neither a registry nor an installation of release tarballs.
export function siteCatalog() {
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
  const index = buildDemoIndex();
  const demos = Object.entries(index).map(([id, info]) => {
    assert.match(id, /^[a-z0-9-]+\/[a-z0-9-]+$/);
    const examples = packages.flatMap((item) => item.examples.filter((row) => row.demo === id));
    assert.deepEqual(examples.map((row) => row.story), info.stories, id);
    const owner = packages.find((pkg) => pkg.examples.includes(examples[0]));
    const components = owner.components.filter((item) =>
      item.entry === examples[0].entry && info.covers.includes(item.name));
    assert.equal(components.length, info.covers.length, id);
    return { id, title: info.title, description: info.description ?? '', owner: owner.name,
      entry: examples[0].entry, components, examples };
  });
  return { packages, demos, sources };
}

if (import.meta.main) {
  const { demos, sources, packages } = siteCatalog();
  const dir = join(repo, 'apps/web/.catalog');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'data.json'), JSON.stringify({ demos, packages, sources }));
  console.log('Website catalog:', packages.length, 'packages,', demos.length, 'demos,', Object.keys(sources).length, 'examples');
}
