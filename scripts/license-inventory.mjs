import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { json, libraries, repo } from './workspace.mjs';

const reviewedFile = join(import.meta.dirname, 'reviewed-licenses.json');
const allowed = new Set([
  'MIT', 'MIT-0', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'CC0-1.0', '(MIT OR CC0-1.0)',
  'Apache-2.0', 'BlueOak-1.0.0', 'CC-BY-4.0', 'OFL-1.1', 'MPL-2.0', 'LGPL-3.0-or-later',
  'Apache-2.0 AND MIT', 'Apache-2.0 AND LGPL-3.0-or-later',
  'Apache-2.0 AND LGPL-3.0-or-later AND MIT', 'MIT AND ISC AND BSD-3-Clause',
]);

export function checkLicense(id, license, distributed = false) {
  assert(allowed.has(license), id + ' needs license review: ' + license);
  if (license.includes('LGPL-')) assert(id.startsWith('@img/sharp'), 'Review new LGPL dependency ' + id);
  if (license === 'MPL-2.0') assert(/^(?:axe-core@|lightningcss[-@])/.test(id), 'Review new MPL dependency ' + id);
  if (license === 'CC-BY-4.0') assert(id.startsWith('caniuse-lite@'), 'Review new data source ' + id);
  if (license === 'OFL-1.1') {
    assert(/^@fontsource-variable\/(inter|space-grotesk|jetbrains-mono)@/.test(id), 'Unreviewed font ' + id);
  }
  if (distributed) {
    assert(!/MPL-|LGPL-|CC-BY-/.test(license), id + ' may not be bundled under current policy');
  }
}

// Bun records a nested version as parent/child (including scoped names).
// Resolve against the nearest ancestor before falling back to the root entry.
// Scope is the declaring workspace. Internal workspaces are audited separately.
export function inventory(lock, roots) {
  const entries = new Map();
  const visited = new Set();
  const missing = new Set();
  const walk = (issuer, manifest, scope, direct = false) => {
    const fields = direct && scope === 'tools'
      ? ['devDependencies']
      : ['dependencies', 'optionalDependencies', 'peerDependencies'];
    for (const field of fields) {
      for (const name of Object.keys(manifest[field] ?? {})) {
        if (roots.has(name)) {
          if (!direct) throw new Error('External package depends on workspace ' + name);
          continue;
        }
        let key = issuer;
        while (key && !lock.packages[key + '/' + name]) {
          key = key.replace(/(?:^|\/)(?:@[^/]+\/)?[^/]+$/, '');
        }
        key = key ? key + '/' + name : name;
        const tuple = lock.packages[key];
        if (!tuple) {
          if (manifest.optionalPeers?.includes(name) || manifest.peerDependenciesMeta?.[name]?.optional) continue;
          missing.add(issuer + ' needs ' + name);
          continue;
        }
        const [id, , meta, integrity] = tuple;
        assert(integrity && meta, 'Expected a registry package for ' + id);
        const entry = entries.get(id) ?? { id, integrity, scopes: new Set(), direct: new Set(), fields: new Set() };
        assert.equal(entry.integrity, integrity, 'Multiple tarballs for ' + id);
        entry.scopes.add(scope);
        entry.fields.add(field);
        if (direct) entry.direct.add(issuer);
        entries.set(id, entry);
        const mark = scope + ':' + key;
        if (visited.has(mark)) continue;
        visited.add(mark);
        walk(key, meta, scope);
      }
    }
  };
  for (const [name, { pkg, scope }] of roots) {
    walk(name, pkg, scope, true);
    walk(name, pkg, 'tools', true);
  }
  return { entries, missing };
}

export function workspaceInventory() {
  const file = join(repo, 'bun.lock');
  const { config, error } = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
  assert(!error && config.lockfileVersion === 2 && config.configVersion === 1, 'Review the Bun lock format');
  const roots = new Map([...libraries()].map(([name, pkg]) => [name, { pkg, scope: name }]));
  for (const folder of ['.', 'apps/web', 'catalog', 'examples/field-journal']) {
    const pkg = json(join(repo, folder, 'package.json'));
    roots.set(pkg.name, { pkg, scope: folder === '.' ? 'project' : folder });
  }
  const { entries, missing } = inventory(config, roots);
  assert.deepEqual([...missing], [], 'Unresolved dependencies');
  for (const [id, , , integrity] of Object.values(config.packages)) {
    if (integrity) assert(entries.has(id), 'Unreviewed lockfile package ' + id);
  }
  return entries;
}

export function verifyInventory(entries, reviewed = json(reviewedFile)) {
  const result = [];
  for (const [id, entry] of entries) {
    const [license, integrity] = reviewed[id] ?? [];
    checkLicense(id, license);
    assert.equal(integrity, entry.integrity, 'Changed tarball for ' + id);
    result.push({
      id, license, scopes: [...entry.scopes].sort(), direct: [...entry.direct].sort(),
      fields: [...entry.fields].sort(),
    });
  }
  assert.equal(entries.size, Object.keys(reviewed).length, 'Remove obsolete license records');
  return result.sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

// Explicit maintainer operation only. Normal checks never contact npm or change the review.
async function refresh() {
  const current = json(reviewedFile);
  const next = {};
  for (const [id, { integrity }] of [...workspaceInventory()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    if (current[id]?.[1] === integrity) {
      next[id] = current[id];
      continue;
    }
    const at = id.lastIndexOf('@');
    const url = 'https://registry.npmjs.org/' + encodeURIComponent(id.slice(0, at)) + '/' + id.slice(at + 1);
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    assert(response.ok, id + ' registry lookup failed');
    const metadata = await response.json();
    assert.equal(metadata.dist.integrity, integrity, id);
    checkLicense(id, metadata.license);
    next[id] = [metadata.license, integrity];
    console.log('Review', id, metadata.license);
  }
  const lines = Object.entries(next).map(([id, record]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(record));
  writeFileSync(reviewedFile, '{\n' + lines.join(',\n') + '\n}\n');
}

if (import.meta.main && process.argv.includes('--refresh')) await refresh();
