import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { json, libraries, repo, run } from './workspace.mjs';
import { releasePlan } from './release-waves.mjs';

const config = json(join(repo, '.changeset/config.json'));
const journalPath = join(repo, 'examples/field-journal/package.json');
const groups = ['dependencies', 'optionalDependencies', 'peerDependencies'];

// Accept only the two release channels supported by the review workflow.
export function releaseTag(version) {
  assert.equal(typeof version, 'string');
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-beta\.(0|[1-9]\d*))?$/);
  return version.includes('-beta.') ? 'beta' : 'latest';
}

// With no prior stable latest, withdrawal also requires a corrective release.
export function needsWithdrawal(before, version) {
  return before === null || (releaseTag(version) === 'latest' &&
    (!before.latest || before.latest.includes('-')));
}

export function commonVersion(manifests, settings = config) {
  const names = [...manifests.keys()].sort();
  assert.equal(names.length, 21, 'Review the distribution set');
  assert.deepEqual(settings.fixed, [names], 'Changesets must version the full distribution together');
  assert.deepEqual(settings.ignore, ['@publikit/web', 'publikit-catalog']);
  assert.deepEqual(settings.privatePackages, { version: true, tag: false });
  const version = manifests.get(names[0]).version;
  releaseTag(version);
  for (const [name, pkg] of manifests) {
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, version, name + ' differs from the fixed version');
    for (const field of groups) {
      for (const [dep, range] of Object.entries(pkg[field] ?? {})) {
        if (dep.startsWith('@publikit/')) {
          assert(manifests.has(dep), name + ' depends on non-distributable ' + dep);
          assert(range === 'workspace:*' || range === version, name + ' must pin ' + dep);
        } else {
          assert(!/^(?:workspace|catalog|link|file|portal):/.test(range), name + ' local dependency ' + dep);
        }
      }
    }
  }
  releasePlan([...manifests.values()]);
  return version;
}

export function checkDistribution(pkg, manifests, version) {
  assert(manifests.has(pkg.name), 'Unexpected distribution entry ' + pkg.name);
  assert.equal(pkg.version, version);
  assert(!/(workspace|catalog):/.test(JSON.stringify(pkg)), pkg.name + ' local protocol in archive');
  for (const field of groups) {
    for (const [dep, range] of Object.entries(pkg[field] ?? {})) {
      if (dep.startsWith('@publikit/')) {
        assert(manifests.has(dep), 'Unexpected internal dependency ' + dep);
        assert.equal(range, version, pkg.name + ' → ' + dep);
      }
    }
  }
}

export function checkVersions(sync = false) {
  const manifests = libraries();
  const version = commonVersion(manifests);
  const journal = json(journalPath);
  for (const dir of ['.', 'apps/web', 'catalog', 'examples/field-journal']) {
    const pkg = json(join(repo, dir, 'package.json'));
    assert(pkg.private && !manifests.has(pkg.name), 'Private project in release set ' + pkg.name);
  }
  for (const key of [...groups, 'devDependencies']) {
    for (const name of Object.keys(journal[key] ?? {})) {
      if (!name.startsWith('@publikit/')) continue;
      assert(manifests.has(name), 'Unknown journal dependency ' + name);
      if (sync) journal[key][name] = version;
      assert.equal(journal[key][name], version, 'Journal dependency ' + name);
    }
  }
  if (sync) {
    writeFileSync(journalPath, JSON.stringify(journal, null, 2) + '\n');
    run(repo, 'bun', 'install', '--lockfile-only', '--ignore-scripts');
  }
  return version;
}

if (import.meta.main) {
  const apply = process.argv[2] === '--apply';
  if (apply) {
    checkVersions();
    run(repo, process.execPath, join(repo, 'node_modules/@changesets/cli/bin.js'), 'version');
  }
  console.log('Verified fixed release', checkVersions(apply));
}
