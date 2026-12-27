import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { json, libraries } from './workspace.mjs';
import { publicRepository, source } from './project.mjs';
import { checkDistribution, commonVersion } from './versions.mjs';
import { inspectArchive } from './archive.mjs';

const digest = (text) => createHash('sha256').update(text).digest('hex');

export function review(directory) {
  const report = json(join(directory, 'report.json'));
  const index = json(join(directory, 'artifacts.json'));
  const manifests = libraries();
  const version = commonVersion(manifests);
  assert.match(version, /-beta\.\d+$/, 'Only beta candidates are supported');
  assert.equal(report.version, version);
  assert.equal(report.checks, 'passed');
  assert.equal(report.published, false);
  assert.deepEqual(report.source, source(), 'Review requires the original checkout');
  assert.equal(report.packages.length, manifests.size);
  assert.equal(index.length, manifests.size);
  const matrix = report.consumers.map(({ manager, optional, types, cli, schema, browser }) => {
    assert(types && cli && schema && browser, 'Missing consumer evidence');
    return manager + (optional ? '-extended' : '-core');
  });
  assert.deepEqual(matrix.sort(), ['bun-core', 'bun-extended', 'npm-core', 'npm-extended']);

  const expected = new Set(manifests.keys());
  const packages = index.map(({ name, file, integrity, ...item }) => {
    assert(expected.delete(name), 'Unexpected or duplicate package ' + name);
    assert.equal(item.version, version);
    assert.equal(file, 'publikit-' + basename(name) + '-' + version + '.tgz');
    const path = join(directory, file);
    assert(lstatSync(path).isFile(), 'Expected a regular archive');
    const sha512 = 'sha512-' + createHash('sha512').update(readFileSync(path)).digest('base64');
    assert.equal(sha512, integrity, name + ' integrity mismatch');
    const row = report.packages.find((p) => p.name === name);
    assert.equal(row?.integrity, integrity);
    assert.equal(row.archive, file);
    assert.equal(row.version, version);
    assert.equal(row.dryRun?.tag, 'beta');
    assert.equal(row.dryRun.access, 'public');
    const archive = inspectArchive(path);
    assert.deepEqual(archive.missing, []);
    assert.deepEqual(archive.manifest, row.manifest);
    assert.equal(archive.manifest.name, name);
    checkDistribution(archive.manifest, manifests, version);
    const held = Boolean(archive.manifest.private);
    assert.equal(row.held, held);
    assert.equal(item.private, held);
    assert.deepEqual(row.holdReasons, item.holdReasons);
    assert.equal(held, row.holdReasons.length > 0);
    if (!held) assert.deepEqual(archive.manifest.publishConfig, { access: 'public', tag: 'beta' });
    return { name, file, sha512, held, reasons: row.holdReasons };
  });
  assert.deepEqual(readdirSync(directory).filter((file) => file.endsWith('.tgz')).sort(),
    packages.map((pkg) => pkg.file).sort());
  return { source: report.source, version, tag: 'beta', packages };
}

export function checkApproval(summary, approval, commit) {
  const { version, tag, packages, source: origin } = summary;
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert.equal(origin.commit, commit, 'Commit changed');
  assert.equal(origin.dirty, false, 'Dirty source');
  assert.equal(origin.repository, 'github.com/Pirimera/publikit', 'Unverified repository');
  assert.equal(approval.version, version, 'Version changed');
  assert.equal(approval.tag, tag, 'Tag changed');
  assert.equal(tag, 'beta');
  const names = approval.packages.split(',').map((name) => name.trim());
  const selected = packages.filter((pkg) => names.includes(pkg.name));
  assert(names.length && names.every(Boolean), 'Empty approval');
  assert.deepEqual(selected.map((pkg) => pkg.name), names, 'Unknown, duplicate or unordered package');
  assert(selected.every((pkg) => !pkg.held && pkg.reasons.length === 0), 'Private package selected');
  assert.equal(approval.digest, digest(serialize(summary)), 'Archive review digest changed');
  return selected;
}

const serialize = (summary) => JSON.stringify(summary, null, 2) + '\n';

if (import.meta.main) {
  const [mode, path] = process.argv.slice(2);
  assert(path && ['prepare', 'verify'].includes(mode), 'Expected prepare or verify and a candidate directory');
  const directory = resolve(path);
  const summary = review(directory);
  const text = serialize(summary);
  const file = join(directory, 'review.json');
  if (mode === 'prepare') {
    writeFileSync(file, text);
    console.log('Review SHA-256:', digest(text));
    console.log('Packages eligible for approval:', summary.packages.filter((p) => !p.held).map((p) => p.name));
  } else {
    assert.equal(readFileSync(file, 'utf8'), text, 'Review file changed');
    assert(publicRepository, 'Source verification pending');
    const selected = checkApproval(summary, {
      version: process.env.RELEASE_VERSION,
      tag: process.env.RELEASE_TAG,
      packages: process.env.RELEASE_PACKAGES,
      digest: process.env.RELEASE_DIGEST,
    }, process.env.GITHUB_SHA);
    console.log('Verified approval for', selected.map((pkg) => pkg.name), 'No publication performed.');
  }
}
