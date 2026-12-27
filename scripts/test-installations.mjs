import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { readArtifacts, version } from './pack.mjs';
import { inspectArchive } from './archive.mjs';
import { releasePlan } from './release-waves.mjs';
import { managers } from './package-managers.mjs';
import { libraries } from './workspace.mjs';
import { checkDistribution } from './versions.mjs';
import { installationCases, optionalPeers } from './installations/plan.mjs';
import { checkInstallations } from './installations/evidence.mjs';
import { singlePackage } from './installations/single.mjs';
import { waveConsumer } from './installations/wave.mjs';
import { client, install } from './candidate/install.mjs';

async function exercise(temp, manager, item, archives) {
  const rows = new Map(item.available.map(name => [name, archives.get(name)]));
  const fixture = mkdtempSync(join(temp, manager.name + '-'));
  const dir = join(fixture, 'app');
  try {
    const extended = item.wave === 'A' || item.wave === 'B';
    const deps = await install(dir, manager.name, rows, extended, {
      single: item.wave ? undefined : item.id, allPeers: extended,
    });
    const direct = Object.keys(deps).filter(key => key.startsWith('@publikit/'));
    assert.deepEqual(direct, item.direct);
    const peers = extended ? optionalPeers(rows) : [];
    const checks = item.wave
      ? await waveConsumer(dir, rows, item.wave, peers)
      : await singlePackage(dir, manager, rows.get(item.id).archive.manifest);
    console.log(manager.name, item.id, 'passed', rows.size, 'packages');
    return { id: item.id, direct, installed: [...rows.keys()], peers, ...checks };
  } catch (error) {
    console.error(manager.name, item.id, error.stdout || error.message);
    throw new Error(manager.name + ' ' + item.id + ' failed', { cause: error });
  } finally {
    rmSync(fixture, { recursive: true, force: true, maxRetries: 5 });
  }
}

// Each registry must keep serving its manager while another runs synchronous
// TypeScript and browser checks. Only the parent writes the evidence file.
function runManager(input, record) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(import.meta.filename, { workerData: input });
    worker.on('message', record);
    worker.on('error', reject);
    worker.on('exit', code => code === 0 ? resolve() : reject(Error(input.manager.name + ' worker exited ' + code)));
  });
}

async function matrix(directory, temp) {
  const packages = libraries();
  const archives = readArtifacts(directory, temp);
  const manifests = [];
  for (const [name, row] of archives) {
    row.archive = inspectArchive(row.path);
    const { manifest, missing } = row.archive;
    assert.deepEqual(missing, []);
    assert.equal(manifest.name, name);
    checkDistribution(manifest, packages, version);
    manifests.push(manifest);
  }
  const plan = releasePlan(manifests);
  assert.deepEqual([...plan], [...releasePlan([...packages.values()])]);
  for (const [name, row] of archives) Object.assign(row, { name, ...plan.get(name) });
  const cases = installationCases(plan);
  const report = {
    version, status: 'incomplete',
    archives: Object.fromEntries([...archives].map(([name, row]) => [name, row.archive.integrity])),
    results: {},
  };
  const save = () => writeFileSync(join(directory, 'installations.json'), JSON.stringify(report, null, 2) + '\n');
  save();
  for (const { name } of managers) {
    report.results[name] = { tool: await client(temp, name, ['--version']), cases: [] };
  }
  const outcomes = await Promise.allSettled(managers.map(manager =>
    runManager({ temp, manager, cases, archives }, result => {
      report.results[manager.name].cases.push(result);
      save();
    })));
  const errors = outcomes.filter(x => x.status === 'rejected').map(x => x.reason);
  if (errors.length) throw new AggregateError(errors, 'Installation matrix failed');
  report.status = 'passed';
  checkInstallations(report, version, plan, archives);
  save();
  console.log(cases.length * managers.length, 'isolated installations passed');
}

if (isMainThread) {
  const [option, folder, ...extra] = process.argv.slice(2);
  assert(option === '--artifacts' && folder && !extra.length, 'Expected --artifacts <directory>');
  const temp = mkdtempSync(join(realpathSync.native(tmpdir()), 'publikit-matrix-'));
  try {
    await matrix(resolve(folder), temp);
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
} else {
  const { temp, manager, cases, archives } = workerData;
  for (const item of cases) parentPort.postMessage(await exercise(temp, manager, item, archives));
}
