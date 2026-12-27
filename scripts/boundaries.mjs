import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';
import { libraries, repo, run } from './workspace.mjs';

const manifests = libraries();

export function checkImport(file, specifier) {
  const folder = file.split('/')[1];
  const pkg = manifests.get('@publikit/' + folder);
  assert(pkg, 'Unknown source package ' + folder);
  const label = file + ' imports ' + specifier;
  assert(!/^(?:@\/|[A-Za-z]:|\/|\\|file:|#)/.test(specifier), label);
  if (specifier.startsWith('.')) {
    const target = posix.join(posix.dirname(file), specifier.replaceAll('\\', '/'));
    assert(target.startsWith('packages/' + folder + '/'), label);
    return;
  }
  if (!specifier.startsWith('@publikit/')) return;
  const [, name, ...parts] = specifier.split('/');
  const dep = '@publikit/' + name;
  assert(pkg.dependencies?.[dep] || pkg.peerDependencies?.[dep] || pkg.optionalDependencies?.[dep], label);
  const key = parts.length ? './' + parts.join('/') : '.';
  assert(Object.hasOwn(manifests.get(dep)?.exports ?? {}, key), label);
}

if (import.meta.main) {
  const files = run(repo, 'git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'packages')
    .split('\0').filter((file) => /^packages\/[^/]+\/(src|lib|bin)\/.*\.[cm]?[jt]sx?$/.test(file)
      && !/\/(__tests__|__fixtures__|tests)\/|\.(test|spec)\./.test(file));
  assert(files.length, 'No package sources found');
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) checkImport(file, fileName);
  }
  console.log('Checked package imports in', files.length, 'source files');
}
