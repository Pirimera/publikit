import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stable, checkHistory } from '../compatibility/stable.mjs';
import { version } from '../pack.mjs';
import { checks } from './checks.mjs';
import { source } from '../project.mjs';
import { inventory } from './inventory.mjs';
import { json, repo, run } from '../workspace.mjs';

export async function baseline({ consumer, imports, install }) {
  const workspace = json(join(repo, 'package.json'));
  const bun = { version: run(repo, 'bun', '--version'), arch: run(repo, 'bun', '-p', 'process.arch'), install };
  const env = {
    commit: source().commit,
    date: new Date().toISOString(),
    node: process.version,
    arch: process.arch,
    platform: process.platform,
    expectedBun: workspace.packageManager,
    bun,
  };
  console.log(env);
  assert.equal('bun@' + bun.version, workspace.packageManager, 'Match the Bun version pinned in package.json');
  assert.equal(bun.arch, process.arch, 'Use a Node runtime matching the Bun architecture for native modules');
  const { probe } = await import('./probe.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'publikit-baseline-'));
  const output = join(repo, 'test-results/publikit-baseline');
  try {
    const { items, archives } = await inventory(dir, imports);
    const data = { env, items };
    mkdirSync(output, { recursive: true });
    const save = () => writeFileSync(join(output, 'report.json'), JSON.stringify(data, null, 2) + '\n');
    save();
    console.log(items.length, 'packages in dependency order. Full inventory:', output);
    for (const { name, registry } of items) {
      checkHistory(name, version, { ...registry, before: registry.tags }, version === stable.version);
    }
    data.probe = await probe(dir, archives, install.minimumReleaseAge, consumer);
    data.tests = checks(data.probe);
    save();
    console.table(data.tests);
    const failures = data.tests.filter((test) => test.status !== 'PASS');
    if (failures.length) throw Error('Failed checks: ' + failures.map((test) => test.id).join(', '));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (import.meta.main) await baseline({ install: { linker: 'isolated', minimumReleaseAge: 86400 } });
