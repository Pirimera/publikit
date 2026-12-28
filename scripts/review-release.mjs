import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { json, libraries } from './workspace.mjs';
import { publicRepository, source } from './project.mjs';
import { checkDistribution, commonVersion, releaseTag } from './versions.mjs';
import { inspectArchive } from './archive.mjs';
import { releasePlan } from './release-waves.mjs';
import { managers } from './package-managers.mjs';
import { checkHistory, requireRelease } from './compatibility/stable.mjs';
import { checkInstallations } from './installations/evidence.mjs';

export function checkConsumers({ tools, consumers }) {
  const expected = [];
  for (const { name } of managers) {
    assert.match(tools[name], /^\d+\.\d+\.\d+/, 'Missing tool version for ' + name);
    expected.push(name + '-core', name + '-extended');
  }
  const matrix = consumers.map(({ manager, optional, types, cli, schema, browser }) => {
    assert.equal(typeof optional, 'boolean');
    assert(types === true && cli === true && schema === true && browser?.excluded === false,
      'Missing consumer evidence');
    return manager + (optional ? '-extended' : '-core');
  });
  assert.deepEqual(matrix.sort(), expected.sort(), 'Incomplete consumer matrix');
}

const digest = (text) => createHash('sha256').update(text).digest('hex');

export function review(directory) {
  const summary = inspectCandidate(directory);
  requireRelease(summary);
  assert.deepEqual(summary.source, source(), 'Review requires the original checkout');
  return summary;
}

// Archived evidence can be replayed locally after the checkout advances.
// Approval always uses review(), which also binds the current checkout.
export function inspectCandidate(directory) {
  const report = json(join(directory, 'report.json'));
  const index = json(join(directory, 'artifacts.json'));
  const manifests = libraries();
  const version = commonVersion(manifests);
  const plan = releasePlan([...manifests.values()]);
  const tag = releaseTag(version);
  assert.equal(report.version, version);
  assert.equal(report.checks, 'passed');
  assert.equal(report.published, false);
  for (const rows of [report.packages, index]) {
    assert.deepEqual(rows.map((row) => row.name), [...plan.keys()], 'Unexpected release order');
  }
  checkConsumers(report);

  const archived = [];
  const packages = index.map(({ name, file, integrity, ...item }, position) => {
    const { wave, requires } = plan.get(name);
    assert.equal(item.version, version);
    assert.equal(file, 'publikit-' + basename(name) + '-' + version + '.tgz');
    const path = join(directory, file);
    assert(lstatSync(path).isFile(), 'Expected a regular archive');
    const sha512 = 'sha512-' + createHash('sha512').update(readFileSync(path)).digest('base64');
    assert.equal(sha512, integrity, name + ' integrity mismatch');
    const row = report.packages[position];
    assert.deepEqual(row.requires, requires, name + ' dependency mismatch');
    assert.equal(row?.integrity, integrity);
    assert.equal(row.archive, file);
    assert.equal(row.version, version);
    assert.equal(row.dryRun?.tag, tag);
    assert.equal(row.dryRun.access, 'public');
    const archive = inspectArchive(path);
    assert.deepEqual(archive.missing, []);
    assert.deepEqual(archive.manifest, row.manifest);
    assert.equal(archive.manifest.name, name);
    checkDistribution(archive.manifest, manifests, version);
    archived.push(archive.manifest);
    const held = Boolean(archive.manifest.private);
    assert.equal(row.held, held);
    assert.equal(item.private, held);
    assert.deepEqual(row.holdReasons, item.holdReasons);
    assert.equal(held, row.holdReasons.length > 0);
    if (!held) assert.deepEqual(archive.manifest.publishConfig, { access: 'public', tag });
    const { status, before, versions, unpublished } = row.registry;
    assert(status === 404 || status === 200, name + ' missing registry observation');
    if (status === 404) assert.equal(before, null);
    else {
      assert.equal(unpublished, false);
      assert(before && typeof before === 'object' && !Array.isArray(before));
      for (const value of Object.values(before)) assert(versions.includes(value));
    }
    checkHistory(name, version, row.registry, report.maintenance);
    return { wave, name, file, sha512, held, reasons: row.holdReasons, before, versions };
  });
  assert.deepEqual([...releasePlan(archived)], [...plan], 'Archive dependencies differ from source');
  assert.deepEqual(readdirSync(directory).filter((file) => file.endsWith('.tgz')).sort(),
    packages.map((pkg) => pkg.file).sort());
  const installations = readFileSync(join(directory, 'installations.json'), 'utf8');
  const rows = new Map(report.packages.map(pkg => [pkg.name, { archive: pkg }]));
  checkInstallations(JSON.parse(installations), version, plan, rows);
  return { ...(report.maintenance ? { maintenance: true } : {}), source: report.source, version, tag, packages, installationsSha256: digest(installations) };
}

async function readRegistry(name) {
  const response = await fetch('https://registry.npmjs.org/' + name, {
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  });
  assert(response.ok, name + ' registry HTTP ' + response.status);
  return response.json();
}

export async function checkApproval(summary, approval, commit, read = readRegistry) {
  requireRelease(summary);
  const { version, tag, packages, source: origin } = summary;
  assert.match(commit, /^[0-9a-f]{40}$/);
  assert.equal(origin.commit, commit, 'Commit changed');
  assert.equal(origin.dirty, false, 'Dirty source');
  assert.equal(origin.repository, 'github.com/Pirimera/publikit', 'Unverified repository');
  assert.equal(approval.version, version, 'Version changed');
  assert.equal(approval.tag, tag, 'Tag changed');
  assert.equal(tag, releaseTag(version), 'Tag does not match the release version');
  const plan = releasePlan([...libraries().values()]);
  assert.deepEqual(packages.map(({ name, wave }) => [name, wave]),
    [...plan].map(([name, { wave }]) => [name, wave]), 'Unexpected review membership or order');
  const selected = packages.filter((pkg) => pkg.wave === approval.wave);
  assert(selected.length, 'Unknown wave');
  const names = approval.packages.split(',').map((name) => name.trim());
  assert.deepEqual(names, selected.map((pkg) => pkg.name), 'Approve exactly one complete wave in review order');
  const previous = packages.slice(0, packages.indexOf(selected[0]));
  assert([...previous, ...selected].every((pkg) => pkg.held === false && pkg.reasons.length === 0),
    'Private package in selected or earlier wave');
  assert.equal(approval.digest, digest(serialize(summary)), 'Archive review digest changed');
  for (const { name, sha512 } of previous) {
    const metadata = await read(name);
    const published = metadata.versions?.[version];
    assert.equal(metadata.name, name);
    assert.equal(metadata['dist-tags']?.[tag], version, name + ' missing previous ' + tag);
    assert.equal(published?.name, name);
    assert.equal(published.version, version);
    assert.equal(published.dist?.integrity, sha512, name + ' previous archive mismatch');
  }
  return selected;
}

const serialize = (summary) => JSON.stringify(summary, null, 2) + '\n';

if (import.meta.main) {
  const [mode, path] = process.argv.slice(2);
  assert(path && ['prepare', 'verify'].includes(mode), 'Expected prepare or verify and a candidate directory');
  const directory = resolve(path);
  const summary = mode === 'prepare' ? inspectCandidate(directory) : review(directory);
  assert.deepEqual(summary.source, source(), 'Review requires the original checkout');
  const text = serialize(summary);
  const file = join(directory, summary.maintenance ? 'maintenance.json' : 'review.json');
  if (mode === 'prepare') {
    writeFileSync(file, text);
    if (summary.maintenance) console.log('Maintenance only. No release artifact or approval.');
    console.log('Review SHA-256:', digest(text), '\n');
    for (const [wave, rows] of Object.entries(Object.groupBy(summary.packages, (pkg) => pkg.wave))) {
      console.log('Wave', wave, '·', rows.filter((pkg) => pkg.held).length, 'held\n');
      console.log('    ' + rows.map((pkg) => pkg.name).join(',') + '\n');
    }
  } else {
    assert.equal(readFileSync(file, 'utf8'), text, 'Review file changed');
    assert(publicRepository, 'Source verification pending');
    const selected = await checkApproval(summary, {
      wave: process.env.RELEASE_WAVE,
      version: process.env.RELEASE_VERSION,
      tag: process.env.RELEASE_TAG,
      packages: process.env.RELEASE_PACKAGES,
      digest: process.env.RELEASE_DIGEST,
    }, process.env.GITHUB_SHA);
    if (summary.tag === 'latest' && selected[0].wave !== 'A') {
      const { verifyConsumers } = await import('./publication/consumers.mjs');
      await verifyConsumers(directory, summary.packages.slice(0, summary.packages.indexOf(selected[0])));
    }
    console.log('Verified approval for', selected.map((pkg) => pkg.name), 'No publication performed.');
  }
}
