import assert from 'node:assert/strict';
import config from '../apps/web/cloudflare.config.ts';
import { repo, run } from './workspace.mjs';

const repository = 'Pirimera/publikit';
const { name, domains: [hostname] } = config.worker;

export function websiteArtifact(runs, commit) {
  assert.match(commit, /^[a-f0-9]{40}$/);
  const [latest] = runs.filter(item =>
    item.path === '.github/workflows/website.yml' && item.head_repository?.full_name === repository &&
    item.head_branch === 'main' && item.head_sha === commit && ['push', 'workflow_dispatch'].includes(item.event),
  ).sort((a, b) => b.run_number - a.run_number);
  assert(latest?.status === 'completed' && latest.conclusion === 'success',
    'Wait for the latest Website run on this main commit to pass');
  assert(Number.isSafeInteger(latest.id) && latest.id > 0);
  assert(Number.isSafeInteger(latest.run_attempt) && latest.run_attempt > 0);
  return { run: latest.id, attempt: latest.run_attempt };
}

export async function checkTarget(account, get) {
  assert.match(account, /^[a-f0-9]{32}$/, 'Missing or invalid CLOUDFLARE_ACCOUNT_ID');
  const zones = await get(`/zones?name=${hostname}&account.id=${account}`);
  assert(zones.length === 1 && zones[0].name === hostname && zones[0].account.id === account &&
    zones[0].status === 'active', 'Expected the active publikit.dev zone in the deployment account');
  const workers = `/accounts/${account}/workers`;
  const domains = await get(`${workers}/domains?hostname=${hostname}`);
  if (domains.length) {
    assert(domains.length === 1 && domains[0].hostname === hostname && domains[0].service === name &&
      domains[0].zone_id === zones[0].id, 'The domain is already bound to a different Worker');
  } else {
    const scripts = await get(`${workers}/scripts`);
    assert(!scripts.some(script => script.id === name), 'Review the existing Worker before attaching a new domain');
  }
}

if (import.meta.main) {
  const { GITHUB_REPOSITORY, GITHUB_REF, GITHUB_SHA, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
  assert.equal(GITHUB_REPOSITORY, repository);
  assert.equal(GITHUB_REF, 'refs/heads/main');
  if (process.argv[2] === 'artifact') {
    const path = `repos/${repository}/actions/workflows/website.yml/runs?branch=main&head_sha=${GITHUB_SHA}&per_page=100`;
    const { workflow_runs } = JSON.parse(run(repo, 'gh', 'api', path));
    const { run: id, attempt } = websiteArtifact(workflow_runs, GITHUB_SHA);
    console.log(`run=${id}\nattempt=${attempt}`);
  } else {
    assert.equal(process.argv[2], 'target');
    assert(CLOUDFLARE_API_TOKEN, 'Missing CLOUDFLARE_API_TOKEN in the website environment');
    await checkTarget(CLOUDFLARE_ACCOUNT_ID, async path => {
      const response = await fetch('https://api.cloudflare.com/client/v4' + path, {
        headers: { Authorization: 'Bearer ' + CLOUDFLARE_API_TOKEN },
        redirect: 'error', signal: AbortSignal.timeout(15000),
      });
      assert(response.ok, 'Cloudflare preflight failed with HTTP ' + response.status);
      const body = await response.json();
      assert(body.success && Array.isArray(body.result), 'Invalid Cloudflare response');
      return body.result;
    });
  }
}
