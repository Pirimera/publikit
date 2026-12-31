import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { json, libraries, repo, run } from '../workspace.mjs';
import { readArtifacts, version } from '../pack.mjs';
import { client, installedGraph } from '../candidate/install.mjs';
import { peerVersions } from '../baseline/consumer.mjs';
import { tarball } from '../publication/registry.mjs';
import { checkJournal } from '../journal/check.mjs';
import { buildExample } from '../journal/consumer.mjs';
import { stable } from './stable.mjs';
import { checkBump, compare, snapshot } from './api.mjs';
import { checkReader } from './cli.mjs';

const [flag, directory, ...extra] = process.argv.slice(2);
assert(flag === '--artifacts' && directory && !extra.length, 'Expected --artifacts <directory>');
const artifacts = resolve(directory);
const published = Object.keys(stable.integrity).sort();
// Packages added since the baseline are only in the candidate.
const names = [...published, ...stable.unreleased].sort();
assert.deepEqual(names, [...libraries().keys()].sort());
const scratch = mkdtempSync(join(realpathSync.native(tmpdir()), 'publikit-upgrade-'));
const previous = join(scratch, 'published');
const next = join(scratch, 'upgrade');
const write = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');

async function install(dir, names, expected, integrity, paths) {
  await client(dir, 'npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund',
    '--registry=https://registry.npmjs.org/', '--cache=' + join(scratch, 'cache')]);
  const lock = json(join(dir, 'package-lock.json')).packages;
  assert.deepEqual(Object.keys(lock).filter(key => key.includes('node_modules/@publikit/')).sort(),
    names.map(name => 'node_modules/' + name));
  const manifests = new Map();
  for (const name of names) {
    const key = 'node_modules/' + name;
    assert.equal(lock[key].version, expected, name);
    assert.equal(lock[key].integrity, integrity[name], name);
    assert.equal(lock[key].resolved, paths?.[name] ?? tarball(name, expected), name);
    const pkg = json(join(dir, key, 'package.json'));
    assert.equal(pkg.version, expected);
    manifests.set(name, pkg);
  }
  installedGraph(dir, manifests, names);
}

async function exercise(browser, dir, target) {
  run(dir, process.execPath, join(dir, 'node_modules/typescript/bin/tsc6'), '--noEmit');
  const outDir = join(dir, 'dist');
  buildExample(dir, outDir);
  const server = await preview({ root: dir, configFile: false, build: { outDir },
    preview: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  try {
    return await checkJournal(browser, server.resolvedUrls.local[0], target);
  } finally {
    await server.close();
  }
}

try {
  const builds = readArtifacts(artifacts, scratch);
  const index = json(join(artifacts, 'artifacts.json'));
  const journal = join(scratch, 'journal.tar');
  // Use the released application's sources even when this PR changes the current example.
  run(repo, 'git', 'archive', '--format=tar', '--output=' + journal, stable.commit + ':examples/field-journal');
  mkdirSync(previous);
  run(scratch, 'tar', '-xf', journal, '-C', previous);
  cpSync(previous, next, { recursive: true });
  const pkg = json(join(previous, 'package.json'));
  const pins = Object.fromEntries(published.map(name => [name, stable.version]));
  // Expand the fixture for CLI/API inspection without changing its imports, CSS or runtime behavior.
  for (const group of [pkg.dependencies, pkg.devDependencies]) {
    for (const [name, range] of Object.entries(group)) {
      if (name.startsWith('@publikit/')) assert.equal(range, stable.version);
    }
  }
  const paths = Object.fromEntries(names.map(name =>
    [name, 'file:' + relative(next, builds.get(name).path).replaceAll('\\', '/')]));
  const dependencies = { ...peerVersions(libraries(), { types: false }), ...pkg.dependencies, ...pkg.devDependencies };
  delete pkg.devDependencies;
  write(join(previous, 'package.json'), { ...pkg, dependencies: { ...dependencies, ...pins } });
  console.log('Installing published baseline', stable.version, stable.commit);
  await install(previous, published, stable.version, stable.integrity);
  copyFileSync(join(previous, 'package-lock.json'), join(next, 'package-lock.json'));
  write(join(next, 'package.json'), { ...pkg, dependencies: { ...dependencies, ...paths } });
  await install(next, names, version, Object.fromEntries(index.map(row => [row.name, row.integrity])), paths);

  const before = snapshot(previous, published, stable.version);
  const after = snapshot(next, names, version);
  const changes = compare(before, after);
  const report = { baseline: stable.version, commit: stable.commit, candidate: version,
    previous: before.size, current: after.size, changes };
  write(join(artifacts, 'api-diff.json'), report);
  console.log('API records', before.size, '→', after.size, 'changes', changes.length);
  for (const change of changes.slice(0, 25)) console.log(change.impact, change.key);
  const examples = await checkReader(next, previous, published, stable.version);
  const upgraded = await checkReader(previous, next, names, version);
  console.log('Both CLI readers passed. Examples', examples, '→', upgraded);
  const browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  try {
    const released = await exercise(browser, previous, 'published');
    const updated = await exercise(browser, next, 'upgrade');
    assert.deepEqual(updated, released, 'Previous Field Journal behavior changed');
  } finally {
    await browser.close();
  }
  checkBump(stable.version, version, changes);
  console.log('Verified the previous application against both installations.');
} finally {
  rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
