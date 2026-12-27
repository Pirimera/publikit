import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { startRegistry } from './registry.mjs';
import { checkContent, registryReview } from './audit.mjs';
import { registryMetadata } from '../baseline/inventory.mjs';
import { version } from '../pack.mjs';

const path = import.meta.filename;
const bytes = readFileSync(path);
const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
const name = '@publikit/sample';

test('admit only the packaged notice path and still scan its contents', () => {
  const file = 'third-party-notices.txt';
  checkContent([file], 'MIT License');
  for (const extra of ['notes.txt', 'third-party-notices.txt.bak', 'third-party-noticesXtxt']) {
    assert.throws(() => checkContent([extra], ''));
  }
  assert.throws(() => checkContent([file], 'src/shell/views'));
});

test('keep invisible registry state unknown and detect a removed candidate', () => {
  const metadata = registryMetadata(name, 404, { error: 'Not found' });
  assert.equal(metadata.candidateTaken, null);
  const absent = registryReview(metadata, false);
  for (const field of ['versions', 'maintainers', 'unpublished', 'before', 'planned', 'rollback']) {
    assert.equal(absent[field], null);
  }
  const removed = registryMetadata(name, 404, { name, time: { unpublished: { versions: [version] } } });
  assert.equal(removed.candidateTaken, true);
  assert.deepEqual(removed.versions, [version]);
  assert.equal(removed.unpublished, true);
  assert.equal(registryReview(removed, false).rollback, null);
  const partial = registryMetadata(name, 200, { name, versions: {} });
  assert.equal(registryReview(partial, false).rollback, null);
  assert.equal(registryMetadata(name, 200, { name, time: { [version]: '2026-01-01' } }).candidateTaken, true);
});

test('record public names and prior tags without changing latest or exposing contact details', () => {
  const tags = { latest: '1.0.2', beta: '0.1.0-beta.0' };
  const row = registryMetadata(name, 200, {
    name, 'dist-tags': tags, versions: { '1.0.2': {} }, maintainers: [{ name: 'owner', email: 'private' }],
  });
  const review = registryReview(row, false);
  assert.deepEqual(review.maintainers, ['owner']);
  assert.deepEqual(review.before, tags);
  assert.deepEqual(review.planned, { latest: tags.latest, beta: version });
  assert.deepEqual(review.rollback, { restoreBeta: tags.beta });
  assert.deepEqual(registryReview({ ...row, tags: {} }, false).rollback, { removeBeta: true });
  assert.equal(registryReview(row, true).planned, null);
});

function rows(requires = [], hash = integrity) {
  return new Map([[name, { name, path, requires, archive: { manifest: { name, version }, integrity: hash } }]]);
}

test('registry only reads listed archives in order and never proxies missing packages', async () => {
  const server = await startRegistry(rows());
  try {
    const pkg = server.url + encodeURIComponent(name);
    const data = await (await fetch(pkg)).json();
    assert.deepEqual(Object.keys(data.versions), [version]);
    const { dist } = data.versions[version];
    assert.equal(dist.integrity, integrity);
    assert(dist.tarball.startsWith(server.url));
    assert.equal((await fetch(dist.tarball, { method: 'HEAD' })).status, 200);
    assert.equal(server.downloads.size, 0);
    assert.deepEqual(Buffer.from(await (await fetch(dist.tarball)).arrayBuffer()), bytes);
    assert.deepEqual([...server.downloads], [name]);
    for (const key of ['@publikit/missing', 'react', '%2E%2E%2Fpackage.json']) {
      assert.equal((await fetch(server.url + key)).status, 404);
    }
    assert.equal((await fetch(pkg, { method: 'PUT' })).status, 405);
    assert.deepEqual(server.rejected, ['@publikit/missing', 'PUT']);
  } finally {
    server.close();
  }
});

test('a first publish can query its missing metadata but cannot download, write or probe another package', async () => {
  await assert.rejects(startRegistry(rows(), { unpublished: [name] }), /both installed and unpublished/);
  await assert.rejects(startRegistry(new Map(), { unpublished: [name + '/-/file.tgz'] }), assert.AssertionError);
  const server = await startRegistry(new Map(), { unpublished: [name] });
  try {
    const pkg = server.url + encodeURIComponent(name);
    for (const method of ['GET', 'HEAD']) assert.equal((await fetch(pkg, { method })).status, 404);
    assert.deepEqual(server.rejected, []);
    assert.equal((await fetch(pkg + '/-/file.tgz')).status, 404);
    assert.equal((await fetch(pkg + '-other')).status, 404);
    assert.equal((await fetch(pkg, { method: 'PUT' })).status, 405);
    assert.deepEqual(server.rejected, [name + '/-/file.tgz', name + '-other', 'PUT']);
    assert.equal(server.downloads.size, 0);
  } finally {
    server.close();
  }
});

test('refuses unordered or tampered archives', async () => {
  await assert.rejects(startRegistry(rows(['@publikit/other'])), /before/);
  await assert.rejects(startRegistry(rows([], 'sha512-wrong')), assert.AssertionError);
});

test('rejects fixtures, source maps, internal hosts, headers and app references', () => {
  for (const file of [
    'dist/test.js.map',
    'dist/fixtures/customer.json',
    'dist/../private',
    'src/index.ts',
    'docs/ARCHITECTURE.md',
  ])
    assert.throws(() => checkContent([file], ''));
  for (const text of [
    'https://example.supabase.co',
    '"X-Workspace-Id": "private"',
    '//# sourceMappingURL=a',
    '@/services/data',
    'src/shell/views',
    'data-pho-key',
    'src/styles/index.css',
  ])
    assert.throws(() => checkContent(['dist/index.js'], text));
  const key = 'data-pho-${kebabCase(attrName)}';
  checkContent(['dist/lib/attrSerialization.js'], key);
  assert.throws(() => checkContent(['README.md'], key));
});
