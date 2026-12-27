import assert from 'node:assert/strict';
import { managers } from '../package-managers.mjs';
import { installationCases, mediaEntries, optionalPeers, publicPaths } from './plan.mjs';

function checkJournal(trace) {
  assert.deepEqual(trace.slice(0, 4).map(state => state.ids.length), [6, 2, 1, 6]);
  assert.deepEqual(trace.filter(state => state.choice).map(state => state.choice),
    ['invalid', 'action', 'none', 'offline', 'large', 'double', 'timeout']);
  assert.deepEqual(trace.at(-1), trace[0], 'Journal failed to restore its original selection');
}

function checkCase(result, item, rows) {
  assert.equal(result.id, item.id);
  assert.deepEqual(result.direct, item.direct, item.id + ' direct packages');
  assert.deepEqual(result.installed, item.available, item.id + ' dependency closure');
  const extended = item.wave === 'A' || item.wave === 'B';
  const subset = new Map(item.available.map(name => [name, rows.get(name)]));
  const peers = extended ? optionalPeers(subset) : [];
  assert.deepEqual(result.peers, peers, item.id + ' optional peers');
  if (!item.wave) {
    const pkg = rows.get(item.id).archive.manifest;
    if (pkg.bin?.publikit) {
      assert.equal(result.cli, true);
      assert.equal(result.skill, true);
    } else assert.deepEqual(result.imports, publicPaths(pkg));
    return;
  }
  const paths = item.available.flatMap(name => publicPaths(rows.get(name).archive.manifest, extended));
  const entries = [...mediaEntries(peers), ...paths.filter(path => !path.endsWith('.css'))];
  assert.deepEqual(result.entries, entries);
  assert.deepEqual(result.css, paths.filter(path => path.endsWith('.css')));
  const { exports, ...styles } = result.browser;
  assert.deepEqual(Object.keys(exports), entries);
  assert(Object.values(exports).every(count => Number.isInteger(count) && count > 0), 'Empty browser export');
  assert.deepEqual(styles, { icon: 12, dialog: 512, host: '31px', excluded: false });
  if (item.wave === 'A') checkJournal(result.journal);
}

export function checkInstallations(report, version, plan, rows) {
  assert.equal(report.status, 'passed');
  assert.equal(report.version, version);
  assert.deepEqual(report.archives, Object.fromEntries([...rows].map(([name, row]) => [name, row.archive.integrity])));
  const cases = installationCases(plan);
  assert.deepEqual(Object.keys(report.results).sort(), managers.map(m => m.name).sort());
  for (const { name } of managers) {
    const result = report.results[name];
    assert.match(result.tool, /^\d+\.\d+\.\d+/);
    assert.equal(result.cases.length, cases.length, name + ' incomplete installation matrix');
    for (const [index, item] of cases.entries()) checkCase(result.cases[index], item, rows);
  }
}
