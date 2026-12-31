import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { packageReadme } from './pack.mjs';
import { stylesheet } from '../packages/cli/lib/styles.mjs';
import { checkImport } from './boundaries.mjs';
import { releasePlan } from './release-waves.mjs';
import { checkRuns } from './check-release-runs.mjs';
import { checkTarget, websiteArtifact } from './deploy-website.mjs';
import cloudflare from '../apps/web/cloudflare.config.ts';
import { checkApproval, checkConsumers } from './review-release.mjs';
import { checkDistribution, commonVersion, checkVersions, releaseTag } from './versions.mjs';
import { json, libraries, repo, run } from './workspace.mjs';

test('npm guides match the release, public entries, peers and ordered stylesheet imports', () => {
  const manifests = libraries();
  const descriptions = new Set();
  for (const [name, pkg] of manifests) {
    const source = readFileSync(join(repo, pkg.repository.directory, 'README.md'), 'utf8').replaceAll('\r\n', '\n');
    const styles = stylesheet([name], manifests).imports.map(id => id + '/styles.css');
    const guide = packageReadme(pkg, { styles }, source);
    assert(pkg.description.trim() && !descriptions.has(pkg.description), name);
    descriptions.add(pkg.description);
    assert(guide.startsWith('# ' + name + '\n\n' + pkg.description + '\n'), name);
    assert(guide.includes('](docs/migration.md)') && guide.includes(pkg.homepage), name);
    assert.doesNotMatch(guide, /\.\.\/|bun run eval:|bun run test|workspace:\*/);
    const dev = pkg.bin ? ' -D' : '';
    for (const [cmd, exact] of [['npm install', '--save-exact'], ['pnpm add', '--save-exact'], ['bun add', '--exact']]) {
      assert(guide.includes(cmd + dev + ' ' + exact + ' ' + name + '@' + pkg.version + '\n'), name);
    }
    for (const [peer, range] of Object.entries(pkg.peerDependencies ?? {})) {
      const required = pkg.peerDependenciesMeta?.[peer]?.optional ? 'No' : 'Yes';
      assert(guide.includes('| `' + peer + '` | `' + range + '` | ' + required + ' |'), name + ' ' + peer);
    }
    for (const entry of Object.keys(pkg.exports)) assert(guide.includes('`' + name + entry.slice(1) + '`'));
    if (pkg.bin) continue;
    const css = [...guide.matchAll(/^@import "([^"]+)";$/gm)].map(match => match[1]);
    const palette = styles.includes('@publikit/ui/styles.css') ? ['@publikit/ui/palette.css'] : [];
    assert.deepEqual(css, styles.length ? ['tailwindcss', ...styles, ...palette] : [], name);
  }
});

test('the 2.x migration guide covers every package and preserves manual notes outside release entries', () => {
  const guide = readFileSync(join(repo, 'docs/migration.md'), 'utf8');
  for (const launcher of ['npm exec --offline --no --', 'pnpm exec', 'bun run']) {
    assert(guide.includes(launcher + ' publikit doctor --json'));
  }
  for (const [name, pkg] of libraries()) {
    assert(guide.includes('`' + name + '`'), name);
    const file = join(repo, pkg.repository.directory, 'CHANGELOG.md');
    const text = readFileSync(file, 'utf8');
    const headings = text.split(/\r?\n/).filter(line => line.startsWith('## '));
    assert.equal(headings[0], '## ' + pkg.version, name + ' missing current release notes');
    assert.equal(headings.filter(line => line === headings[0]).length, 1, name);
    assert.doesNotMatch(text, /^## \[?Unreleased\]?\s*$/im, name);
    // These two packages started with Changesets and have no hand-written history.
    if (['@publikit/media', '@publikit/block-editor'].includes(name)) continue;
    const notes = text.split('## 2.0 migration notes');
    assert.equal(notes.length, 2, name);
    assert(notes[1].includes('](../../docs/migration.md)'), name);
    assert.doesNotMatch(notes[0], /^## \[?[01]\./m, name);
    assert.doesNotMatch(notes[1], /^## 2\.\d+\.\d+/m, name);
  }
});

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
  assert.deepEqual(Object.values(groups).map((rows) => rows.length), [8, 9, 4]);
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

test('packages without a stable release lead their wave, where the owner can send them', () => {
  const { unreleased } = json(join(repo, 'scripts/compatibility/stable.json'));
  const groups = Object.groupBy([...releasePlan([...libraries().values()])], ([, item]) => item.wave);
  for (const rows of Object.values(groups)) {
    const added = rows.map(([name]) => unreleased.includes(name));
    assert.deepEqual(added, added.toSorted((a, b) => b - a), rows.map(([name]) => name).join(', '));
  }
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

function approvalFixture(version = '1.2.3-beta.4', tag = 'beta') {
  const commit = 'a'.repeat(40);
  const summary = {
    source: { commit, dirty: false, repository: 'github.com/Pirimera/publikit' },
    version, tag,
    packages: [...releasePlan([...libraries().values()])].map(([name, { wave }]) =>
      ({ name, wave, held: false, reasons: [], sha512: 'sha512-' + name })),
  };
  const digest = () => createHash('sha256').update(JSON.stringify(summary, null, 2) + '\n').digest('hex');
  const names = (wave) => summary.packages.filter((pkg) => pkg.wave === wave).map((pkg) => pkg.name);
  const approval = (wave) => ({ version, wave, tag, packages: names(wave).join(','), digest: digest() });
  const metadata = (name) => ({
    name, 'dist-tags': { [tag]: version },
    versions: { [version]: { version, name, dist: { integrity: 'sha512-' + name } } },
  });
  return { commit, version, summary, names, approval, metadata };
}

test('only matching stable and beta version/tag pairs can pass approval', async () => {
  assert.equal(releaseTag('2.0.0'), 'latest');
  assert.equal(releaseTag('2.0.0-beta.3'), 'beta');
  for (const v of ['2', 'v2.0.0', '2.0.0-rc.0', '2.0.0-beta', '2.0.0-beta.01', '2.0.0+build']) {
    assert.throws(() => releaseTag(v));
  }
  for (const [version, tag] of [['2.0.0', 'beta'], ['2.0.0-beta.1', 'latest']]) {
    const f = approvalFixture(version, tag);
    await assert.rejects(checkApproval(f.summary, f.approval('A'), f.commit), /Tag does not match/);
  }
  const f = approvalFixture('2.0.0', 'latest');
  for (const wave of ['A', 'B', 'C']) {
    const selected = await checkApproval(f.summary, f.approval(wave), f.commit, f.metadata);
    assert.deepEqual(selected.map(p => p.name), f.names(wave));
  }
  await assert.rejects(checkApproval(f.summary, f.approval('B'), f.commit, name => ({
    ...f.metadata(name), 'dist-tags': { beta: '2.0.0' },
  })), /missing previous latest/);
});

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
    if (existsSync(join(repo, path, 'CHANGELOG.md'))) copy(path + '/CHANGELOG.md');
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
  const targets = [...libraries().keys()].map(name => '"' + name + '": patch');
  writeFileSync(join(cwd, '.changeset/guides.md'), ['---', ...targets, '---', '', 'Update guides.', ''].join('\n'));
  cli('version');
  assert.deepEqual([...versions()], ['1.2.3-beta.2']);
  for (const path of dirs) {
    const file = join(repo, path, 'CHANGELOG.md');
    if (!existsSync(file)) continue;
    const before = readFileSync(file, 'utf8');
    const notes = before.indexOf('## 2.0 migration notes');
    if (notes < 0) continue;
    const after = readFileSync(join(cwd, path, 'CHANGELOG.md'), 'utf8');
    assert(after.endsWith(before.slice(notes)), path + ' changed migration history');
    const version = after.indexOf('## 1.2.3-beta.2');
    assert(version >= 0 && version < after.indexOf('## 2.0 migration notes'), path);
    assert(after.startsWith(before.slice(0, before.search(/^## \d+\.\d+/m))), path + ' displaced preamble');
  }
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
      assert(workflow.includes('options: [latest, beta]'));
      assert.doesNotMatch(workflow, /^\s+(?:pull_request|push|schedule):/m);
      assert.match(workflow, /node scripts\/check-release-runs\.mjs >> "\$GITHUB_OUTPUT"/);
      assert.match(workflow, /RELEASE_WAVE: \$\{\{ inputs\.wave \}\}/);
      assert.match(workflow, /node scripts\/review-release\.mjs verify test-results\/approved/);
      for (const field of ['wave', 'version', 'packages', 'tag', 'digest', 'run_id']) assert(workflow.includes('inputs.' + field));
    } else {
      assert.match(workflow, /pull_request:/);
      if (name === 'release-check') {
        assert(workflow.includes('publikit-candidate/candidate-*'));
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

test('website deployments use only tested main artifacts and an explicit dispatch', () => {
  const sha = 'a'.repeat(40);
  const good = { path: '.github/workflows/website.yml', head_repository: { full_name: 'Pirimera/publikit' },
    head_branch: 'main', head_sha: sha, event: 'push', status: 'completed', conclusion: 'success',
    run_number: 2, id: 123, run_attempt: 3 };
  assert.deepEqual(websiteArtifact([good], sha), { run: 123, attempt: 3 });
  for (const change of [{ head_branch: 'test' }, { head_sha: 'b'.repeat(40) }, { event: 'pull_request' },
    { path: '.github/workflows/ci.yml' }, { head_repository: { full_name: 'fork/publikit' } }]) {
    assert.throws(() => websiteArtifact([{ ...good, ...change }], sha));
  }
  assert.throws(() => websiteArtifact([good, { ...good, run_number: 3, conclusion: 'failure' }], sha));
  const workflow = readFileSync(join(repo, '.github/workflows/deploy-website.yml'), 'utf8');
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /^\s+(?:push|pull_request|pull_request_target|schedule|workflow_run):|: write\b|--force\b/m);
  assert(workflow.includes("github.ref == 'refs/heads/main'"));
  assert(workflow.includes('name: website'));
  assert(workflow.includes('secrets.CLOUDFLARE_API_TOKEN'));
  for (const [, action] of workflow.matchAll(/uses: ([^\s]+)/g)) assert.match(action, /@[0-9a-f]{40}$/);
  const checks = readFileSync(join(repo, '.github/workflows/website.yml'), 'utf8');
  assert(checks.indexOf('actions/upload-artifact') > checks.indexOf('bun run test:previews'));
  assert.equal(cloudflare.worker.name, 'publikit');
  assert.deepEqual(cloudflare.worker.domains, ['publikit.dev']);
  assert.equal(cloudflare.worker.workersDev, false);
  assert.equal(cloudflare.worker.previewUrls, false);
  assert.equal(cloudflare.worker.assets.notFoundHandling, '404-page');
});

test('website preflight refuses other accounts, conflicting domains and unrelated Workers', async () => {
  const account = 'a'.repeat(32);
  const zone = { id: 'test', name: 'publikit.dev', status: 'active', account: { id: account } };
  const binding = { hostname: zone.name, service: 'publikit', zone_id: zone.id };
  const check = (zones, domains, scripts = []) => checkTarget(account, path => {
    if (path === `/zones?name=publikit.dev&account.id=${account}`) return zones;
    if (path === `/accounts/${account}/workers/domains?hostname=publikit.dev`) return domains;
    assert.equal(path, `/accounts/${account}/workers/scripts`);
    return scripts;
  });
  await check([zone], []);
  await check([zone], [binding]);
  await assert.rejects(check([], []));
  await assert.rejects(check([{ ...zone, account: { id: 'other' } }], []));
  await assert.rejects(check([{ ...zone, status: 'pending' }], []));
  await assert.rejects(check([zone], [{ ...binding, service: 'other' }]));
  await assert.rejects(check([zone], [], [{ id: 'publikit' }]));
});
