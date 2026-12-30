import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { libraries, repo } from '../workspace.mjs';
import { checkApproval } from '../review-release.mjs';
import { checkBump, compare, checkCatalog } from './api.mjs';
import { envelope } from './cli.mjs';
import { stable, checkHistory, requireRelease } from './stable.mjs';

const name = '@publikit/ui';
const version = stable.version;
const state = { status: 200, before: { latest: version }, versions: [version], unpublished: false };

test('only the complete pinned stable version can be rehearsed after publication', () => {
  assert.deepEqual([...Object.keys(stable.integrity), ...stable.unreleased].sort(), [...libraries().keys()].sort());
  for (const value of Object.values(stable.integrity)) assert.match(value, /^sha512-[A-Za-z0-9+/]{86}==$/);
  checkHistory(name, version, state, true);
  for (const patch of [{ status: 404 }, { before: { latest: '0.1.0' } }, { versions: [] }, { unpublished: true }]) {
    assert.throws(() => checkHistory(name, version, { ...state, ...patch }, true));
  }
  assert.throws(() => checkHistory(name, '9.9.9', state, true));
  assert.throws(() => checkHistory(name, version, state, false), /already used/);
  checkHistory(name, '9.9.9', state, false);
});

test('a package added since the baseline must be absent from npm until its first release', () => {
  const missing = { status: 404, before: null, versions: [], unpublished: false };
  for (const added of stable.unreleased) {
    checkHistory(added, version, missing, true);
    assert.throws(() => checkHistory(added, version, state, true), /already on npm/);
    assert.throws(() => checkHistory(added, '9.9.9', missing, true));
    checkHistory(added, '9.9.9', missing, false);
  }
  assert.throws(() => checkHistory('@publikit/unknown', version, missing, true));
});

test('maintenance reports are rejected before any approval or registry lookup', async () => {
  const report = { maintenance: true };
  assert.throws(() => requireRelease(report), /cannot be approved/);
  await assert.rejects(checkApproval(report, {}, ''), /cannot be approved/);
});

test('catalog schema one permits extra fields and rejects malformed existing fields', () => {
  const component = { id: name + '#Button', name: 'Button', props: [{ name: 'value', type: 'string', required: false }] };
  const catalog = { name, version, schemaVersion: 1, exports: {}, dependencies: {}, peers: {},
    examples: [], styles: [], components: [component], extra: 'allowed' };
  checkCatalog(catalog, name, version);
  for (const patch of [{ version: 'wrong' }, { schemaVersion: 2 }, { name: 'other' },
    { components: [component, component] }, { components: [{ ...component, props: [{ name: 'value' }] }] },
    { examples: [{ recipe: true, files: [] }] }]) {
    assert.throws(() => checkCatalog({ ...catalog, ...patch }, name, version));
  }
});

test('CLI schema one keeps success, failure and exit status aligned', () => {
  const success = { ok: true, schemaVersion: 1, extra: true };
  const failure = { ok: false, schemaVersion: 1, error: { code: 'E', message: 'Error', file: 'a' } };
  envelope(0, success);
  envelope(1, failure);
  assert.throws(() => envelope(1, success));
  assert.throws(() => envelope(0, { ...success, schemaVersion: 2 }));
  assert.throws(() => envelope(1, { ...failure, error: {} }));
});

test('API changes distinguish new components from breaking existing callers', () => {
  const original = new Map([['component A', {}], ['prop A.size', { required: false, type: 'number' }],
    ['entry pkg/css', []], ['declaration A', 'type A = number'], ['export B', 'value']]);
  assert.deepEqual(compare(original, structuredClone(original)), []);
  const current = new Map([['component A', {}], ['prop A.size', { required: true, type: 'number' }],
    ['prop A.key', { required: true }], ['component C', {}], ['prop C.key', { required: true }],
    ['declaration A', 'type A = string'], ['export B', 'type']]);
  const changes = Object.fromEntries(compare(original, current).map(row => [row.key, row.impact]));
  assert.deepEqual(changes, {
    'entry pkg/css': 'breaking', 'declaration A': 'review', 'export B': 'breaking',
    'prop A.key': 'breaking', 'prop A.size': 'breaking', 'component C': 'addition', 'prop C.key': 'addition',
  });
});

test('a required peer breaks an existing package and not one that is new', () => {
  const required = { range: '>=19', required: true };
  const before = new Map([['entry @publikit/ui/styles.css', []]]);
  const after = new Map([...before, ['peer @publikit/ui react', required], ['entry @publikit/ui-next', []],
    ['peer @publikit/ui-next react', required]]);
  const changes = Object.fromEntries(compare(before, after).map(row => [row.key, row.impact]));
  assert.equal(changes['peer @publikit/ui react'], 'breaking');
  assert.equal(changes['peer @publikit/ui-next react'], 'review');
});

test('the required workflows replay recorded streams and compare archives before review', () => {
  const read = file => readFileSync(join(repo, file), 'utf8');
  const release = read('.github/workflows/release-check.yml');
  assert.match(read('.github/workflows/ci.yml'), /bun run eval:generative/);
  assert.match(release, /fetch-depth: 0/);
  const step = release.indexOf('bun run test:compatibility --artifacts "$CANDIDATE"');
  assert(step > 0 && step < release.indexOf('review-release.mjs prepare'));
  assert.match(release, /env.MAINTENANCE != 'true'/);
  assert.match(release, /api-diff\.json/);
  const guide = read('docs/migration.md');
  for (const term of ['@publikit/base', '@publikit/ui/styles.css', 'ESM', '--primary', '--radius']) {
    assert(guide.includes(term), term);
  }
});

test('features need a minor bump and removals need a major, including prereleases', () => {
  const check = (v, impact) => checkBump('2.1.3', v, [{ impact }]);
  check('2.1.4', 'review');
  check('2.1.3', 'addition');
  check('2.2.0-beta.0', 'addition');
  check('3.0.0', 'breaking');
  assert.throws(() => check('2.1.4', 'addition'), /minor/);
  assert.throws(() => check('2.2.0-beta.1', 'breaking'), /major/);
  assert.throws(() => check('2.1.3-beta.1', 'review'), /advance/);
  assert.throws(() => check('2.0.5', 'review'), /advance/);
});
