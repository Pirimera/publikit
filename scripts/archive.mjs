import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { archiveNotices, noticesName } from './notices.mjs';
import { packages, repo, run } from './workspace.mjs';
import { installCommand, managers } from './package-managers.mjs';

export function inspectArchive(path) {
  const read = (file) => run(repo, 'tar', '-xOf', path, 'package/' + file);
  const contents = run(repo, 'tar', '-tzf', path)
    .split(/\r?\n/)
    .map((file) => file.replace(/^package\//, ''))
    .sort();
  const manifest = JSON.parse(read('package.json'));
  const markdown = read('README.md');
  const readme = new Set(markdown.split(/\r?\n/));
  for (const manager of managers) {
    const command = installCommand(manager, manifest.name, manifest.version);
    assert(readme.has(command), 'Missing installation command in archive README: ' + command);
  }
  assert(readme.has(manifest.description), manifest.name + ' missing npm description');
  assert([...readme].some(line => line.includes('](docs/migration.md)')), manifest.name + ' missing migration link');
  const files = new Set(contents);
  for (const [, target] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
    if (target.startsWith('https://') || target.startsWith('#')) continue;
    const path = target.split('#')[0].replace(/^\.\//, '');
    assert(files.has(path), manifest.name + ' missing README target ' + target);
  }
  const skill = 'skills/publikit/SKILL.md';
  assert.deepEqual(
    contents.filter((file) => file.startsWith('skills/') || file.startsWith('.agents/')),
    manifest.name === '@publikit/cli' ? [skill] : [],
    manifest.name + ' unexpected skill contents',
  );
  if (manifest.name === '@publikit/cli') {
    assert.equal(read(skill), readFileSync(join(repo, skill), 'utf8').trim(), 'Stale CLI skill');
  }
  const entries = [];
  function visit(value) {
    if (typeof value === 'string') entries.push(value.replace(/^\.\//, ''));
    else if (value) Object.values(value).forEach(visit);
  }
  visit([manifest.main, manifest.module, manifest.types, manifest.bin, manifest.exports]);
  const missing = [...new Set(entries)].filter((file) => {
    if (!file.includes('*')) return !files.has(file);
    const [start, end] = file.split('*');
    return !contents.some((item) => item.startsWith(start) && item.endsWith(end));
  });
  const notices = contents.filter((file) => /(^|\/)(license(?:-docs)?|notice)(\.|$)/i.test(file));
  const dir = join(packages, basename(manifest.name));
  const verifyCopy = (file, source = join(dir, file)) => {
    assert(files.has(file), manifest.name + ' missing ' + file);
    assert.equal(
      read(file).replaceAll('\r\n', '\n'),
      readFileSync(source, 'utf8').replaceAll('\r\n', '\n').trim(),
      manifest.name + ' changed ' + file,
    );
  };
  verifyCopy('LICENSE');
  verifyCopy('docs/migration.md', join(repo, 'docs/migration.md'));
  assert(files.has(noticesName), manifest.name + ' missing ' + noticesName);
  assert.equal(read(noticesName).replaceAll('\r\n', '\n'), archiveNotices(manifest).trim(), manifest.name + ' changed notices');
  notices.push(noticesName);
  verifyCopy('LICENSE-DOCS.md', join(repo, 'LICENSE-DOCS.md'));
  if (manifest.name === '@publikit/ui') {
    verifyCopy('NOTICE');
    const helpers = manifest.exports['./utilities.css'].replace(/^\.\//, '');
    assert.match(read(helpers), /Copyright \(c\) 2023 shadcn/);
    assert.match(read('NOTICE'), /Copyright \(c\) 2023 shadcn/);
    notices.push(helpers + ' (shadcn)');
  }
  if (manifest.name === '@publikit/liquid-glass') {
    verifyCopy('NOTICE');
    verifyCopy('dist/vendor/LICENSE', join(dir, 'src/vendor/LICENSE'));
    const notice = read('NOTICE');
    for (const author of ['Charles Yin', 'Glass HQ', 'unzoid', 'ktiays (UiUi)', 'ktiays (IPR)', 'ktiays (Respring)', 'Kelvin Zhang']) {
      assert(notice.includes(author), 'Missing Liquid Glass attribution for ' + author);
    }
    assert.match(read('dist/vendor/LICENSE'), /Bilal Abdullah/);
  }
  const data = readFileSync(path);
  return {
    manifest,
    contents,
    missing,
    notices,
    bytes: data.length,
    integrity: 'sha512-' + createHash('sha512').update(data).digest('base64'),
    css: contents.filter((file) => file.endsWith('.css')),
  };
}
