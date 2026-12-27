import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { checkImport } from './boundaries.mjs';
import { checkApproval } from './review-release.mjs';
import { checkDistribution, commonVersion, checkVersions } from './versions.mjs';
import { json, libraries, repo, run } from './workspace.mjs';

test('all packages use the manifest version and exclude private consumers', () => {
  const manifests = libraries();
  const version = checkVersions();
  assert.equal(commonVersion(manifests), version);
  const ui = manifests.get('@publikit/ui');
  ui.version = '0.0.0-drift';
  assert.throws(() => commonVersion(manifests), /fixed version/);
  ui.version = version;
  ui.dependencies['@publikit/web'] = 'workspace:*';
  assert.throws(() => commonVersion(manifests), /non-distributable/);
  manifests.delete('@publikit/cli');
  assert.throws(() => commonVersion(manifests), /distribution set/);
});

test('reject local protocols, ranges and unknown peers in packaged metadata', () => {
  const manifests = libraries();
  const version = commonVersion(manifests);
  const pkg = { name: '@publikit/ui', version };
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const check = (range) => checkDistribution({ ...pkg, [field]: { '@publikit/utils': range } }, manifests, version);
    check(version);
    for (const spec of ['workspace:*', 'catalog:local', '^' + version, 'latest']) assert.throws(() => check(spec));
  }
  assert.throws(() => checkDistribution({ ...pkg, name: '@publikit/web' }, manifests, version));
});

test('library imports stay within a package or a declared public entry', () => {
  const path = 'packages/ui/src/index.ts';
  checkImport(path, './parts/button');
  checkImport(path, '@publikit/utils');
  for (const target of ['../../hooks/src', '@/app', '@publikit/web', '@publikit/utils/src/internal']) {
    assert.throws(() => checkImport(path, target));
  }
});

test('approval binds exact source, version, ordered package set, tag and all archive hashes', () => {
  const commit = 'a'.repeat(40);
  const summary = {
    source: { commit, dirty: false, repository: 'github.com/Pirimera/publikit' },
    version: '1.2.3-beta.4', tag: 'beta',
    packages: ['utils', 'hooks'].map((name) => ({ name: '@publikit/' + name, held: false, reasons: [], sha512: name })),
  };
  const digest = () => createHash('sha256').update(JSON.stringify(summary, null, 2) + '\n').digest('hex');
  const approval = { version: summary.version, tag: 'beta', packages: '@publikit/utils,@publikit/hooks', digest: digest() };
  const check = (overrides = {}) => checkApproval(summary, { ...approval, ...overrides }, commit);
  assert.equal(check().length, 2);
  for (const packages of ['', '@publikit/web', '@publikit/hooks,@publikit/utils', '@publikit/hooks,@publikit/hooks']) {
    assert.throws(() => check({ packages }));
  }
  assert.throws(() => check({ tag: 'latest' }));
  assert.throws(() => check({ version: '1.2.3' }));
  assert.throws(() => checkApproval(summary, approval, 'b'.repeat(40)));
  summary.packages[1].sha512 = 'changed';
  assert.throws(() => check(), /digest/);
  summary.packages[0].held = true;
  assert.throws(() => check({ digest: digest() }), /Private/);
  summary.source.dirty = true;
  assert.throws(() => check({ digest: digest() }), /Dirty/);
});

test('Changesets advances the fixed beta and writes notes without touching the site', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'publikit-versions-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const copy = (path) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    cpSync(join(repo, path), join(cwd, path));
  };
  for (const file of ['bun.lock', 'package.json', 'catalog/package.json', 'apps/web/package.json', '.changeset/config.json']) copy(file);
  const dirs = [...libraries().keys()].map((name) => 'packages/' + name.slice(10));
  for (const path of dirs) {
    const pkg = json(join(repo, path, 'package.json'));
    mkdirSync(join(cwd, path), { recursive: true });
    writeFileSync(join(cwd, path, 'package.json'), JSON.stringify({ ...pkg, version: '1.2.3-beta.0' }));
  }
  const cli = (...args) => run(cwd, process.execPath, join(repo, 'node_modules/@changesets/cli/bin.js'), ...args);
  cli('pre', 'enter', 'beta');
  writeFileSync(join(cwd, '.changeset/fixture.md'), '---\n"@publikit/ui": patch\n---\n\nFix a label.\n');
  cli('version');
  const versions = () => new Set(dirs.map((path) => json(join(cwd, path, 'package.json')).version));
  assert.deepEqual([...versions()], ['1.2.3-beta.1']);
  assert.match(readFileSync(join(cwd, 'packages/ui/CHANGELOG.md'), 'utf8'), /Fix a label/);
  cli('pre', 'exit');
  cli('version');
  assert.deepEqual([...versions()], ['1.2.3']);
  for (const path of ['apps/web/package.json', 'catalog/package.json']) {
    assert.deepEqual(json(join(cwd, path)), json(join(repo, path)));
  }
});

test('automation keeps publishing credentials and deployment out of routine checks', () => {
  for (const name of ['ci', 'website', 'release-check', 'release']) {
    const workflow = readFileSync(join(repo, '.github/workflows', name + '.yml'), 'utf8');
    assert.match(workflow, /contents: read/);
    assert.doesNotMatch(workflow, /: write\b|secrets\.|pull_request_target|(?:npm|changeset) publish|deploy-pages/);
    for (const [, action] of workflow.matchAll(/uses: ([^\s]+)/g)) {
      if (!action.startsWith('./')) assert.match(action, /@[0-9a-f]{40}$/);
    }
    if (name === 'release') {
      assert.doesNotMatch(workflow, /^\s+(?:pull_request|push|schedule):/m);
      for (const field of ['version', 'packages', 'tag', 'digest', 'run_id']) assert(workflow.includes('inputs.' + field));
    } else {
      assert.match(workflow, /pull_request:/);
    }
  }
});
