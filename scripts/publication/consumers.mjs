import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { json } from '../workspace.mjs';
import { peerVersions } from '../baseline/consumer.mjs';
import { client, installedGraph } from '../candidate/install.mjs';
import { checkInstalledTools } from '../candidate/consumer.mjs';
import { readPackage, registry, tarball, verifyPublished } from './registry.mjs';

export function checkLock(lock, rows) {
  const scope = Object.keys(lock.packages).filter(path => path.includes('node_modules/@publikit/'));
  assert.deepEqual(scope.sort(), rows.map(row => 'node_modules/' + row.name).sort());
  for (const { name, sha512, manifest } of rows) {
    const item = lock.packages['node_modules/' + name];
    assert.equal(item.version, manifest.version);
    assert.equal(item.resolved, tarball(name, manifest.version));
    assert.equal(item.integrity, sha512);
  }
}

// Run only outside the OIDC job, before approving later waves and after delivery.
export async function verifyConsumers(directory, packages) {
  assert(!process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, 'Run consumers without OIDC');
  const report = json(join(directory, 'report.json'));
  const rows = packages.map((row, i) => ({ ...row, manifest: report.packages[i].manifest }));
  for (const row of rows) await verifyPublished(row, await readPackage(row.name));
  for (const wave of new Set(rows.map(row => row.wave))) {
    const cumulative = rows.filter(row => row.wave <= wave);
    const manifests = new Map(cumulative.map(row => [row.name, row.manifest]));
    const archives = new Map(cumulative.map(row => [row.name, { archive: row }]));
    for (const exact of [false, true]) {
      const dir = mkdtempSync(join(tmpdir(), 'publikit-public-'));
      try {
        const pkg = { name: 'public-consumer', private: true, dependencies: peerVersions(manifests) };
        writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
        const specs = cumulative.map(row => row.name + (exact ? '@' + row.manifest.version : ''));
        await client(dir, 'npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund',
          '--registry=' + registry, '--cache=' + join(dir, '.cache'), ...specs]);
        checkLock(json(join(dir, 'package-lock.json')), cumulative);
        installedGraph(dir, manifests, manifests.keys());
        checkInstalledTools(dir, archives);
        console.log('Verified npm installation', wave, exact ? 'exact' : 'default',
          Object.fromEntries(cumulative.map(row => [row.name, row.sha512])));
      } finally {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
      }
    }
  }
}
