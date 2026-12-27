import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { json, packages, repo } from './workspace.mjs';
import { checkLicense } from './license-inventory.mjs';

export const noticesName = 'third-party-notices.txt';
const data = json(join(import.meta.dirname, 'reviewed-licenses.json'));
const overrides = new Map([
  ['sugar-high@2.8.2', 'https://github.com/huozhi/sugar-high/blob/main/LICENSE'],
  ['react-compiler-runtime@1.0.0', 'https://github.com/facebook/react/blob/5c15c1cd3442f28044217703b5625f98c40042ee/LICENSE'],
]);

export function dependencyDirectory(dir, name) {
  let base = realpathSync(dir);
  while (true) {
    const folder = join(base, 'node_modules', name);
    if (existsSync(join(folder, 'package.json'))) return realpathSync(folder);
    if (base === dirname(base)) throw new Error('Missing installed package ' + name);
    base = dirname(base);
  }
}

const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trim();

export function noticeFiles(folder) {
  return readdirSync(folder, { withFileTypes: true })
    .filter(file => file.isFile() && /^(licen[cs]e|notice|copying|copyright|third[-_]party)(?:[._-]|$)/i.test(file.name))
    .map(file => file.name).sort();
}

// Keep upstream text intact, including secondary grants and bundled credits.
export function notice(folder) {
  const { name, version, license } = json(join(folder, 'package.json'));
  const id = name + '@' + version;
  checkLicense(id, license, true);
  assert.equal(data[id]?.[0], license, 'Unreviewed installed version or license for ' + id);
  const files = noticeFiles(folder);
  const parts = files.map(file => {
    const text = read(join(folder, file));
    assert(text, id + ' has an empty ' + file);
    return file + '\n' + text;
  });
  if (overrides.has(id)) {
    parts.push(overrides.get(id) + '\n' + read(join(import.meta.dirname, 'notices', name + '.LICENSE')));
  } else {
    assert(files.some(file => /^(licen[cs]e|copying)\b/i.test(file)), id + ' has no license text');
  }
  return [id, [id + ' (' + license + ')', ...parts].join('\n\n')];
}

export function combine(header, records) {
  const ordered = [...records.keys()].sort();
  return [header, ordered.join('\n'), ...ordered.map(id => records.get(id))].join('\n\n--------\n\n') + '\n';
}

export function archiveNotices(pkg) {
  const folder = join(packages, pkg.name.split('/')[1]);
  const names = Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies })
    .filter(name => !name.startsWith('@publikit/'));
  const records = new Map(names.map(name => notice(dependencyDirectory(folder, name))));
  return combine([
    pkg.name + ' — third-party notices',
    'These direct dependencies and peers are installed separately. Versions shown are those reviewed for this build.',
    'Optional integrations may be absent. Retain the notices for the versions you redistribute, including their dependencies.',
    'The package LICENSE, NOTICE where present, and LICENSE-DOCS.md cover the files in this archive.',
  ].join('\n'), records);
}

export function siteNotices(folders) {
  const records = new Map([...folders].map(notice));
  for (const [label, file] of [
    ['Publikit software', 'LICENSE'], ['Publikit documentation', 'LICENSE-DOCS.md'],
    ['Publikit brand', 'brand/USAGE.md'], ['shadcn/ui utilities', 'packages/ui/NOTICE'],
    ['Liquid Glass UI', 'packages/liquid-glass/NOTICE'],
    ['Liquid Glass vendor license', 'packages/liquid-glass/src/vendor/LICENSE'],
  ]) records.set(label, label + '\n\n' + read(join(repo, file)));
  return combine('Publikit website — licenses and third-party notices', records);
}
