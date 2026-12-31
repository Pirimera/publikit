import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { json, repo, run } from '../workspace.mjs';
import { source } from '../project.mjs';
import { checkApproval, review } from '../review-release.mjs';
import { currentAttempt } from '../check-release-runs.mjs';
import { npm } from '../candidate/install.mjs';
import { integrity } from '../rehearsal/registry.mjs';
import { publishWave, readPackage, registry } from './registry.mjs';

const repository = 'Pirimera/publikit';
const [command, ...prefix] = npm;

export function checkEnvironment(environment, policies) {
  assert.equal(environment.name, 'npm');
  assert.equal(environment.can_admins_bypass, false);
  assert.deepEqual(environment.deployment_branch_policy, { protected_branches: false, custom_branch_policies: true });
  const reviewers = environment.protection_rules.find(rule => rule.type === 'required_reviewers');
  assert.deepEqual(reviewers?.reviewers.map(item => [item.type, item.reviewer.login]), [['User', 'mesmuhal']]);
  assert.equal(policies.total_count, 1);
  assert.deepEqual(policies.branch_policies.map(rule => [rule.type, rule.name]), [['branch', 'main']]);
}

async function environmentGate() {
  const get = async suffix => {
    const response = await fetch('https://api.github.com/repos/' + repository + '/environments/npm' + suffix,
      { redirect: 'error', signal: AbortSignal.timeout(20000) });
    assert.equal(response.status, 200);
    return response.json();
  };
  checkEnvironment(await get(''), await get('/deployment-branch-policies'));
}

export function verification(runInfo, commit) {
  assert.equal(runInfo.path, '.github/workflows/release.yml');
  assert.equal(runInfo.head_repository.full_name, repository);
  assert.equal(runInfo.head_branch, 'main');
  assert.equal(runInfo.head_sha, commit);
  assert.equal(runInfo.event, 'workflow_dispatch');
  assert.equal(runInfo.status, 'completed');
  assert.equal(runInfo.conclusion, 'success');
  const match = /^Review ([ABC]) ([a-f0-9]{64}) ([1-9]\d*)$/.exec(runInfo.display_title);
  assert(match, 'Expected a successful review of this wave, digest and candidate run');
  const [, wave, digest, candidateId] = match;
  return { wave, digest, candidateId };
}

// Returns the packages this method may send now. npm accepts a trusted publisher
// only for an existing package, so the owner sends the new ones that lead a wave.
export function checkPublisher(pending, mode, env) {
  if (mode === 'owner') {
    assert(!env.CI && !env.GITHUB_ACTIONS && !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN);
    const stable = pending.findIndex(({ before }) => before !== null && !before.latest?.includes('-'));
    assert.notEqual(stable, 0, pending[0].name + ' requires trusted publishing');
    return stable < 0 ? pending : pending.slice(0, stable);
  }
  assert.equal(mode, 'oidc');
  assert.equal(env.GITHUB_WORKFLOW_REF, repository + '/.github/workflows/publish.yml@refs/heads/main');
  assert.equal(env.GITHUB_EVENT_NAME, 'workflow_dispatch');
  assert.equal(env.RUNNER_ENVIRONMENT, 'github-hosted');
  assert(env.ACTIONS_ID_TOKEN_REQUEST_TOKEN && env.ACTIONS_ID_TOKEN_REQUEST_URL);
  assert(!env.NODE_AUTH_TOKEN && !env.NPM_TOKEN && !env.NPM_CONFIG_AUTH);
  const trusted = new Set((env.NPM_TRUSTED_PACKAGES ?? '').split(',').map(name => name.trim()));
  for (const { name, before } of pending) {
    assert(before && trusted.has(name), name + ' missing confirmed npm publisher');
  }
  return pending;
}

async function confirmOwner(approval, batch, rest) {
  assert(process.stdin.isTTY && process.stdout.isTTY, 'Owner approval requires an interactive terminal');
  const account = run(repo, command, ...prefix, 'whoami', '--registry=' + registry);
  assert.equal(account, 'mesmuhal');
  console.log('Public npm release', approval, 'Publishing now', batch.map(row => row.name));
  if (rest.length) console.log('Left for trusted publishing', rest.map(row => row.name));
  const confirmation = 'publish ' + approval.wave + ' ' + approval.version + ' latest ' + approval.digest;
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    assert.equal(await terminal.question('Type "' + confirmation + '" to publish: '), confirmation);
  } finally {
    terminal.close();
  }
}

async function main(mode, id) {
  if (mode === 'environment') return environmentGate();
  assert(['owner', 'oidc', 'verify'].includes(mode));
  assert.match(id, /^[1-9]\d*$/);
  const { commit, dirty } = source();
  assert.equal(dirty, false, 'Clean checkout required');
  const api = path => JSON.parse(run(repo, 'gh', 'api', 'repos/' + repository + path));
  const path = '/actions/runs/' + id;
  const { wave, digest, candidateId } = verification(api(path), commit);
  assert(api(path + '/jobs').jobs.some(job => job.name === 'verify' && job.conclusion === 'success'));
  const attempt = currentAttempt(repository, commit, candidateId);
  const folder = join(repo, 'test-results/publication');
  mkdirSync(folder, { recursive: true });
  const directory = mkdtempSync(join(folder, 'candidate-'));
  run(repo, 'gh', 'run', 'download', candidateId, '--repo', repository, '--dir', directory,
    '--name', 'publikit-candidate-' + attempt);
  const summary = review(directory);
  assert.equal(summary.tag, 'latest');
  const names = summary.packages.filter(row => row.wave === wave).map(row => row.name);
  const approval = { wave, digest, version: summary.version, tag: summary.tag, packages: names.join(',') };
  assert.equal(readFileSync(join(directory, 'review.json'), 'utf8'), JSON.stringify(summary, null, 2) + '\n');
  const selected = await checkApproval(summary, approval, commit);
  const start = summary.packages.indexOf(selected[0]);
  const packages = summary.packages.slice(0, start + selected.length);
  if (mode === 'verify') {
    delete process.env.GH_TOKEN;
    const { verifyConsumers } = await import('./consumers.mjs');
    return verifyConsumers(directory, packages);
  }
  const staging = mkdtempSync(join(folder, 'npm-'));
  writeFileSync(join(staging, 'package.json'), JSON.stringify({ name: 'publikit-release', private: true }));
  writeFileSync(join(staging, '.npmrc'), 'registry=' + registry + '\n@publikit:registry=' + registry + '\n');
  const report = json(join(directory, 'report.json'));
  const rows = packages.map((row, i) => ({ ...row, manifest: report.packages[i].manifest }));
  await publishWave(rows.slice(0, start), rows.slice(start), {
    read: readPackage,
    async authorize(pending) {
      const batch = checkPublisher(pending, mode, process.env);
      if (mode === 'owner') await confirmOwner(approval, batch, pending.slice(batch.length));
      else {
        await environmentGate();
        const [major, minor, patch] = run(staging, command, ...prefix, '--version').split('.').map(Number);
        assert(major > 11 || (major === 11 && (minor > 5 || (minor === 5 && patch >= 1))),
          'Trusted publishing requires npm >=11.5.1');
      }
      assert.equal(currentAttempt(repository, commit, candidateId), attempt);
      return batch;
    },
    upload(row) {
      const archive = join(directory, row.file);
      assert.equal(integrity(readFileSync(archive)), row.sha512);
      const env = { ...process.env };
      delete env.GH_TOKEN;
      if (mode === 'oidc') {
        env.NPM_CONFIG_USERCONFIG = join(staging, 'empty.npmrc');
        env.NPM_CONFIG_GLOBALCONFIG = join(staging, 'empty-global.npmrc');
      }
      const scoped = execFileSync(command, [...prefix, 'config', 'get', '@publikit:registry'],
        { cwd: staging, env, encoding: 'utf8' }).trim();
      assert.equal(scoped, registry);
      execFileSync(command, [...prefix, 'publish', archive, '--tag=latest', '--access=public',
        '--ignore-scripts', '--fetch-retries=0', '--registry=' + registry], { cwd: staging, env, stdio: 'inherit' });
    },
  });
}

if (import.meta.main) await main(...process.argv.slice(2));
