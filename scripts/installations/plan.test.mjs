import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { installedGraph } from '../candidate/install.mjs';
import { installationCases, publicPaths } from './plan.mjs';
import { checkInstallations } from './evidence.mjs';
import { releasePlan } from '../release-waves.mjs';
import { libraries } from '../workspace.mjs';

test('resolve dependency edges from the importer and reject missing, duplicate or parent copies', t => {
  const temp = mkdtempSync(join(tmpdir(), 'publikit-edges-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const app = join(temp, 'app');
  const root = '@publikit/sample-root';
  const dep = '@publikit/sample-dep';
  const manifests = new Map([
    [root, { name: root, version: '1.0.0', dependencies: { [dep]: '1.0.0' } }],
    [dep, { name: dep, version: '1.0.0' }],
  ]);
  function put(parent, name) {
    const path = join(parent, 'node_modules', name);
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, 'package.json'), JSON.stringify(manifests.get(name)));
    return path;
  }
  const importer = put(app, root);
  assert.throws(() => installedGraph(app, manifests, [root]), /Missing dependency/);
  put(temp, dep);
  assert.throws(() => installedGraph(app, manifests, [root]), /outside fixture/);
  put(importer, dep);
  assert.equal(installedGraph(app, manifests, [root]).size, 2);
  put(app, dep);
  assert.throws(() => installedGraph(app, manifests, [root, dep]), /Duplicate/);
});

test('single installs declare only one root and expose only its transitive prerequisites', () => {
  const plan = releasePlan([...libraries().values()]);
  const cases = installationCases(plan);
  assert.equal(cases.length, 24);
  const singles = cases.filter(item => !item.wave);
  assert.deepEqual(singles.map(item => item.direct), [...plan.keys()].map(name => [name]));
  const closure = name => singles.find(item => item.id === '@publikit/' + name).available;
  assert.deepEqual(closure('cli'), ['@publikit/cli']);
  assert.deepEqual(closure('filtersbar'), ['utils', 'hooks', 'ui', 'rulebuilder', 'filtersbar'].map(id => '@publikit/' + id));
  const waves = cases.filter(item => item.wave);
  assert.deepEqual(waves.map(item => item.available.length), [8, 17, 21]);
  for (const item of waves) assert.deepEqual(item.direct, item.available);
  assert(!waves[0].available.includes('@publikit/activity'));
  assert(!waves[1].available.includes('@publikit/block-editor'));
  plan.get('@publikit/ui').requires.push('@publikit/media');
  assert.throws(() => installationCases(plan), /later wave/);
});

test('standalone imports exclude charts and expand the editor locales', () => {
  const ui = libraries().get('@publikit/ui');
  assert(!publicPaths(ui).includes('@publikit/ui/chart'));
  assert(publicPaths(ui, true).includes('@publikit/ui/chart'));
  assert(publicPaths(ui).includes('@publikit/ui/styles.css'));
  assert(publicPaths(libraries().get('@publikit/block-editor')).includes('@publikit/block-editor/i18n/ar.json'));
});

test('release review rejects partial, overinstalled, duplicate and altered matrix evidence', () => {
  const id = '@publikit/ui';
  const plan = new Map([[id, { wave: 'A', requires: [] }]]);
  const manifest = { name: id, exports: { '.': {}, './chart': {}, './styles.css': {} },
    peerDependenciesMeta: { recharts: { optional: true } } };
  const rows = new Map([[id, { archive: { manifest, integrity: 'digest' } }]]);
  const entry = { id, direct: [id], installed: [id], peers: [], imports: [id, id + '/styles.css'] };
  const initial = { ids: [1, 2, 3, 4, 5, 6] };
  const wave = {
    id: 'A', direct: [id], installed: [id], peers: ['recharts'], entries: [id, id + '/chart'], css: [id + '/styles.css'],
    browser: { icon: 12, dialog: 512, host: '31px', excluded: false, exports: { [id]: 1, [id + '/chart']: 1 } },
    journal: [initial, { ids: [1, 2] }, { ids: [1] }, initial,
      ...['invalid', 'action', 'none', 'offline', 'large', 'double', 'timeout'].map(choice => ({ choice })), initial],
  };
  const proof = { tool: '1.2.3', cases: [entry, wave] };
  const valid = { status: 'passed', version: 'beta', archives: { [id]: 'digest' },
    results: { npm: proof, pnpm: structuredClone(proof), bun: structuredClone(proof) } };
  const verify = report => checkInstallations(report, 'beta', plan, rows);
  verify(valid);
  for (const breakReport of [
    r => { r.status = 'incomplete'; },
    r => { delete r.results.pnpm; },
    r => { r.archives[id] = 'other'; },
    r => r.results.bun.cases.pop(),
    r => { r.results.pnpm.cases[1] = entry; },
    r => r.results.npm.cases[0].direct.push('@publikit/cli'),
    r => r.results.bun.cases[0].installed.push('@publikit/cli'),
    r => r.results.npm.cases[1].peers.pop(),
    r => { r.results.pnpm.cases[1].browser.icon = 0; },
    r => r.results.npm.cases[1].journal.splice(4, 1),
  ]) {
    const report = structuredClone(valid);
    breakReport(report);
    assert.throws(() => verify(report));
  }
});
