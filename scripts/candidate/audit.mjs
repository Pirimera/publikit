import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { packages, repo, run } from '../workspace.mjs';
import { checkLicenses } from '../licenses.mjs';
import { noticesName } from '../notices.mjs';
import { registry } from '../baseline/inventory.mjs';
import { checkHistory } from '../compatibility/stable.mjs';
import { version } from '../pack.mjs';
import { needsWithdrawal, releaseTag } from '../versions.mjs';
import { client } from './install.mjs';
import { startRegistry } from './registry.mjs';

import { checkProjectLinks, hasAppReference, hasHostName, publicRepository } from '../project.mjs';

const tag = releaseTag(version);

export function checkContent(files, body) {
  for (const file of files) {
    assert(!file.split('/').some((part) => ['..', '.', ''].includes(part)), file);
    assert(
      file === noticesName || /^(?:package\.json|publikit\.manifest\.json|LICENSE|NOTICE|README\.md|LICENSE-DOCS\.md|dist\/.+|docs\/(?:AGENT\.md|migration\.md|llms\.txt|components\/[\w-]+\.md|examples\/[\w-]+\/[\w-]+\.tsx?)|(?:bin|lib)\/[\w-]+\.mjs|skills\/publikit\/.+)$/.test(
        file,
      ),
      file,
    );
    assert(!/(?:^|\/)(?:__)?(?:fixtures?|tests?|mocks?)(?:__)?\/|\.(?:test|spec)\.|\.map$|\.env\b/i.test(file), file);
  }
  assert(!hasHostName(body), 'Host identifier in archive');
  assert(!hasAppReference(body, files.includes('dist/lib/attrSerialization.js')), 'app reference in archive');
  const rules = {
    'private host': /\bsupabase\.co\b/i,
    'private header':
      /\b(?:x-(?:workspace|office|pho|supabase)-[\w-]+|authorization|apikey|x-api-key|cookie|set-cookie)['"]?\s*[:=]\s*['"\x60]/i,
    credential: /\b(?:Bearer\s+[a-z0-9._-]{16,}|npm_[a-z0-9]{30,}|sb_secret_\w+|eyJ[a-z0-9_-]{16,}\.)/i,
    'source path':
      /sourceMappingURL|(?:[a-z]:[\\/][\w.-]+[\\/]|\/home\/runner\/work\/)|packages\/(?:publikit\/)?(?:packages\/)?[\w-]+\/src\/|@\//i,
    'service reference': /\bsupabase\b/i,
  };
  for (const [rule, pattern] of Object.entries(rules)) assert(!pattern.test(body), rule + ' in archive');
}

// A public 404 cannot establish ownership, previous tags or availability.
export function registryReview(metadata, held, targetVersion = version) {
  const target = releaseTag(targetVersion);
  const { status, tags, maintainers, versions, unpublished } = metadata;
  const plan = tags !== null && !held;
  let rollback = null;
  if (plan) {
    if (tags[target]) rollback = { restore: target, version: tags[target] };
    else if (target === 'beta') rollback = { remove: target };
    if (needsWithdrawal(tags, targetVersion)) rollback = { ...rollback, withdraw: targetVersion };
  }
  return {
    status,
    observedAt: new Date().toISOString(),
    unpublished,
    maintainers,
    versions,
    before: tags,
    planned: plan ? { ...tags, [target]: targetVersion } : null,
    rollback,
  };
}

export async function audit(row, commit, maintenance = false) {
  const { name, path, archive, requires } = row;
  const pkg = archive.manifest;
  const folder = basename(name);
  assert.equal(name, '@publikit/' + folder);
  assert.equal(pkg.name, name);
  assert.equal(pkg.version, version);
  checkProjectLinks(pkg, join(packages, folder));
  if (!publicRepository) assert.equal(pkg.private, true, name + ' must stay private until the repository is verified');
  assert.equal(
    JSON.parse(run(repo, 'tar', '-xOf', path, 'package/publikit.manifest.json')).commit,
    publicRepository ? commit : null,
  );
  for (const group of [pkg.dependencies, pkg.peerDependencies, pkg.optionalDependencies]) {
    for (const [dep, range] of Object.entries(group ?? {})) {
      if (dep.startsWith('@publikit/')) assert.equal(range, version, name + ' → ' + dep);
      assert(!/^(?:file|link|workspace|catalog|portal):/.test(range), name + ' → ' + dep);
    }
  }
  const body = gunzipSync(readFileSync(path)).toString('utf8');
  checkContent(archive.contents, body);
  const { dependencies: licenses } = checkLicenses(join(packages, folder), pkg);
  assert(archive.notices.includes('LICENSE'), name + ' missing license');
  assert(archive.notices.includes(noticesName), name + ' missing third-party notices');
  if (!pkg.private) {
    assert.deepEqual(pkg.publishConfig, { access: 'public', tag });
  }
  const metadata = await registry(name);
  const observation = registryReview(metadata, Boolean(pkg.private) || maintenance);
  checkHistory(name, version, observation, maintenance);
  return {
    name,
    version,
    requires,
    manifest: pkg,
    files: archive.contents,
    archive: basename(path),
    bytes: archive.bytes,
    integrity: archive.integrity,
    notices: archive.notices,
    licenses,
    held: Boolean(pkg.private),
    holdReasons: row.holdReasons,
    registry: observation,
  };
}

export async function dryRun(dir, rows, items) {
  // The exact tarball goes only to npm's dry-run code path. Even an attempted write would get HTTP 405.
  const server = await startRegistry(new Map(), { unpublished: rows.keys() });
  try {
    for (const item of items) {
      const { path } = rows.get(item.name);
      const result = JSON.parse(
        await client(dir, 'npm', [
          'publish',
          path,
          '--dry-run',
          '--access',
          'public',
          '--tag',
          tag,
          '--ignore-scripts',
          '--json',
          '--registry=' + server.url,
        ]),
      );
      const published = result[item.name] ?? result;
      assert.equal(published.name, item.name);
      assert.equal(published.version, version);
      assert.equal(published.integrity, item.integrity);
      assert.equal(published.size, item.bytes);
      assert.deepEqual(published.files.map((file) => file.path).sort(), item.files);
      item.dryRun = { access: 'public', tag, unpackedBytes: published.unpackedSize };
    }
    assert.deepEqual(server.rejected, []);
  } finally {
    server.close();
  }
}
