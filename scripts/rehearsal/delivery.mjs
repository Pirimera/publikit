import assert from 'node:assert/strict';
import { integrity } from './registry.mjs';
import { needsWithdrawal, releaseTag } from '../versions.mjs';

async function verify(registry, row, metadata, restored = false) {
  const { name, manifest, sha512, before } = row;
  assert.equal(metadata?.name, name);
  const current = metadata.versions[manifest.version];
  assert(current, name + ' version missing');
  const { dist, ...published } = current;
  const firstWithdrawn = restored && needsWithdrawal(before, manifest.version);
  if (firstWithdrawn) {
    assert(published.deprecated, name + ' missing withdrawal notice');
    delete published.deprecated;
  }
  assert.deepEqual(published, manifest, name + ' manifest changed');
  assert.equal(dist.integrity, sha512, name + ' registry integrity mismatch');
  assert.equal(integrity(await registry.download(name, dist.tarball)), sha512, name + ' download mismatch');
  const tag = releaseTag(manifest.version);
  const keepLatest = firstWithdrawn && tag === 'latest' && !before?.latest;
  const tags = restored && !keepLatest ? { ...before } : { ...before, [tag]: manifest.version };
  assert.deepEqual(metadata['dist-tags'], tags, name + ' unexpected registry tags');
}

function checkConsumer(receipt, expected, message) {
  for (const field of ['passed', 'cli', 'skill', 'schema']) assert.equal(receipt?.[field], true, message);
  assert.equal(receipt.manager, 'npm', message);
  assert.equal(receipt.installed, expected.size, message);
  assert.deepEqual(receipt.archives, Object.fromEntries(expected), message);
}

// Each invocation starts from registry state. A lost response is not permission
// to send the same package again. No mutable cursor survives an interruption.
export async function deliver(registry, rows, wave, evidence, smoke) {
  const ordered = [...rows.values()];
  const selected = ordered.filter((row) => row.wave === wave);
  assert(selected.length, 'Unknown wave');
  const previous = ordered.slice(0, ordered.indexOf(selected[0]));
  const required = Object.groupBy(previous, (row) => row.wave);
  assert.deepEqual(evidence.map((proof) => proof.wave), Object.keys(required), 'Missing consumer evidence or duplicate wave');
  const expected = new Map();
  for (const proof of evidence) {
    for (const row of required[proof.wave]) expected.set(row.name, row.sha512);
    checkConsumer(proof, expected, 'Missing consumer evidence for ' + proof.wave);
  }
  const available = new Map();
  const resumed = [];
  for (const row of previous) {
    const { name, manifest, requires } = row;
    await verify(registry, row, await registry.read(name));
    available.set(name, { name, requires, archive: { manifest, integrity: row.sha512 } });
  }
  for (const row of selected) {
    const { name, manifest, before, requires } = row;
    assert(requires.every((dep) => available.has(dep)), name + ' missing dependency');
    const state = await registry.read(name);
    if (state?.versions[manifest.version]) {
      await verify(registry, row, state);
      resumed.push(name);
    } else {
      if (before === null) assert.equal(state, null, name + ' unexpected prior record');
      else {
        assert.equal(state?.name, name, name + ' missing prior record');
        assert.deepEqual(state['dist-tags'], before, name + ' baseline changed');
      }
      await registry.upload(row);
      await verify(registry, row, await registry.read(name));
    }
    expected.set(name, row.sha512);
    available.set(name, { name, requires, archive: { manifest, integrity: row.sha512 } });
  }
  const consumer = await smoke(available, registry);
  checkConsumer(consumer, expected, 'Consumer failed for ' + wave);
  return { ...consumer, wave, resumed };
}

export async function rollback(registry, rows) {
  const changes = [];
  for (const row of [...rows.values()].reverse()) {
    const { name, before, manifest } = row;
    const state = await registry.read(name);
    if (!state?.versions[manifest.version]) continue;
    if (state['dist-tags'][releaseTag(manifest.version)] === manifest.version &&
      !state.versions[manifest.version].deprecated) {
      await verify(registry, row, state);
      await registry.restore(name);
    }
    const after = await registry.read(name);
    await verify(registry, row, after, true);
    changes.push({ name, before, restored: after['dist-tags'], withdrawn: needsWithdrawal(before, manifest.version) });
  }
  return changes;
}
