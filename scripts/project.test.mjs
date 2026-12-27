import assert from 'node:assert/strict';
import { readdirSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { checkLicense, inventory, verifyInventory } from './license-inventory.mjs';
import { archiveNotices, notice } from './notices.mjs';
import { clientPackage, verifyAssets } from './site-notices.mjs';
import { dirname, join, posix } from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { checkProjectLinks, checkoutState, hasAppReference, publicRepository } from './project.mjs';
import { checkProjectLicenses, externalLicenses, externalRows, externalSection } from './licenses.mjs';
import { assertInside } from './candidate/install.mjs';
import { json, libraries, packages, repo, run } from './workspace.mjs';

test('project license scope and community files are present', () => {
  checkProjectLicenses();
  for (const path of [
    'README.md',
    'ARCHITECTURE.md',
    'GOVERNANCE.md',
    'ROADMAP.md',
    'AGENTS.md',
    'CLAUDE.md',
    '.agents/skills/publikit-development/SKILL.md',
    'evals/coding-agents/skill.md',
    'docs/release.md',
    '.github/CODEOWNERS',
    'CONTRIBUTING.md',
    'CONTRIBUTORS.md',
    'CODE_OF_CONDUCT.md',
    'SECURITY.md',
    'brand/USAGE.md',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/ISSUE_TEMPLATE/bug.yml',
    '.github/ISSUE_TEMPLATE/feature.yml',
  ]) {
    assert(readFileSync(join(repo, path), 'utf8').trim(), path);
  }
});

test('source packages stay private and cannot point to an unverified project', () => {
  assert.equal(publicRepository, 'github.com/Pirimera/publikit');
  const root = json(join(repo, 'package.json'));
  assert.equal(root.private, true);
  checkProjectLinks(root, repo);
  for (const [name, pkg] of libraries()) {
    assert.equal(pkg.private, true);
    const dir = join(packages, name.slice(10));
    checkProjectLinks(pkg, dir);
    const directory = 'packages/' + name.slice(10);
    assert.equal(pkg.repository.directory, directory);
    assert.equal(pkg.homepage, 'https://github.com/Pirimera/publikit/tree/main/' + directory + '#readme');
    assert(existsSync(join(dir, 'README.md')));
    assert.throws(() => checkProjectLinks({ ...pkg, homepage: root.homepage }, dir));
    assert.throws(() => checkProjectLinks({ ...pkg, repository: root.repository }, dir));
    assert.throws(() => checkProjectLinks({ ...pkg, bugs: { url: pkg.homepage } }, dir));
    const wrong = 'https://example.invalid/another-project';
    for (const field of ['repository', 'bugs', 'homepage'])
      assert.throws(() => checkProjectLinks({ ...pkg, [field]: wrong }, dir));
  }
});

test('READMEs and the dependency guide list every external package', () => {
  const used = {};
  for (const [name, pkg] of libraries()) {
    const dir = join(packages, name.slice(10));
    const expected = {};
    for (const { name: dep, license } of externalLicenses(dir, pkg)) {
      const optional = pkg.peerDependenciesMeta?.[dep]?.optional;
      expected[dep] = [pkg.dependencies?.[dep] ? 'This package' : optional ? 'The app, optional' : 'The app', license];
      used[dep] = license;
    }
    const rows = externalRows(externalSection(readFileSync(join(dir, 'README.md'), 'utf8')));
    assert.deepEqual(rows, expected, name + ' README, External packages');
  }
  const guide = readFileSync(join(repo, 'docs/dependencies.md'), 'utf8').split('\n## Copied into the source')[0];
  const listed = {};
  for (const [, names, license] of guide.matchAll(/^\| (`.+?`) \| ([^|]+) \|/gm))
    for (const [, dep] of names.matchAll(/`([^`]+)`/g)) listed[dep] = license;
  assert.deepEqual(listed, used, 'docs/dependencies.md');
});

test('public docs, examples, website and package metadata are independent of the host', () => {
  const files = run(repo, 'git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.').split(
    '\0',
  );
  const checked = new Set();
  for (const file of files) {
    if (!file || !existsSync(join(repo, file))) continue;
    if (/^(?:apps\/web|catalog)\//.test(file) && /\.[cm]?[jt]sx?$/.test(file)) {
      const source = readFileSync(join(repo, file), 'utf8');
      assert.doesNotMatch(source, /src\/styles\/index\.css|(?:\.\.\/){3,}src\/|@\/[\w.-]/, file);
    }
    if (/(?:^|\/)(?:__)?(?:fixtures?|tests?|mocks?)(?:__)?\/|\.(test|spec)\./i.test(file)) continue;
    if (
      !/\.(?:mdx?|txt|svg|html?|astro|css|json|webmanifest|ya?ml)$|\b(?:LICENSE|NOTICE)$/i.test(file) &&
      !/^(?:packages\/cli|examples|apps\/web|catalog|evals)\/.*\.[cm]?[jt]sx?$/.test(file)
    )
      continue;
    assert(!hasAppReference(file) && !hasAppReference(readFileSync(join(repo, file), 'utf8')), file);
    checked.add(file);
  }
  for (const file of [
    'README.md',
    'apps/web/site/pages/[...path].astro',
    'apps/web/site/pages/frame.astro',
    'skills/publikit/SKILL.md',
    'packages/ui/package.json',
    'catalog/kit/entries.ts',
    'evals/coding-agents/tasks.json',
  ]) {
    assert(checked.has(file), file);
  }
});

test('rejects stale branding and internal links while allowing ordinary words and syntax', () => {
  for (const sample of ['PHO', 'https://pho.example.invalid', 'src/apps/example', 'data-palette', '@/files', 'data-pho-key']) {
    assert(hasAppReference(sample), sample);
  }
  assert(hasAppReference('.agents/skills/host-only/SKILL.md'));
  assert(!hasAppReference('Photo gallery, telephone, command palette, /@/'));
});

test('resolve scoped nested packages, aliases, optional packages and peers without unrelated workspaces', () => {
  const roots = new Map([['@pk/root', { scope: 'library', pkg: {
    dependencies: { '@org/parent': '1' }, devDependencies: { test: '1' },
  } }]]);
  const tuple = (id, meta = {}) => [id, '', meta, 'integrity'];
  const lock = { packages: {
    '@org/parent': tuple('@org/parent@1', {
      dependencies: { alias: 'npm:child@2' }, optionalDependencies: { native: '1' },
      peerDependencies: { peer: '*', absent: '*' }, optionalPeers: ['absent'],
    }),
    '@org/parent/alias': tuple('child@2', { dependencies: { '@org/parent': '1' } }),
    alias: tuple('child@1'),
    native: tuple('native@1'), peer: tuple('peer@1'), test: tuple('test@1'),
  } };
  const { entries, missing } = inventory(lock, roots);
  assert.equal(missing.size, 0);
  assert.deepEqual([...entries.keys()].sort(), ['@org/parent@1', 'child@2', 'native@1', 'peer@1', 'test@1']);
  assert.deepEqual([...entries.get('test@1').scopes], ['tools']);
  assert(entries.get('native@1').fields.has('optionalDependencies'));
  assert(entries.get('peer@1').fields.has('peerDependencies'));
  delete lock.packages.peer;
  assert(inventory(lock, roots).missing.has('@org/parent needs peer'));
});

test('reject unknown, changed or stale license records before distribution', () => {
  const graph = new Map([['lib@1', {
    id: 'lib@1', integrity: 'original', fields: [], scopes: [], direct: [],
  }]]);
  assert.throws(() => verifyInventory(graph, {}), /needs license review/);
  assert.throws(() => verifyInventory(graph, { 'lib@1': ['UNLICENSED', 'original'] }), /needs license review/);
  assert.throws(() => verifyInventory(graph, { 'lib@1': ['MIT', 'changed'] }), /Changed tarball/);
  assert.throws(() => verifyInventory(new Map(), { stale: [] }), /obsolete/);
  for (const [id, license] of [
    ['axe-core@1', 'MPL-2.0'], ['@img/sharp-win32-x64@1', 'Apache-2.0 AND LGPL-3.0-or-later'],
    ['caniuse-lite@1', 'CC-BY-4.0'],
  ]) {
    checkLicense(id, license);
    assert.throws(() => checkLicense(id, license, true), /may not be bundled/);
  }
  assert.throws(() => checkLicense('other@1', 'OFL-1.1', true), /Unreviewed font/);
  assert.throws(() => checkLicense('other@1', 'MIT OR GPL-3.0'), /needs license review/);
});

test('preserve secondary attributions and reject unknown client modules or binary assets', () => {
  const notices = archiveNotices(libraries().get('@publikit/ui'));
  for (const author of ['Vercel', 'Lucide Icons', 'Cole Bemis']) assert(notices.includes(author), author);
  assert.match(notice(join(repo, 'apps/web/node_modules/sugar-high'))[1], /huozhi/);
  assert.throws(() => clientPackage('/nonexistent/node_modules/unreviewed/code.js'), /Cannot identify/);
  const dir = mkdtempSync(join(tmpdir(), 'publikit-assets-'));
  try {
    writeFileSync(join(dir, 'unexpected.woff2'), 'changed');
    assert.throws(() => verifyAssets(dir), /Review new or modified/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('an unborn or modified checkout cannot pass the clean release check', () => {
  const commit = 'a'.repeat(40);
  assert.deepEqual(checkoutState('# branch.oid (initial)\n# branch.head main'), { commit: null, dirty: true });
  const status = '# branch.oid ' + commit + '\r\n# branch.head main\r\n# branch.upstream origin/main';
  assert.deepEqual(checkoutState(status), { commit, dirty: false });
  assert.equal(checkoutState(status + '\n? README.md').dirty, true);
  assert.equal(checkoutState(status + '\n1 .M N... example').dirty, true);
  assert.throws(() => checkoutState(''));
});

test('workspace tools and direct dependencies resolve inside this installation', () => {
  const pkg = json(join(repo, 'package.json'));
  assert.deepEqual(pkg.workspaces, ['packages/*', 'apps/*', 'catalog']);
  const dirs = [repo, join(repo, 'catalog'), join(repo, 'apps/web')];
  for (const name of libraries().keys()) dirs.push(join(packages, name.slice('@publikit/'.length)));
  for (const dir of dirs) {
    const owner = json(join(dir, 'package.json'));
    for (const name of Object.keys({ ...owner.dependencies, ...owner.devDependencies })) {
      const manifest = join(dir, 'node_modules', name, 'package.json');
      assertInside(repo, manifest);
      const declared = owner.dependencies?.[name] ?? owner.devDependencies[name];
      const actual = json(manifest).name;
      assert(actual === name || declared.startsWith('npm:' + actual + '@'), owner.name + ' resolves ' + name);
    }
  }
});

test('the locked installation has no automatic third-party script grants', () => {
  assert.deepEqual(json(join(repo, 'package.json')).trustedDependencies, []);
});

const skills = ['.agents/skills/publikit-development', '.agents/skills/ui-sdk', 'skills/publikit'];
const markdown = (path) => readFileSync(join(repo, path), 'utf8').replaceAll('\r\n', '\n');

test('each skill declares its directory name and a usable description', () => {
  for (const dir of skills) {
    const text = markdown(dir + '/SKILL.md');
    const block = /^---\n([\s\S]*?)\n---\n/.exec(text);
    assert(block, dir);
    const header = block[1];
    const fields = (key) => header.split('\n').filter((line) => line.startsWith(key + ':'));
    assert.deepEqual(fields('name'), ['name: ' + posix.basename(dir)]);
    const description = fields('description');
    assert.equal(description.length, 1, dir);
    assert.match(description[0], /^description: \S.{0,1023}$/, dir);
    assert.match(text.slice(block[0].length), /^# \S/m, dir);
  }
});

function checkLinks(file, text, files) {
  for (const [, raw] of text.matchAll(/(?:\]\(|^\[[^\]]+\]:\s+)([^)\s]+)/gm)) {
    if (/^https?:\/\//.test(raw)) continue;
    const [href, anchor] = decodeURIComponent(raw).split('#');
    const target = href ? posix.join(posix.dirname(file), href) : file;
    assert(!/^(?:\/|\w+:)|\\/.test(href) && files.has(target) && existsSync(join(repo, target)), file + ' → ' + raw);
    // The CLI copies only SKILL.md into a consumer project.
    if (file === 'skills/publikit/SKILL.md') assert.equal(target, file, raw);
    if (anchor) {
      const headings = [...markdown(target).matchAll(/^#{1,6}\s+(.+)$/gm)].map(([, title]) =>
        title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-'));
      assert(headings.includes(anchor), file + ' → ' + raw);
    }
  }
}

test('skill links and fragments resolve, including nested SDK references', () => {
  const files = new Set(run(repo, 'git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0'));
  for (const dir of skills) {
    for (const file of files) {
      if (file.startsWith(dir + '/') && file.endsWith('.md')) checkLinks(file, markdown(file), files);
    }
  }
  const consumer = 'skills/publikit/SKILL.md';
  for (const link of ['missing.md', '../../AGENTS.md', '#missing', 'file:///tmp/guide.md', '/SKILL.md']) {
    assert.throws(() => checkLinks(consumer, '[guide](' + link + ')', files));
  }
});

test('repository guides resolve files, package directories and section links', () => {
  const files = new Set(run(repo, 'git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0'));
  const targets = new Set(files);
  for (const file of files) {
    let dir = posix.dirname(file);
    while (dir !== '.') {
      targets.add(dir);
      targets.add(dir + '/');
      dir = posix.dirname(dir);
    }
  }
  for (const file of files) {
    if (!file.endsWith('.md') || skills.some(dir => file.startsWith(dir + '/'))) continue;
    checkLinks(file, markdown(file).replace(/^```[\s\S]*?^```/gm, ''), targets);
  }
  assert.throws(() => checkLinks('README.md', '[Timeline](./packages/timeline/README.md#missing)', targets));
});

test('security guidance and contribution forms direct private reports to the official repository', () => {
  const channel = 'https://' + publicRepository + '/security/advisories/new';
  for (const file of ['SECURITY.md', '.github/PULL_REQUEST_TEMPLATE.md', '.github/ISSUE_TEMPLATE/config.yml',
    '.github/ISSUE_TEMPLATE/bug.yml', '.github/ISSUE_TEMPLATE/feature.yml']) {
    assert(markdown(file).includes(channel), file);
  }
});

test('the site toolchain still applies SVG and typography selectors with the reviewed dependencies', () => {
  const web = join(repo, 'apps/web');
  // Load ESM from Astro's real directory so the test exercises its own SVGO dependency.
  const astro = dirname(createRequire(join(web, 'package.json')).resolve('astro'));
  const svg = run(astro, process.execPath, '--input-type=module', '-e', `
    import { optimize } from 'svgo';
    const source = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
      '<style>g > path.dot { fill: #ff0000 }</style><g><path class="dot" d="M1 1h10v10z"/></g></svg>';
    console.log(optimize(source, { multipass: true }).data);
  `);
  assert.match(svg, /<path [^>]*fill[:=" ]+red/);
  const css = run(web, process.execPath, '--input-type=module', '-e', `
    import { compile } from 'tailwindcss';
    import typography from '@tailwindcss/typography';
    const sheet = await compile('@plugin "@tailwindcss/typography"; @tailwind utilities;', {
      loadModule: async () => ({ module: typography, base: process.cwd() }),
    });
    console.log(sheet.build(['prose']));
  `);
  assert.match(css, /\.prose\s*\{/);
  assert(css.includes(':where(') && css.includes('not-prose'), 'Expected scoped typography styles');
});

test('the consumer skill works without a Publikit source checkout', () => {
  const text = markdown('skills/publikit/SKILL.md');
  const internal = /publikit-development|\.agents\/skills\/ui-sdk|(?:^|[\s`(])(?:packages|apps|catalog|scripts|evals|src)\/|\.\.\/|\b[a-z]:[\\/]|\b(?:bun run (?:candidate|pack:local)|UI_SDK_UPDATES\.md)\b/im;
  assert.doesNotMatch(text, internal);
  for (const sample of ['packages/ui/src', '../guide', 'scripts/pack.mjs', 'publikit-development', 'D:\\repo']) {
    assert.match(sample, internal);
  }
  for (const command of ['info --json', 'doctor --json', 'skill check --json']) {
    assert(text.includes('publikit ' + command), command);
  }
  const guide = markdown('packages/cli/README.md');
  for (const launch of ['npm exec --offline --no -- publikit', 'pnpm exec publikit', 'bun run publikit']) {
    assert(text.includes(launch) && guide.includes(launch), launch);
  }
  assert.doesNotMatch(text, /\b(?:npx|bunx|pnpm dlx)\b/);
});

test('maintainer skill and license match the pinned UI SDK package', () => {
  const ui = join(packages, 'ui');
  const core = join(ui, 'node_modules/@ui-sdk/core');
  const installed = json(join(core, 'package.json'));
  assert.equal(installed.version, json(join(ui, 'package.json')).dependencies['@ui-sdk/core']);
  assert.equal(installed.license, 'Apache-2.0');
  const upstream = join(core, 'skills/ui-sdk');
  const target = join(repo, '.agents/skills/ui-sdk');
  const list = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1)).sort();
  assert.deepEqual(list(target), [...list(upstream), 'LICENSE'].sort());
  for (const file of list(target)) {
    const source = file === 'LICENSE' ? core : upstream;
    assert.deepEqual(readFileSync(join(target, file)), readFileSync(join(source, file)), file);
  }
});
