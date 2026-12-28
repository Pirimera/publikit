import assert from 'node:assert/strict';
import { repo, run } from './workspace.mjs';

const repository = 'Pirimera/publikit';

export function checkRuns(runs, commit, candidateId, source) {
  assert.match(commit, /^[a-f0-9]{40}$/);
  assert.match(candidateId, /^[1-9][0-9]*$/);
  let attempt;
  for (const workflow of ['ci', 'website', 'release-check']) {
    const path = '.github/workflows/' + workflow + '.yml';
    const [latest] = runs.filter((item) =>
      item.path === path && item.head_branch === 'main' && item.head_sha === commit &&
      item.head_repository?.full_name === repository && ['push', 'workflow_dispatch'].includes(item.event),
    ).sort((a, b) => b.run_number - a.run_number);
    assert(latest?.status === 'completed' && latest.conclusion === 'success',
      'Missing successful latest run of ' + path + ' on this main commit');
    if (workflow === 'release-check') {
      assert.equal(String(latest.id), candidateId, 'Review the latest release check');
      attempt = latest.run_attempt;
      assert(Number.isSafeInteger(attempt) && attempt > 0, 'Missing artifact attempt');
    }
  }
  assert.equal(source.head, commit, 'main has moved');
  assert.equal(source.visibility, 'public', 'Public source verification pending');
  return attempt;
}

export function currentAttempt(GITHUB_REPOSITORY, GITHUB_SHA, RUN_ID) {
  assert.equal(GITHUB_REPOSITORY, repository);
  assert.match(GITHUB_SHA, /^[a-f0-9]{40}$/);
  const api = (path, ...args) => run(repo, 'gh', 'api', 'repos/' + repository + path, ...args);
  const pages = JSON.parse(api('/actions/runs?branch=main&head_sha=' + GITHUB_SHA + '&per_page=100', '--paginate', '--slurp'));
  const attempt = checkRuns(pages.flatMap((page) => page.workflow_runs), GITHUB_SHA, RUN_ID, {
    visibility: api('', '--jq', '.visibility'),
    head: api('/branches/main', '--jq', '.commit.sha'),
  });
  return attempt;
}

if (import.meta.main) {
  const { GITHUB_REPOSITORY, GITHUB_SHA, RUN_ID } = process.env;
  console.log('attempt=' + currentAttempt(GITHUB_REPOSITORY, GITHUB_SHA, RUN_ID));
}
