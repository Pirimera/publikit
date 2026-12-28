import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { json, repo } from './workspace.mjs';
import { inspectCandidate } from './review-release.mjs';
import { checkInstalledTools } from './candidate/consumer.mjs';
import { install } from './candidate/install.mjs';
import { startRehearsal, integrity } from './rehearsal/registry.mjs';
import { deliver, rollback } from './rehearsal/delivery.mjs';

function loadRows(directory, digest) {
  const summary = inspectCandidate(directory);
  const text = readFileSync(join(directory, summary.maintenance ? 'maintenance.json' : 'review.json'), 'utf8');
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.equal(createHash('sha256').update(text).digest('hex'), digest, 'Review digest changed');
  assert.equal(JSON.stringify(summary, null, 2) + '\n', text, 'Reviewed bytes or metadata changed');
  const report = json(join(directory, 'report.json'));
  // Simulate an existing beta, a stable-only package and a brand new name.
  // A real registry 404 is never used to infer any of these states.
  const history = [
    { latest: '1.0.0', beta: '1.1.0-beta.0' }, { latest: '1.0.0' }, null,
    { latest: '1.1.0-beta.0', beta: '1.1.0-beta.0' },
  ];
  return new Map(summary.packages.map((item, i) => {
    const bytes = readFileSync(join(directory, item.file));
    assert.equal(integrity(bytes), item.sha512);
    const { manifest, requires } = report.packages[i];
    return [item.name, { ...item, bytes, manifest, requires, before: history[i % history.length] }];
  }));
}

async function smoke(available, registry) {
  const temp = mkdtempSync(join(tmpdir(), 'publikit-wave-'));
  const dir = join(temp, 'consumer');
  try {
    registry.downloaded.clear();
    await install(dir, 'npm', available, false, { registry });
    const info = checkInstalledTools(dir, available);
    return { passed: true, manager: 'npm', installed: info.packages.length, cli: true, skill: true, schema: true,
      archives: Object.fromEntries(registry.downloaded) };
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
}

export async function rehearse(directory, digest) {
  const rows = loadRows(directory, digest);
  const waves = Object.groupBy([...rows.values()], (row) => row.wave);
  const faults = new Map([[waves.A[2].name, 'before'], [waves.B[2].name, 'after']]);
  const root = join(repo, 'test-results/release-rehearsal');
  mkdirSync(root, { recursive: true });
  const file = join(mkdtempSync(join(root, 'run-')), 'report.json');
  const report = { localOnly: true, published: false, digest, status: 'incomplete', interruptions: [], waves: [] };
  const save = () => writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
  console.log('Local rehearsal evidence', file);
  save();
  const registry = await startRehearsal(rows, faults);
  try {
    for (const [wave, members] of Object.entries(waves)) {
      const resume = () => deliver(registry, rows, wave, json(file).waves, smoke);
      const interrupted = members.find((row) => faults.has(row.name));
      if (interrupted) {
        const { name, manifest } = interrupted;
        const when = faults.get(name);
        await assert.rejects(resume(), (error) =>
          error instanceof TypeError && ['UND_ERR_SOCKET', 'ECONNRESET'].includes(error.cause?.code));
        assert.equal(registry.attempts.at(-1), name, 'Wave did not stop on interruption');
        const recorded = Boolean((await registry.read(name))?.versions[manifest.version]);
        assert.equal(recorded, when === 'after');
        report.interruptions.push({ wave, name, when, recorded });
        save();
      }
      const result = await resume();
      report.waves.push(result);
      save();
      console.log('Wave', wave, 'verified', result.installed, 'packages');
    }
    const expected = [...rows.keys()].flatMap((name) => faults.get(name) === 'before' ? [name, name] : [name]);
    assert.deepEqual(registry.attempts, expected, 'Unexpected retry or publication order');
    report.attempts = registry.attempts;
    report.rollback = await rollback(registry, rows);
    assert.equal(report.rollback.length, rows.size);
    report.status = 'passed';
    console.log('Verified rollback and retained', rows.size, 'immutable archives');
  } finally {
    registry.close();
    save();
  }
}

if (import.meta.main) {
  const [directory, digest] = process.argv.slice(2);
  assert(directory && digest, 'Expected a candidate directory and review SHA-256');
  await rehearse(resolve(directory), digest);
}
