import assert from 'node:assert/strict';
import { join } from 'node:path';
import { packages } from '../workspace.mjs';
import { externalLicenses } from '../licenses.mjs';
import { buildArchives, version } from '../pack.mjs';

export async function registry(name) {
  const res = await fetch('https://registry.npmjs.org/' + name, { signal: AbortSignal.timeout(20000) });
  if (res.status !== 404 && !res.ok) throw new Error(name + ' registry HTTP ' + res.status);
  return registryMetadata(name, res.status, await res.json());
}

export function registryMetadata(name, status, data) {
  if (status !== 404 || data.name) assert.equal(data.name, name);
  // Removed versions may only be present in the publication history.
  const history = data.time ?? {};
  const versions = new Set([
    ...Object.keys(data.versions ?? {}),
    ...Object.keys(history).filter(key => !['created', 'modified', 'unpublished'].includes(key)),
    ...(history.unpublished?.versions ?? []),
  ]);
  const visible = status === 200 && !history.unpublished;
  return {
    status,
    tags: visible ? data['dist-tags'] ?? null : null,
    maintainers: visible ? (data.maintainers ?? []).map((person) => person.name) : null,
    versions: visible || versions.size ? [...versions] : null,
    unpublished: history.unpublished ? true : visible ? false : null,
    candidateTaken: versions.has(version) ? true : visible ? false : null,
  };
}

export async function inventory(scratch, imports = new Map()) {
  const builds = buildArchives(scratch);
  const archives = new Map();
  const items = await Promise.all(
    [...builds.values()].map(async ({ name, path, ...item }) => {
      archives.set(name, path);
      const dir = join(packages, name.slice(10));
      const metadata = await registry(name);
      return {
        name,
        ...item,
        consumers: imports.get(name) ?? {},
        registry: metadata,
        external: externalLicenses(dir, item.local),
      };
    }),
  );
  return { archives, items };
}
