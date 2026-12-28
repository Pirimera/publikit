import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { archiveNotices, noticesName } from './notices.mjs';
import { verifyInventory, workspaceInventory } from './license-inventory.mjs';
import { inspectArchive } from './archive.mjs';
import { createCatalog } from './catalog/index.mjs';
import { compile } from './compile.mjs';
import { checkProjectLinks, checkPublicDirectory, publicRepository } from './project.mjs';
import { checkGrant, externalSection } from './licenses.mjs';
import { json, libraries, packages, repo, run } from './workspace.mjs';
import { releasePlan } from './release-waves.mjs';
import { installCommand, managers } from './package-managers.mjs';

import { themeForStyles } from '../packages/cli/lib/styles.mjs';

import { commonVersion, checkDistribution, releaseTag } from './versions.mjs';

const releaseSet = libraries();
export const version = commonVersion(releaseSet);
const dist = (path) => path.replace(/^\.\/src\//, './dist/');

export function releaseManifest(source, held) {
  const pkg = structuredClone(source);
  delete pkg.devDependencies;
  delete pkg.scripts;
  delete pkg.private;
  if (held) pkg.private = true;
  else pkg.publishConfig = { access: 'public', tag: releaseTag(version) };
  assert.equal(pkg.version, version, pkg.name + ' version drift');
  for (const group of [pkg.dependencies, pkg.peerDependencies, pkg.optionalDependencies]) {
    for (const name of Object.keys(group ?? {})) {
      if (name.startsWith('@publikit/')) group[name] = version;
    }
  }
  for (const [key, entry] of Object.entries(pkg.exports)) {
    if (typeof entry === 'string') {
      pkg.exports[key] = key === './styles.css' ? './dist/styles.css' : dist(entry);
    } else {
      pkg.exports[key] = {
        types: dist(entry.types).replace(/\.tsx?$/, '.d.ts'),
        import: dist(entry.import).replace(/\.tsx?$/, '.js'),
      };
    }
  }
  if (pkg.exports['.']) {
    pkg.main = pkg.module = pkg.exports['.'].import;
    pkg.types = pkg.exports['.'].types;
  }
  checkDistribution(pkg, releaseSet, version);
  return pkg;
}

export function packageReadme(pkg, catalog, source) {
  const lines = [
    '# ' + pkg.name,
    '',
    pkg.description,
    '',
    '[Package guide](' + pkg.homepage + ') · [Upgrading to 2.x](https://' + publicRepository + '/blob/main/docs/migration.md) · [Report an issue](' + pkg.bugs.url + ')',
    '',
    'The installed package includes the [migration guide](docs/migration.md), [API index](docs/llms.txt), [catalog](publikit.manifest.json), [documentation license](LICENSE-DOCS.md) and [third-party notices](' + noticesName + ').',
    '',
    '## Installation',
    '',
    'Use Node ' + pkg.engines.node.replace('>=', '') + ' or later. Choose one command and keep all Publikit packages on the same exact version.',
    '',
  ];
  for (const manager of managers) {
    lines.push('**' + manager.name + '**', '', '```sh', installCommand(manager, pkg.name, pkg.version), '```', '');
  }
  const peers = Object.entries(pkg.peerDependencies ?? {});
  if (peers.length) {
    lines.push('## Peer dependencies', '', '| Package | Version | Required |', '| --- | --- | --- |');
    for (const [name, range] of peers) {
      const required = pkg.peerDependenciesMeta?.[name]?.optional ? 'No' : 'Yes';
      lines.push('| `' + name + '` | `' + range + '` | ' + required + ' |');
    }
    lines.push('');
  }
  if (catalog.styles.length) {
    const theme = themeForStyles(catalog.styles);
    lines.push(
      '## Tailwind CSS v4',
      '',
      'Merge these imports into the stylesheet mounted by your app. Keep each import once, in the order shown. If your resolver hides transitive dependencies, declare the imported packages directly.',
      '',
      ...(theme.palette ? ['Omit the palette if your app provides its own theme tokens.', ''] : []),
      '```css',
      theme.layers,
      theme.base,
      ...catalog.styles.map((key) => '@import "' + key + '";'),
      ...(theme.palette ? [theme.palette] : []),
      theme.dark,
      '```',
      '',
    );
  }
  if (pkg.bin) {
    lines.push(source.replaceAll('../../skills/publikit/', './skills/publikit/').replace(/^# .*\n/, '').trim());
  } else {
    if (pkg.name === '@publikit/ui') lines.push('[Agent integration](docs/AGENT.md)', '');
    if (pkg.name === '@publikit/generative') {
      lines.push(source.split('\n## External packages\n')[0].replace(/^# .*\n/, '').trim(), '');
    }
    lines.push(
      '## Public entries',
      '',
      ...Object.keys(pkg.exports).map((key) => '- `' + pkg.name + key.slice(1) + '`'),
      '',
      externalSection(source),
    );
  }
  return lines.join('\n') + '\n';
}

function assets(dir, target, pkg) {
  writeFileSync(join(target, noticesName), archiveNotices(pkg));
  cpSync(join(repo, 'LICENSE-DOCS.md'), join(target, 'LICENSE-DOCS.md'));
  for (const name of ['LICENSE', 'NOTICE', 'src/vendor/LICENSE', 'docs/AGENT.md']) {
    if (existsSync(join(dir, name))) cpSync(join(dir, name), join(target, name.replace(/^src\//, 'dist/')));
  }
  if (!pkg.exports['./styles.css']) return;
  const src = join(dir, 'src');
  for (const file of readdirSync(src, { recursive: true })) {
    if (!file.endsWith('.css') && !/^i18n[\\/][\w-]+\.json$/.test(file)) continue;
    if (join(src, file) === join(dir, pkg.exports['./styles.css'])) continue;
    cpSync(join(src, file), join(target, 'dist', file));
  }
  const css = readFileSync(join(dir, pkg.exports['./styles.css']), 'utf8')
    .replace(/^@source .*;\r?\n/gm, '')
    .replaceAll('@import "./', pkg.name === '@publikit/ui' ? '@import "./styles/' : '@import "./');
  writeFileSync(join(target, 'dist/styles.css'), css.trimEnd() + '\n@source "./**/*.js";\n');
}

export function releaseHolds(pkg, requires, built) {
  const reasons = [];
  if (!publicRepository) reasons.push('Independent source repository pending');
  if (pkg.name === '@publikit/generative') {
    assert(!pkg.exports['./openui'], 'OpenUI is restricted to offline evaluations');
  }
  for (const dep of requires) {
    if (built.get(dep).archive.manifest.private) reasons.push('Private dependency ' + dep);
  }
  return reasons;
}

export function buildArchives(scratch) {
  verifyInventory(workspaceInventory());
  const manifests = libraries();
  const order = releasePlan([...manifests.values()]);
  const stage = mkdtempSync(join(tmpdir(), 'publikit-pack-'));
  const result = new Map();
  const pins = manifests.get('@publikit/ui').dependencies;
  try {
    compile(manifests, stage);
    const writeCatalog = createCatalog(manifests);
    for (const [name, { requires }] of order) {
      const local = manifests.get(name);
      const folder = basename(name);
      const dir = join(packages, folder);
      const target = join(stage, folder);
      checkProjectLinks(local, dir);
      checkGrant(local, readFileSync(join(dir, 'LICENSE'), 'utf8'));
      const holdReasons = releaseHolds(local, requires, result);
      const pkg = releaseManifest(local, holdReasons.length > 0);
      for (const key of ['@ui-sdk/react', '@ui-sdk/core']) {
        if (pkg.dependencies?.[key]) assert.equal(pkg.dependencies[key], pins[key], name + ' SDK pin');
      }
      mkdirSync(target, { recursive: true });
      if (pkg.bin) {
        for (const folder of ['bin', 'lib']) cpSync(join(dir, folder), join(target, folder), { recursive: true });
        cpSync(join(repo, 'skills/publikit'), join(target, 'skills/publikit'), { recursive: true });
      }
      assets(dir, target, local);
      const catalog = writeCatalog(target, pkg);
      cpSync(join(repo, 'docs/migration.md'), join(target, 'docs/migration.md'));
      const guide = readFileSync(join(dir, 'README.md'), 'utf8').replaceAll('\r\n', '\n');
      writeFileSync(join(target, 'README.md'), packageReadme(pkg, catalog, guide));
      writeFileSync(join(target, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
      checkPublicDirectory(target, name);
      const path = join(scratch, 'publikit-' + folder + '-' + version + '.tgz');
      run(target, 'bun', 'pm', 'pack', '--ignore-scripts', '--filename', path, '--quiet');
      const archive = inspectArchive(path);
      assert.deepEqual(archive.manifest, pkg);
      assert.deepEqual(archive.missing, [], name + ' entry missing');
      checkDistribution(archive.manifest, manifests, version);
      const files = new Set(archive.contents);
      for (const file of [
        'publikit.manifest.json',
        'docs/llms.txt',
        ...catalog.components.map((item) => item.document),
        ...catalog.examples.flatMap((row) => row.files.map((file) => 'docs/examples/' + row.id + '/' + file)),
      ])
        assert(files.has(file), file);
      for (const file of archive.contents) {
        if (/^docs\/examples\/[a-z0-9-]+\/[\w-]+\.tsx?$/.test(file)) continue;
        assert(!/(\.(test|spec)\.|__tests__|__fixtures__|\.map$|\.tgz$|(?<!\.d)\.tsx?$)/.test(file), file);
      }
      result.set(name, { name, requires, local, archive, path, holdReasons });
    }
    assert.deepEqual([...releasePlan([...result.values()].map((row) => row.archive.manifest))], [...order]);
    return result;
  } finally {
    rmSync(stage, { recursive: true, force: true, maxRetries: 3 });
  }
}

export function readArtifacts(dir, scratch) {
  const items = json(join(dir, 'artifacts.json'));
  const manifests = libraries();
  const builds = new Map();
  for (const item of items) {
    assert(manifests.has(item.name) && !builds.has(item.name), 'Unexpected artifact: ' + item.name);
    assert.equal(item.version, version);
    assert.equal(item.file, 'publikit-' + basename(item.name) + '-' + version + '.tgz');
    const bytes = readFileSync(join(dir, item.file));
    assert.equal('sha512-' + createHash('sha512').update(bytes).digest('base64'), item.integrity, item.name);
    // Keep legacy file-based fixtures on the same drive as their temporary package.json.
    const path = join(scratch, item.file);
    writeFileSync(path, bytes, { flag: 'wx' });
    builds.set(item.name, { path });
  }
  assert.equal(builds.size, manifests.size);
  return builds;
}

export function writeArtifacts(scratch, rows) {
  const artifacts = [...rows.values()].map(({ name, path, archive, holdReasons }) => ({
    name,
    version,
    file: basename(path),
    integrity: archive.integrity,
    private: Boolean(archive.manifest.private),
    holdReasons,
  }));
  writeFileSync(join(scratch, 'artifacts.json'), JSON.stringify(artifacts, null, 2) + '\n');
}

if (import.meta.main) {
  const out = join(repo, 'test-results/publikit-pack');
  mkdirSync(out, { recursive: true });
  const scratch = mkdtempSync(join(out, 'candidate-'));
  const rows = buildArchives(scratch);
  writeArtifacts(scratch, rows);
  console.table(
    [...rows.values()].map(({ name, archive }) => ({
      name,
      version,
      files: archive.contents.length,
      held: !!archive.manifest.private,
    })),
  );
  console.log('Local test archives:', scratch);
}
