import assert from 'node:assert/strict';
import test from 'node:test';
import { deliver, rollback } from './delivery.mjs';
import { integrity, startRehearsal } from './registry.mjs';

const version = '2.0.0-beta.0';
const [one, two, three, four] = ['one', 'two', 'three', 'four'].map((name) => '@publikit/' + name);
const smoke = (available) => ({
  passed: true, manager: 'npm', installed: available.size, cli: true, skill: true, schema: true,
  archives: Object.fromEntries([...available].map(([name, row]) => [name, row.archive.integrity])),
});

async function fixture(t, fault, release = version, initial) {
  const data = [
    [one, 'A', [], initial ?? { latest: '1.0.0', beta: '1.2.0-beta.1', next: '1.1.0' }],
    [two, 'A', [one], { latest: '1.0.0' }],
    [three, 'A', [two], null],
    [four, 'B', [one], null],
  ];
  const rows = new Map(data.map(([name, wave, requires, before], i) => {
    const bytes = Buffer.from(name);
    return [name, { name, wave, before, bytes, sha512: integrity(bytes), file: i + '.tgz',
      manifest: { name, version: release, private: true }, requires }];
  }));
  const server = await startRehearsal(rows, fault ? new Map([[two, fault]]) : undefined);
  t.after(() => server.close());
  return { rows, server };
}

for (const fault of ['before', 'after']) {
  test('reconcile a disconnected upload ' + fault + ' storage before resuming', async (t) => {
    const { rows, server } = await fixture(t, fault);
    const attempt = () => deliver(server, rows, 'A', [], smoke);
    await assert.rejects(attempt(), { name: 'TypeError' });
    assert.deepEqual(server.attempts, [one, two]);
    assert.equal(await server.read(three), null);
    assert.equal(Boolean((await server.read(two)).versions[version]), fault === 'after');
    const proof = await attempt();
    assert.deepEqual(proof.resumed, fault === 'after' ? [one, two] : [one]);
    assert.deepEqual(server.attempts, fault === 'after' ? [one, two, three] : [one, two, two, three]);
    assert.deepEqual((await attempt()).resumed, [one, two, three]);
    assert.equal(server.attempts.filter((name) => name === three).length, 1);
  });
}

test('failed consumers stop the next wave and a retry verifies previous receipts', async (t) => {
  const { rows, server } = await fixture(t);
  const next = (proof) => deliver(server, rows, 'B', proof, smoke);
  await assert.rejects(deliver(server, rows, 'A', [], () => ({ passed: false })), /Consumer failed/);
  await assert.rejects(next([]), /Missing consumer/);
  const proof = await deliver(server, rows, 'A', [], smoke);
  await assert.rejects(next([{ ...proof, passed: false }]), /Missing consumer/);
  await assert.rejects(next([{ ...proof, archives: { ...proof.archives, [three]: 'wrong' } }]), /Missing consumer/);
  assert.deepEqual(server.attempts, [one, two, three]);
  assert.equal((await next([proof])).installed, 4);
  assert.deepEqual(server.attempts, [one, two, three, four]);
});

test('reject incomplete or contradictory consumer receipts at creation and before the next upload', async (t) => {
  const { rows, server } = await fixture(t);
  const first = await deliver(server, rows, 'A', [], smoke);
  const next = (proof) => deliver(server, rows, 'B', proof, smoke);
  const bad = [
    { ...first, installed: 0, cli: false, skill: false, schema: false },
    { ...first, installed: 4 }, { ...first, manager: undefined },
    { ...first, archives: undefined }, { ...first, archives: { ...first.archives, [four]: 'extra' } },
    { ...first, archives: { ...first.archives, [one]: 'changed' } },
  ];
  for (const field of ['passed', 'cli', 'skill', 'schema']) {
    for (const value of [undefined, false, 1, 'true']) bad.push({ ...first, [field]: value });
  }
  const missing = structuredClone(first);
  delete missing.archives[three];
  bad.push(missing);
  for (const receipt of bad) {
    await assert.rejects(next([receipt]));
    await assert.rejects(deliver(server, rows, 'A', [], () => receipt));
  }
  await assert.rejects(next([first, first]));
  await assert.rejects(next([{ ...first, wave: 'B' }]));
  assert.deepEqual(server.attempts, [one, two, three]);
  assert.equal(await server.read(four), null);
});

test('wave C requires ordered receipts covering each cumulative installation', async (t) => {
  const { rows, server } = await fixture(t);
  rows.get(three).wave = 'B';
  rows.get(four).wave = 'C';
  const a = await deliver(server, rows, 'A', [], smoke);
  const b = await deliver(server, rows, 'B', [a], smoke);
  const next = (proofs) => deliver(server, rows, 'C', proofs, smoke);
  for (const proofs of [
    [b], [b, a], [a, a], [a, { ...b, installed: 1 }],
    [a, { ...b, archives: { [three]: b.archives[three] } }],
    [{ ...a, skill: false }, b],
  ]) await assert.rejects(next(proofs), /Missing consumer/);
  assert.deepEqual(server.attempts, [one, two, three]);
  assert.equal((await next([a, b])).installed, 4);
});

test('stable delivery moves latest, preserves beta and withdraws first releases without deleting latest', async (t) => {
  const stable = '2.0.0';
  const { rows, server } = await fixture(t, undefined, stable);
  await deliver(server, rows, 'A', [], smoke);
  assert.deepEqual((await server.read(one))['dist-tags'], { ...rows.get(one).before, latest: stable });
  assert.deepEqual((await server.read(three))['dist-tags'], { latest: stable });
  const result = await rollback(server, rows);
  assert.deepEqual((await server.read(one))['dist-tags'], rows.get(one).before);
  assert.deepEqual((await server.read(two))['dist-tags'], rows.get(two).before);
  const first = await server.read(three);
  assert.deepEqual(first['dist-tags'], { latest: stable });
  assert(first.versions[stable].deprecated);
  assert.deepEqual(await rollback(server, rows), result);
});

test('rollback after a partial wave restores only the packages that reached storage', async (t) => {
  const { rows, server } = await fixture(t, 'after');
  await assert.rejects(deliver(server, rows, 'A', [], smoke), { name: 'TypeError' });
  const changes = await rollback(server, rows);
  assert.deepEqual(changes.map((change) => change.name), [two, one]);
  assert.equal(await server.read(three), null);
  assert.deepEqual(server.attempts, [one, two]);
});

test('refuse a disappeared baseline or new tag before sending the first byte', async (t) => {
  const { rows, server } = await fixture(t);
  const original = await server.read(one);
  original['dist-tags'].beta = '1.2.0-beta.2';
  for (const record of [null, original]) {
    await assert.rejects(deliver({ ...server, read: () => record }, rows, 'A', [], smoke), /prior record|baseline changed/);
  }
  assert.deepEqual(server.attempts, []);
});

test('restore prior tags in reverse, keep immutable versions and mark first releases withdrawn', async (t) => {
  const { rows, server } = await fixture(t);
  await deliver(server, rows, 'A', [], smoke);
  const results = await rollback(server, rows);
  assert.deepEqual(results.map((r) => r.name), [three, two, one]);
  assert.deepEqual(await rollback(server, rows), results);
  assert.deepEqual((await server.read(one))['dist-tags'], rows.get(one).before);
  assert.deepEqual((await server.read(two))['dist-tags'], { latest: '1.0.0' });
  assert.deepEqual((await server.read(three))['dist-tags'], {});
  assert((await server.read(three)).versions[version].deprecated);
  assert.equal(await server.read(four), null);
  await assert.rejects(server.upload(rows.get(one)), /409/);
  await assert.rejects(deliver(server, rows, 'A', [], smoke), /unexpected registry tags/);
});

test('stop on conflicting tags, metadata, archive contents or registry outage', async (t) => {
  const { rows, server } = await fixture(t);
  const first = rows.get(one);
  await assert.rejects(server.upload({ ...first, bytes: Buffer.from('bad') }), /422/);
  assert.equal((await server.read(one)).versions[version], undefined);
  await server.upload(first);
  const use = (overrides) => deliver({ ...server, ...overrides }, rows, 'A', [], smoke);
  for (const change of [
    (state) => { state['dist-tags'].latest = version; },
    (state) => { state.versions[version].private = false; },
    (state) => { state.versions[version].dist.integrity = 'other'; },
    (state) => { state.versions[version].dist.tarball = 'https://example.invalid/'; },
  ]) {
    const state = await server.read(one);
    change(state);
    await assert.rejects(use({ read: () => state }), assert.AssertionError);
    await assert.rejects(rollback({ ...server, read: (name) => name === one ? state : server.read(name) }, rows));
  }
  await assert.rejects(use({ download: () => Buffer.from('bad') }), /download mismatch/);
  await assert.rejects(use({ read: () => { throw new Error('offline'); } }), /offline/);
  assert.deepEqual(server.attempts, [one, one]);
});

test('rehearsal endpoint is local, refuses unsolicited writes and cannot proxy', async (t) => {
  const { server } = await fixture(t);
  assert.match(server.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
  for (const method of ['PUT', 'PATCH', 'DELETE']) {
    assert.equal((await fetch(server.url + one, { method })).status, 403);
  }
  assert.equal((await fetch(server.url + 'react')).status, 404);
  assert.deepEqual(server.attempts, []);
});

test('partial stable rollback retains beta, restores prior latest and withdraws the failed stable', async (t) => {
  const initial = { latest: version, beta: version };
  const { rows, server } = await fixture(t, 'before', '2.0.0', initial);
  await assert.rejects(deliver(server, rows, 'A', [], smoke), { name: 'TypeError' });
  const changes = await rollback(server, rows);
  assert.deepEqual(changes, [{ name: one, before: initial, restored: initial, withdrawn: true }]);
  const record = await server.read(one);
  assert(record.versions['2.0.0'].deprecated);
  assert(!record.versions[version].deprecated);
  assert.deepEqual(await rollback(server, rows), changes);
});
