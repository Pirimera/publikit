import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { json, repo, run } from './workspace.mjs';
import { buildArchives, version, writeArtifacts } from './pack.mjs';
import { source } from './project.mjs';
import { audit, dryRun } from './candidate/audit.mjs';
import { client, install } from './candidate/install.mjs';
import { checkConsumer } from './candidate/consumer.mjs';
import { stable } from './compatibility/stable.mjs';
import { managers } from './package-managers.mjs';

const origin = source();
if (process.argv.includes('--clean') || process.env.CI === 'true')
  assert(!origin.dirty, 'Candidate requires a clean checkout');
const parent = join(repo, 'test-results/publikit-candidate');
mkdirSync(parent, { recursive: true });
const output = mkdtempSync(join(parent, 'candidate-'));
console.log('Candidate directory', output);
// Canonicalize Windows 8.3 paths before creating package-manager junctions or starting Vite.
const temp = mkdtempSync(join(realpathSync.native(tmpdir()), 'publikit-consumers-'));
assert(relative(repo, temp).startsWith('..') || /^[a-z]:/i.test(relative(repo, temp)), 'Consumer in workspace');
const report = {
  source: origin,
  maintenance: version === stable.version,
  version,
  createdAt: new Date().toISOString(),
  tools: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
  },
  checks: 'incomplete',
  published: false,
  packages: [],
  consumers: [],
};
function save() {
  writeFileSync(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
const failures = [];
try {
  for (const { name } of managers) report.tools[name] = await client(temp, name, ['--version']);
  save();
  const rows = buildArchives(output);
  writeArtifacts(output, rows);
  report.packages = await Promise.all([...rows.values()].map((row) => audit(row, origin.commit, report.maintenance)));
  save();
  console.log('Inspected', rows.size, 'archives and read npm tags');
  await dryRun(temp, rows, report.packages);
  save();
  console.log('Verified dry-run integrity and file lists');
  for (const { name: manager, exec } of managers) {
    for (const optional of [false, true]) {
      const label = manager + (optional ? '-extended' : '-core');
      const dir = join(temp, label);
      console.log(label, 'installing');
      const dependencies = await install(dir, manager, rows, optional);
      const { entries, css } = checkConsumer(dir, rows, optional);
      const doctor = await client(dir, manager, [...exec, 'publikit', 'doctor', '--json']);
      assert.equal(JSON.parse(doctor).ok, true, label + ' local CLI failed');
      console.log(label, 'checking dev and production');
      run(dir, process.execPath, join(import.meta.dirname, 'candidate/browser.mjs'), JSON.stringify(entries));
      const browser = json(join(dir, 'browser.json'));
      report.consumers.push({
        manager,
        optional,
        dependencies,
        entries,
        css,
        types: true,
        cli: true,
        schema: true,
        browser,
      });
      save();
      console.log(label, 'passed', entries.length + css.length, 'public imports');
    }
  }
  assert.deepEqual(source(), origin, 'Source checkout changed');
  report.checks = 'passed';
  save();
  console.log(
    'Local checks passed. No release authorization.',
    report.packages.filter((item) => item.held).map((item) => item.name),
  );
} catch (error) {
  failures.push(error);
} finally {
  try {
    rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  } catch (error) {
    failures.push(error);
  }
}
if (failures.length > 1) throw new AggregateError(failures, 'Candidate and cleanup failed');
if (failures.length) throw failures[0];
