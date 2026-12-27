import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { verifyInventory, workspaceInventory } from './license-inventory.mjs';
import { archiveNotices, noticeFiles } from './notices.mjs';
import { basename, join } from 'node:path';
import { json, libraries, packages, repo } from './workspace.mjs';

const primary = (text) => text.replaceAll('\r\n', '\n').split('\n---\n')[0].trim();
const standard = primary(readFileSync(join(packages, 'ui/LICENSE'), 'utf8'));
const copyright = /^Copyright \(c\) (\d{4}) Pirimera$/m;

// Validate the whole grant. Vendor notes after the separator have their own attribution checks.
export function checkGrant(pkg, text) {
  assert.equal(pkg.author, 'Pirimera', pkg.name + ' author');
  assert.equal(pkg.license, 'MIT', pkg.name + ' license identifier');
  const grant = primary(text);
  assert.match(grant, copyright, pkg.name + ' copyright');
  assert.equal(grant.replace(copyright, 'Copyright (c) 2025 Pirimera'), standard, pkg.name + ' MIT text');
}

export function externalLicenses(dir, pkg) {
  const external = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies }).filter(
    (name) => !name.startsWith('@publikit/'),
  );
  return external.map((name) => {
    const folder = [dir, repo]
      .map((base) => join(base, 'node_modules', name))
      .find((base) => existsSync(join(base, 'package.json')));
    if (!folder) return { name, installed: false };
    const { version, license } = json(join(folder, 'package.json'));
    const files = noticeFiles(folder).filter(file => readFileSync(join(folder, file), 'utf8').trim());
    return { name, version, license, files };
  });
}

// The `External packages` section of a package README, and its rows as { name: [installed by, license] }.
export function externalSection(text) {
  const body = text.replaceAll('\r\n', '\n').split('\n## External packages\n')[1];
  return body && '## External packages\n' + body.split('\n## ')[0].trimEnd();
}

export function externalRows(section) {
  const rows = [...(section ?? '').matchAll(/^\| `([^`]+)` \| ([^|]+) \| ([^|]+) \| [^|]+ \|$/gm)];
  return Object.fromEntries(rows.map(([, name, owner, license]) => [name, [owner, license]]));
}

export function checkLicenses(dir, pkg) {
  const text = readFileSync(join(dir, 'LICENSE'), 'utf8');
  checkGrant(pkg, text);
  const dependencies = externalLicenses(dir, pkg);
  archiveNotices(pkg);
  for (const dep of dependencies) {
    assert(
      ['MIT', 'BSD-3-Clause', 'ISC', 'Apache-2.0'].includes(dep.license) &&
        dep.files.some((file) => /^licen[cs]e\b/i.test(file)),
      pkg.name + ' review ' + dep.name + ' license',
    );
  }
  return { name: pkg.name, license: pkg.license, copyright: text.match(copyright)[0], dependencies };
}

export function checkProjectLicenses() {
  for (const app of ['.', 'apps/web', 'catalog', 'examples/field-journal']) {
    const dir = join(repo, app);
    const pkg = json(join(dir, 'package.json'));
    assert.equal(pkg.private, true, pkg.name + ' is a development app');
    checkGrant(pkg, readFileSync(join(app === 'catalog' ? repo : dir, 'LICENSE'), 'utf8'));
  }
  const docs = readFileSync(join(repo, 'LICENSE-DOCS.md'), 'utf8');
  assert(docs.includes('https://creativecommons.org/licenses/by/4.0/'), 'Missing documentation license');
}

if (import.meta.main) {
  checkProjectLicenses();
  const rows = [...libraries().values()].map((pkg) => checkLicenses(join(packages, basename(pkg.name)), pkg));
  const out = join(repo, 'test-results');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'publikit-licenses.json'), JSON.stringify(rows, null, 2) + '\n');
  const graph = verifyInventory(workspaceInventory());
  writeFileSync(join(out, 'publikit-dependency-licenses.json'), JSON.stringify(graph, null, 2) + '\n');
  console.log('Reviewed', graph.length, 'external versions including transitive, peer, optional and tool dependencies.');
  const deps = new Set(rows.flatMap((row) => row.dependencies.map((dep) => dep.name + '@' + dep.version)));
  console.log('Verified', rows.length, 'Publikit licenses and', deps.size, 'direct dependency and peer versions.');
}
