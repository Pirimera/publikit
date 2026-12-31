import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { registryMetadata } from '../baseline/inventory.mjs';
import { registryReview } from '../candidate/audit.mjs';
import { integrity } from '../rehearsal/registry.mjs';
import { checkEnvironment, checkPublisher, verification } from './publish.mjs';
import { checkLock } from './consumers.mjs';
import { publishWave, tarball } from './registry.mjs';

const beta = '2.0.0-beta.0';
const version = '2.0.0';
const tags = { beta, latest: beta };
const bytes = Buffer.from('reviewed archive');
const sha512 = integrity(bytes);
const row = (name, before = null) => ({
  name, before, versions: before ? [beta] : null, sha512,
  manifest: { name, version, author: 'Pirimera', publishConfig: { access: 'public', tag: 'latest' } },
});
const a = row('@publikit/utils', tags);
const b = row('@publikit/hooks');
const c = row('@publikit/ui');
const state = (name, body) => ({ ...registryMetadata(name, body ? 200 : 404, body ?? {}), body: body ?? {} });
function published({ name, before, manifest }) {
  return state(name, { name, 'dist-tags': { ...before, latest: version }, versions: {
    ...(before ? { [beta]: { name, version: beta } } : {}),
    [version]: { ...manifest, author: { name: 'Pirimera' }, dist: { integrity: sha512, tarball: tarball(name, version) } },
  } });
}

function fixture() {
  const records = new Map([[a.name, state(a.name, {
    name: a.name, 'dist-tags': { ...tags }, versions: { [beta]: {} },
  })]]);
  const attempts = [];
  const io = {
    authorize: pending => pending, sleep: () => {}, download: () => bytes,
    read: name => records.get(name) ?? state(name),
    upload(item) {
      attempts.push(item.name);
      records.set(item.name, published(item));
    },
  };
  return { io, attempts, records };
}

test('a 202 followed by stale reads and stage waits for downloaded bytes before the next upload', async () => {
  const { io, attempts, records } = fixture();
  const events = [];
  const pending = [state(b.name), state(b.name, {
    name: b.name, versions: { '0.0.0-stage': {} }, 'dist-tags': { latest: '0.0.0-stage' },
  })];
  const { upload, read } = io;
  io.upload = item => { events.push(item.name); upload(item); };
  io.read = name => name === b.name && attempts.includes(name) && pending.length ? pending.shift() : read(name);
  io.sleep = () => events.push('wait');
  io.download = () => { events.push('download'); return bytes; };
  await publishWave([], [a, b, c], io);
  assert.deepEqual(events, [a.name, 'download', b.name, 'wait', 'wait', 'download', c.name, 'download']);
  assert.deepEqual(records.get(a.name).tags, { latest: version, beta });
  const plan = registryReview({ tags, status: 200 }, false, version);
  assert.deepEqual(plan.rollback, { restore: 'latest', version: beta, withdraw: version });
});

test('an archive that trails its version holds the next upload without a second attempt', async t => {
  const { io, attempts, records } = fixture();
  const responses = [404, 404, 200];
  const waits = [];
  const fetched = [];
  t.mock.method(globalThis, 'fetch', url => {
    fetched.push(url);
    return new Response(bytes, { status: responses.shift() ?? 200 });
  });
  const live = { ...io, download: undefined, sleep: ms => waits.push(ms) };
  await publishWave([], [a, b], live);
  assert.deepEqual(attempts, [a.name, b.name]);
  assert.deepEqual(waits, [5000, 5000]);
  assert.deepEqual(fetched, [a, a, a, b].map(({ name }) => tarball(name, version)));

  // Only a missing archive is worth waiting for.
  records.delete(b.name);
  responses.push(200, 503);
  await assert.rejects(publishWave([], [a, b], live), /HTTP 503/);
  assert.equal(waits.length, 2);
});

test('an archive that never appears stops the wave and cannot be resumed until it does', async () => {
  const { io, attempts } = fixture();
  let waited = 0;
  const missing = { ...io, download: () => null, sleep: ms => { waited += ms; } };
  await assert.rejects(publishWave([], [a, b], missing), /utils still pending/);
  assert.equal(waited, 20 * 60 * 1000);
  await assert.rejects(publishWave([], [a, b], missing), /utils archive missing/);
  await assert.rejects(publishWave([a], [b], missing), /utils archive missing/);
  assert.deepEqual(attempts, [a.name]);

  // Drift that shows up while the archive is missing ends the wait at once.
  waited = 0;
  const drift = fixture();
  await assert.rejects(publishWave([], [a, b], { ...drift.io, download: () => null, sleep: () => {
    ++waited;
    drift.records.get(a.name).tags.next = version;
  } }), /unexpected tags/);
  assert.equal(waited, 1);
  assert.deepEqual(drift.attempts, [a.name]);
});

test('a lost response stops the wave and resume validates every stored archive', async () => {
  const { io, attempts } = fixture();
  const { upload } = io;
  io.upload = item => { upload(item); throw new Error('disconnected'); };
  await assert.rejects(publishWave([], [a, b], io), /disconnected/);
  assert.deepEqual(attempts, [a.name]);
  io.upload = upload;
  await assert.rejects(publishWave([], [a, b], { ...io, download: () => Buffer.from('bad') }), /download mismatch/);
  await publishWave([], [a, b], io);
  await publishWave([], [a, b], io);
  assert.deepEqual(attempts, [a.name, b.name]);
});

test('stalled or already staged packages never trigger an automatic upload retry', async () => {
  const { io, attempts, records } = fixture();
  io.upload = item => {
    attempts.push(item.name);
    records.set(item.name, state(item.name, { name: item.name, versions: { '0.0.0-stage': {} } }));
  };
  await assert.rejects(publishWave([], [b, c], io), /pending/);
  await assert.rejects(publishWave([], [b, c], io), /changed/);
  assert.deepEqual(attempts, [b.name]);
});

test('any drift after upload blocks the next request and invalidates earlier waves', async () => {
  for (const mutate of [
    record => { delete record.tags.beta; },
    record => { delete record.body.versions[beta]; },
    record => { record.tags.latest = beta; },
    record => { record.tags.next = version; },
    (_, pkg) => { pkg.dist.integrity = 'bad'; },
    (_, pkg) => { pkg.dist.tarball = 'https://example.org/other'; },
    (_, pkg) => { pkg.author.name = 'other'; },
    (_, pkg) => { pkg.version = beta; },
    (_, pkg) => { pkg.deprecated = 'withdrawn'; },
  ]) {
    const { io, attempts, records } = fixture();
    const { upload } = io;
    io.upload = item => {
      upload(item);
      const record = records.get(item.name);
      mutate(record, record.body.versions[version]);
    };
    await assert.rejects(publishWave([], [a, b], io));
    await assert.rejects(publishWave([a], [b], io));
    assert.deepEqual(attempts, [a.name]);
  }
});

test('preflight blocks a missing prior wave, changed history, wrong channel and gaps before any writes', async () => {
  const { io, records, attempts } = fixture();
  await assert.rejects(publishWave([a], [b], io));
  const wrong = structuredClone(b);
  wrong.manifest.publishConfig.tag = 'beta';
  await assert.rejects(publishWave([], [a, wrong], io));
  records.set(b.name, published(b));
  await assert.rejects(publishWave([], [a, b], io), /out of order/);
  records.set(b.name, state(b.name));
  records.get(b.name).versions = [version];
  await assert.rejects(publishWave([], [a, b], io), /history changed/);
  assert.deepEqual(attempts, []);
});

test('clean npm consumers must install the exact reviewed set, source and bytes', () => {
  const lock = { packages: { ['node_modules/' + a.name]: {
    version, resolved: tarball(a.name, version), integrity: sha512,
  } } };
  checkLock(lock, [a]);
  assert.throws(() => checkLock(lock, [a, b]));
  for (const field of ['integrity', 'version', 'resolved']) {
    const changed = structuredClone(lock);
    changed.packages['node_modules/' + a.name][field] = 'wrong';
    assert.throws(() => checkLock(changed, [a]));
  }
});

test('bind the complete verification run to main, reviewed digest and candidate', () => {
  const commit = 'a'.repeat(40);
  const digest = 'b'.repeat(64);
  const run = { head_sha: commit, head_repository: { full_name: 'Pirimera/publikit' }, head_branch: 'main',
    status: 'completed', conclusion: 'success', path: '.github/workflows/release.yml',
    event: 'workflow_dispatch', display_title: 'Review A ' + digest + ' 42' };
  assert.deepEqual(verification(run, commit), { wave: 'A', digest, candidateId: '42' });
  for (const key of Object.keys(run)) assert.throws(() => verification({ ...run, [key]: 'other' }, commit));
});

test('only confirmed packages on hosted runners are eligible for trusted publication', () => {
  const env = {
    GITHUB_WORKFLOW_REF: 'Pirimera/publikit/.github/workflows/publish.yml@refs/heads/main',
    GITHUB_EVENT_NAME: 'workflow_dispatch', RUNNER_ENVIRONMENT: 'github-hosted',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'fixture', ACTIONS_ID_TOKEN_REQUEST_URL: 'fixture',
    NPM_TRUSTED_PACKAGES: a.name, CI: 'true',
  };
  checkPublisher([a], 'oidc', env);
  assert.throws(() => checkPublisher([a, b], 'oidc', { ...env, NPM_TRUSTED_PACKAGES: [a.name, b.name].join(',') }));
  for (const key of Object.keys(env).filter(key => key !== 'CI')) {
    assert.throws(() => checkPublisher([a], 'oidc', { ...env, [key]: '' }));
  }
  assert.throws(() => checkPublisher([a], 'oidc', { ...env, NODE_AUTH_TOKEN: 'fixture' }));
  assert.throws(() => checkPublisher([a], 'owner', env));
  checkPublisher([a, b], 'owner', {});
  assert.throws(() => checkPublisher([row(a.name, { latest: '1.0.0' })], 'owner', {}));
});

test('the owner sends only the new packages that lead a wave and trusted publishing sends the rest', async () => {
  const env = {
    GITHUB_WORKFLOW_REF: 'Pirimera/publikit/.github/workflows/publish.yml@refs/heads/main',
    GITHUB_EVENT_NAME: 'workflow_dispatch', RUNNER_ENVIRONMENT: 'github-hosted',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'fixture', ACTIONS_ID_TOKEN_REQUEST_URL: 'fixture',
    NPM_TRUSTED_PACKAGES: '@publikit/activity,@publikit/media',
  };
  const old = { latest: '1.0.0' };
  const existing = name => ({ ...row(name, old), versions: ['1.0.0'] });
  const wave = [row('@publikit/gridlayout'), existing('@publikit/activity'), existing('@publikit/media')];
  const { io, attempts, records } = fixture();
  for (const { name } of wave.slice(1)) {
    records.set(name, state(name, { name, 'dist-tags': { ...old }, versions: { '1.0.0': {} } }));
  }
  io.upload = item => {
    attempts.push(item.name);
    const next = published(item);
    if (item.before) {
      next.body.versions['1.0.0'] = {};
      delete next.body.versions[beta];
    }
    records.set(item.name, next);
  };
  const send = (mode, env) => publishWave([], wave, { ...io, authorize: pending => checkPublisher(pending, mode, env) });

  await assert.rejects(send('oidc', env), /gridlayout missing confirmed/);
  assert.deepEqual(attempts, []);
  await send('owner', {});
  assert.deepEqual(attempts, ['@publikit/gridlayout']);
  await assert.rejects(publishWave(wave, [c], io), /activity unexpected tags/);
  await assert.rejects(send('owner', {}), /activity requires trusted publishing/);
  await send('oidc', env);
  assert.deepEqual(attempts, wave.map(item => item.name));

  // A new package behind a stable one cannot join the owner's batch.
  assert.deepEqual(checkPublisher([wave[0], wave[1], b], 'owner', {}), [wave[0]]);
  assert.throws(() => checkPublisher([wave[1], wave[0]], 'owner', {}), /requires trusted publishing/);
});

test('authorization cannot skip, reorder, add or omit packages', async () => {
  const { io, attempts } = fixture();
  for (const authorize of [() => [], () => [b], () => [b, a], () => [a, b, c], () => [a, c], () => {}]) {
    await assert.rejects(publishWave([], [a, b], { ...io, authorize }));
  }
  assert.deepEqual(attempts, []);
});

test('missing review, branch drift and bypass invalidate the environment', () => {
  const env = { name: 'npm', can_admins_bypass: false,
    protection_rules: [{ type: 'required_reviewers', reviewers: [{ type: 'User', reviewer: { login: 'mesmuhal' } }] }],
    deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } };
  const policies = { total_count: 1, branch_policies: [{ type: 'branch', name: 'main' }] };
  checkEnvironment(env, policies);
  assert.throws(() => checkEnvironment({ ...env, can_admins_bypass: true }, policies));
  assert.throws(() => checkEnvironment({ ...env, protection_rules: [] }, policies));
  assert.throws(() => checkEnvironment(env, { ...policies, total_count: 2 }));
  assert.throws(() => checkEnvironment(env, { ...policies, branch_policies: [{ type: 'tag', name: 'main' }] }));
});

test('only the environment-gated publish job can request an identity token', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/publish.yml', import.meta.url), 'utf8');
  assert.doesNotMatch(workflow, /secrets\.|pull_request|^ {2}(push|schedule):/m);
  assert.match(workflow, /workflow_dispatch:/);
  assert.equal(workflow.match(/: write/g).length, 1);
  assert.match(workflow, /publish:\s+needs: policy[^]*environment: npm[^]*id-token: write[^]*publish.mjs oidc/);
  assert.match(workflow, /consumers:\s+needs: publish[^]*publish.mjs verify/);
  // Anonymous GitHub reads fail at random on shared runner addresses.
  const steps = workflow.split(/^ {6}- /m).filter(step => step.includes('publish.mjs'));
  assert.equal(steps.length, 3);
  for (const step of steps) assert.match(step, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  for (const [, action] of workflow.matchAll(/uses: ([^\s]+)/g)) {
    if (!action.startsWith('./')) assert.match(action, /@[0-9a-f]{40}$/);
  }
});

test('npm may strip the CLI bin prefix but cannot redirect the executable', async () => {
  const cli = row('@publikit/cli');
  cli.manifest.bin = { publikit: './bin/publikit.mjs' };
  const { io, records } = fixture();
  const state = published(cli);
  records.set(cli.name, state);
  const pkg = state.body.versions[version];
  pkg.bin = { publikit: 'bin/publikit.mjs' };
  await publishWave([], [cli], io);
  pkg.bin = { publikit: 'bin/other.mjs' };
  await assert.rejects(publishWave([], [cli], io), /changed bin/);
});
