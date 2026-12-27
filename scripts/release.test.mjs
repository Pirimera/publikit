import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { checkImport } from './boundaries.mjs';
import { releasePlan } from './release-waves.mjs';
import { checkRuns } from './check-release-runs.mjs';
import { checkApproval, checkConsumers } from './review-release.mjs';
import { checkDistribution, commonVersion, checkVersions } from './versions.mjs';
import { json, libraries, repo, run } from './workspace.mjs';

test('require core and extended evidence for npm, pnpm and Bun before release review', () => {
  const tools = { npm: '11.21.3', pnpm: '12.29.0', bun: '1.5.0' };
  const consumers = Object.keys(tools).flatMap(manager => [false, true].map(optional => ({
    manager, optional, types: true, cli: true, schema: true, browser: { excluded: false },
  })));
  checkConsumers({ tools, consumers });
  assert.throws(() => checkConsumers({ tools, consumers: consumers.filter(c => c.manager !== 'pnpm') }));
  for (const index of [2, 3]) {
    for (const patch of [{ manager: 'npm' }, { optional: undefined }, { cli: false }, { browser: {} }]) {
      assert.throws(() => checkConsumers({ tools, consumers: consumers.with(index, { ...consumers[index], ...patch }) }));
    }
  }
  assert.throws(() => checkConsumers({ tools: { ...tools, pnpm: undefined }, consumers }));
});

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

test('release waves cover all packages once in the planned dependency order', () => {
  const manifests = [...libraries().values()];
  const plan = releasePlan(manifests.toReversed());
  const groups = Object.groupBy([...plan], ([, item]) => item.wave);
  assert.deepEqual(Object.keys(groups), ['A', 'B', 'C']);
  assert.deepEqual(Object.values(groups).map((rows) => rows.length), [8, 8, 4]);
  assert.equal(groups.A.at(-1)[0], '@publikit/cli');
  assert.equal(groups.C.at(-1)[0], '@publikit/block-editor');
  assert.deepEqual([...releasePlan([...libraries().values()])], [...plan]);
  const seen = new Set();
  for (const [name, { requires }] of plan) {
    assert(requires.every((dep) => seen.has(dep)), name);
    seen.add(name);
  }
  assert.throws(() => releasePlan(manifests.filter((pkg) => pkg.name !== '@publikit/cli')), /Missing wave/);
  assert.throws(() => releasePlan([...manifests, manifests[0]]), /Duplicate/);
  assert.throws(() => releasePlan([...manifests, { name: '@publikit/extra' }]), /Unassigned/);
});

test('reorder dependencies within a wave and reject dependencies on later waves', () => {
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const manifests = libraries();
    const utils = manifests.get('@publikit/utils');
    utils[field] = { '@publikit/cli': 'workspace:*' };
    assert.equal([...releasePlan([...manifests.values()]).keys()][0], '@publikit/cli');
    const cli = manifests.get('@publikit/cli');
    cli[field] = { '@publikit/liquid-glass': 'workspace:*' };
    assert.throws(() => releasePlan([...manifests.values()]), /later package/);
    cli[field] = { '@publikit/utils': 'workspace:*' };
    assert.throws(() => releasePlan([...manifests.values()]), /cycle/);
  }
});

function approvalFixture() {
  const commit = 'a'.repeat(40);
  const version = '1.2.3-beta.4';
  const summary = {
    source: { commit, dirty: false, repository: 'github.com/Pirimera/publikit' },
    version, tag: 'beta',
    packages: [...releasePlan([...libraries().values()])].map(([name, { wave }]) =>
      ({ name, wave, held: false, reasons: [], sha512: 'sha512-' + name })),
  };
  const digest = () => createHash('sha256').update(JSON.stringify(summary, null, 2) + '\n').digest('hex');
  const names = (wave) => summary.packages.filter((pkg) => pkg.wave === wave).map((pkg) => pkg.name);
  const approval = (wave) => ({ version, wave, tag: 'beta', packages: names(wave).join(','), digest: digest() });
  const metadata = (name) => ({
    name, 'dist-tags': { beta: version },
    versions: { [version]: { version, name, dist: { integrity: 'sha512-' + name } } },
  });
  return { commit, version, summary, names, approval, metadata };
}

test('approval binds source, full wave, ordered names, tag and all archive hashes', async () => {
  const { commit, summary, names, approval } = approvalFixture();
  const input = approval('A');
  const check = (overrides = {}) => checkApproval(summary, { ...input, ...overrides }, commit, () => assert.fail('registry'));
  assert.equal((await check()).length, 8);
  const a = names('A');
  for (const packages of ['', '@publikit/web', '@publikit/generative', a.toReversed().join(','),
    a.slice(1).join(','), [...a, a[0]].join(','), [...a, names('B')[0]].join(','), names('B').join(','),
    [...a.slice(0, 3), a.at(-1), ...a.slice(3, -1)].join(',')]) {
    await assert.rejects(check({ packages }), /complete wave/);
  }
  for (const wave of [undefined, '', 'D', 'A,B']) await assert.rejects(check({ wave }), /Unknown wave/);
  await assert.rejects(check({ tag: 'latest' }), /Tag changed/);
  await assert.rejects(check({ version: '1.2.3' }), /Version changed/);
  await assert.rejects(checkApproval(summary, input, 'b'.repeat(40)), /Commit changed/);
  summary.packages.at(-1).sha512 = 'changed';
  await assert.rejects(check(), /digest/);
  summary.packages[0].held = true;
  await assert.rejects(check(approval('A')), /Private/);
  summary.packages[0].wave = 'B';
  await assert.rejects(check(approval('A')), /membership/);
  summary.source.dirty = true;
  await assert.rejects(check(), /Dirty/);
  summary.source.dirty = false;
  summary.source.repository = null;
  await assert.rejects(check(), /Unverified/);
});

test('B and C require the previous waves on npm with the reviewed integrity and beta tag', async () => {
  const { commit, version, summary, names, approval, metadata } = approvalFixture();
  for (const wave of ['B', 'C']) {
    const read = [];
    const verify = (fetch) => checkApproval(summary, approval(wave), commit, fetch);
    const result = await verify((name) => { read.push(name); return metadata(name); });
    assert.deepEqual(result.map((item) => item.name), names(wave));
    assert.deepEqual(read, wave === 'B' ? names('A') : [...names('A'), ...names('B')]);
    for (const change of [
      (m) => { delete m.versions[version]; },
      (m) => { m['dist-tags'].beta = '1.0.0'; },
      (m) => { m.versions[version].dist.integrity = 'wrong'; },
      (m) => { m.name = '@publikit/wrong'; },
    ]) {
      await assert.rejects(verify((name) => {
        const data = metadata(name);
        if (name === read.at(-1)) change(data);
        return data;
      }), assert.AssertionError);
    }
    await assert.rejects(verify(() => { throw new Error('offline'); }), /offline/);
  }
});

test('release requires the latest successful trusted run of all three workflows on main', () => {
  const commit = 'a'.repeat(40);
  const runs = ['ci', 'website', 'release-check'].map((name, index) => ({
    path: '.github/workflows/' + name + '.yml', head_branch: 'main', head_sha: commit,
    head_repository: { full_name: 'Pirimera/publikit' }, event: 'push', status: 'completed',
    conclusion: 'success', id: index + 1, run_number: 2, run_attempt: 3,
  }));
  const source = { head: commit, visibility: 'public' };
  const verify = (items, id = '3') => checkRuns(items, commit, id, source);
  assert.equal(verify(runs), 3);
  assert.throws(() => checkRuns(runs, commit, '3', { ...source, visibility: 'private' }), /Public source/);
  assert.throws(() => checkRuns(runs, commit, '3', { ...source, head: 'b'.repeat(40) }), /main has moved/);
  assert.throws(() => verify(runs, '1'), /latest release check/);
  assert.throws(() => verify(runs, '3.0'));
  for (const run of runs) {
    const others = runs.filter((item) => item !== run);
    assert.throws(() => verify(others));
    for (const invalid of [{ head_sha: 'b'.repeat(40) }, { head_branch: 'feature' }, { event: 'pull_request' },
      { head_repository: { full_name: 'fork/publikit' } }, { conclusion: 'failure' }, { status: 'in_progress' }]) {
      assert.throws(() => verify([...others, { ...run, ...invalid }]));
    }
    const newer = { ...run, run_number: 3, event: 'workflow_dispatch', conclusion: 'cancelled' };
    assert.throws(() => verify([...runs, newer]));
  }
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
      assert.match(workflow, /node scripts\/check-release-runs\.mjs >> "\$GITHUB_OUTPUT"/);
      assert.match(workflow, /RELEASE_WAVE: \$\{\{ inputs\.wave \}\}/);
      assert.match(workflow, /node scripts\/review-release\.mjs verify test-results\/approved/);
      for (const field of ['wave', 'version', 'packages', 'tag', 'digest', 'run_id']) assert(workflow.includes('inputs.' + field));
    } else {
      assert.match(workflow, /pull_request:/);
      if (name === 'release-check') {
        const matrix = workflow.indexOf('bun run test:installations --artifacts "$dir"');
        assert(matrix > workflow.indexOf('bun run candidate'));
        assert(matrix < workflow.indexOf('review-release.mjs prepare'));
        assert.match(workflow, /bun run rehearse:release "\$CANDIDATE" "\$digest"/);
        assert(workflow.indexOf('review-release.mjs prepare') < workflow.indexOf('bun run rehearse:release'));
        assert(workflow.indexOf('bun run rehearse:release') < workflow.indexOf('actions/upload-artifact'));
      }
    }
  }
});
