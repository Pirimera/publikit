import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { registryMetadata } from '../baseline/inventory.mjs';
import { integrity } from '../rehearsal/registry.mjs';
import { releaseTag } from '../versions.mjs';

export const registry = 'https://registry.npmjs.org/';
const stage = '0.0.0-stage';
// 20 minutes at five-second intervals. 2.1.0 needed up to 11.
const polls = 240;

export function tarball(name, version) {
  return registry + name + '/-/' + name.split('/')[1] + '-' + version + '.tgz';
}

const request = (url) => fetch(url, {
  redirect: 'error', signal: AbortSignal.timeout(20000), cache: 'no-store',
});

export async function readPackage(name) {
  assert.match(name, /^@publikit\/[a-z0-9-]+$/);
  const response = await request(registry + name + '?check=' + Date.now());
  assert([200, 404].includes(response.status), name + ' registry HTTP ' + response.status);
  const body = await response.json();
  return { ...registryMetadata(name, response.status, body), body };
}

// Resolves to null while npm has no archive at this address.
async function download(url) {
  const response = await request(url);
  if (response.status === 404) return null;
  assert.equal(response.status, 200, url + ' HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

function checkRecord(row, state) {
  const { name, manifest, before, sha512 } = row;
  const { version } = manifest;
  assert.equal(state.status, 200);
  for (const tag of Object.keys(before ?? {})) {
    const previous = before[tag];
    assert(state.body.versions[previous], name + ' prior version missing for ' + tag);
  }
  assert.equal(state.body.name, name);
  assert.deepEqual(state.tags, { ...before, latest: version }, name + ' unexpected tags');
  const published = state.body.versions[version];
  assert(published && !published.deprecated && !published.private && !published.scripts);
  for (const [key, value] of Object.entries(manifest)) {
    const actual = published[key];
    // npm expands a plain author string to a person object.
    let normalized = value;
    if (key === 'author' && typeof value === 'string' && typeof actual === 'object') normalized = { name: value };
    // npm removes the leading ./ from bin paths when publishing a tarball.
    if (key === 'bin') {
      normalized = Object.fromEntries(Object.entries(value).map(([bin, path]) =>
        [bin, path.startsWith('./') && actual?.[bin] === path.slice(2) ? path.slice(2) : path]));
    }
    assert.deepEqual(actual, normalized, name + ' changed ' + key);
  }
  const url = tarball(name, version);
  assert.equal(published.dist.tarball, url, name + ' unexpected tarball URL');
  assert.equal(published.dist.integrity, sha512, name + ' registry integrity mismatch');
  return url;
}

function checkArchive({ name, sha512 }, bytes) {
  assert(bytes, name + ' archive missing');
  assert.equal(integrity(bytes), sha512, name + ' download mismatch');
}

export async function verifyPublished(row, state, get = download) {
  checkArchive(row, await get(checkRecord(row, state)));
}

function checkBaseline(row, state) {
  assert.equal(state.status, row.before === null ? 404 : 200, row.name + ' record changed');
  assert.deepEqual(state.tags, row.before, row.name + ' baseline changed');
  assert.deepEqual(new Set(state.versions), new Set(row.versions), row.name + ' history changed');
  assert(!state.versions?.includes(row.manifest.version), row.name + ' version already used');
}

async function waitForPublication(row, io) {
  // A successful npm exit can mean HTTP 202. Poll only GET, never replay a PUT.
  // The version and then its archive can each take minutes to appear.
  for (let attempt = 0; attempt <= polls; ++attempt) {
    if (attempt) await (io.sleep ?? delay)(5000);
    const state = await io.read(row.name);
    if (state.body.versions?.[row.manifest.version]) {
      const bytes = await (io.download ?? download)(checkRecord(row, state));
      if (bytes) return checkArchive(row, bytes);
      continue;
    }
    const visible = Object.keys(state.body.versions ?? {});
    if (row.before === null && visible.length === 1 && visible[0] === stage) continue;
    checkBaseline(row, state);
  }
  throw new Error(row.name + ' still pending. Inspect npm before authorizing another attempt.');
}

// Only a contiguous, independently verified prefix can be resumed. Authorization
// covers the whole remainder or its leading packages, so an upload never leaves a gap.
export async function publishWave(previous, selected, io) {
  assert(selected.length);
  for (const row of [...previous, ...selected]) {
    assert.equal(releaseTag(row.manifest.version), 'latest');
    assert.deepEqual(row.manifest.publishConfig, { access: 'public', tag: 'latest' });
  }
  for (const row of previous) await verifyPublished(row, await io.read(row.name), io.download);
  const pending = [];
  for (const row of selected) {
    const state = await io.read(row.name);
    if (state.body.versions?.[row.manifest.version]) {
      assert.equal(pending.length, 0, row.name + ' out of order');
      await verifyPublished(row, state, io.download);
    } else {
      checkBaseline(row, state);
      pending.push(row);
    }
  }
  if (!pending.length) return;
  const batch = await io.authorize(pending);
  assert(batch.length && batch.every((row, i) => row === pending[i]), 'Authorize the leading pending packages');
  for (const row of batch) {
    checkBaseline(row, await io.read(row.name));
    await io.upload(row);
    await waitForPublication(row, io);
    console.log('Verified', row.name, row.manifest.version, row.sha512);
  }
  const rest = pending.slice(batch.length);
  if (rest.length) console.log('Wave incomplete. Still pending', rest.map(row => row.name));
}
