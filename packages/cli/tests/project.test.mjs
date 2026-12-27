import test from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createFiles } from '../lib/files.mjs';
import { execute } from '../lib/main.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'publikit-cli-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const add = (name, pkg = {}, dir = root) => {
    const path = join(dir, 'node_modules', name);
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, 'package.json'), JSON.stringify({ name, version: '2.0.0', exports: {}, ...pkg }));
    return path;
  };
  const ui = add('@publikit/ui', {
    exports: { './styles.css': './styles.css' },
    peerDependencies: { react: '^19.0.0' },
    dependencies: { '@ui-sdk/core': '1.0.0' },
  });
  add('@ui-sdk/core', { version: '1.0.0' });
  add('react', { version: '19.3.0' });
  add('tailwindcss', { version: '4.3.0' });
  const catalog = {
    schemaVersion: 1,
    name: '@publikit/ui',
    version: '2.0.0',
    components: [{ id: '@publikit/ui#Button', name: 'Button' }],
    examples: [{ id: 'create-drawer', title: 'Create drawer', recipe: true, files: ['Example.tsx'] }],
  };
  writeFileSync(join(ui, 'publikit.manifest.json'), JSON.stringify(catalog));
  const example = join(ui, 'docs/examples/create-drawer');
  mkdirSync(example, { recursive: true });
  writeFileSync(join(example, 'Example.tsx'), 'export default function Example(){return <button>Save</button>}');
  return { root, ui, add, catalog, call: (...args) => execute(root, args) };
}

test('reads deterministically, writes exclusively and rejects traversal', async (t) => {
  const { root, call } = fixture(t);
  const before = readdirSync(root);
  const search = await call('search', 'create drawer');
  assert.deepEqual(search, await call('search', 'create drawer', '--json'));
  assert.equal(search.matches[0].id, 'create-drawer');
  assert.equal((await call('inspect', '@publikit/ui#Button')).version, '2.0.0');
  const example = await call('recipe', 'create-drawer');
  const preview = await call('styles', 'ui');
  assert.deepEqual(readdirSync(root), before);
  for (const args of [['styles'], ['recipe', 'create-drawer']]) {
    await assert.rejects(call(...args, '--write', '--out', '../escape.css'), { code: 'INVALID_OUTPUT' });
    await call(...args, '--write');
    await assert.rejects(call(...args, '--write'), { code: 'EXISTS' });
  }
  assert.equal(readFileSync(join(root, 'publikit.css'), 'utf8'), preview.css);
  assert.equal(readFileSync(join(root, 'create-drawer/Example.tsx'), 'utf8'), example.files['Example.tsx']);
  await assert.rejects(call('info', '--write'), { code: 'USAGE' });
  await assert.rejects(call('recipe', '../missing'), { code: 'UNKNOWN_EXAMPLE' });
});

test('diagnoses CSS, peer and duplicate SDK problems independently', async (t) => {
  const { root, ui, add, call } = fixture(t);
  const issues = async () => (await call('doctor')).issues.map((item) => item.code);
  writeFileSync(join(root, 'app.css'), '@import "tailwindcss";');
  assert.deepEqual(await issues(), ['MISSING_CSS']);
  await call('styles', '--write');
  assert.deepEqual(await issues(), []);
  add('@ui-sdk/core', { version: '1.0.0' }, ui);
  add('@publikit/other', { version: '1.0.0', peerDependencies: { 'missing-peer': '1.0.0' } });
  const found = await issues();
  for (const code of ['MISSING_PEER', 'PACKAGE_VERSION', 'MISSING_CATALOG', 'DUPLICATE_SDK'])
    assert(found.includes(code), code);
});

test('parses all arguments before creating any output', async (t) => {
  const { root, call } = fixture(t);
  const before = readdirSync(root);
  for (const args of [
    ['recipe', 'create-drawer', '--out', '--write'],
    ['recipe', 'create-drawer', 'typo', '--write'],
    ['styles', '--write', '--write'],
    ['info', 'ui'],
    ['inspect', '@publikit/ui#Button', 'extra'],
    ['verify', 'create-drawer', '--all'],
    ['verify', '--all', '--all'],
    ['--help', '--write'],
  ]) {
    await assert.rejects(call(...args), { code: 'USAGE' }, args.join(' '));
    assert.deepEqual(readdirSync(root), before);
  }
});

test('requires portable file names and checks all recipe file names before writing', async (t) => {
  const { root, ui, call, catalog } = fixture(t);
  const before = readdirSync(root);
  for (const name of ['CON.css', 'lpt1.css', 'aux.copy.css', 'copy.']) {
    await assert.rejects(call('recipe', 'create-drawer', '--write', '--out', name), { code: 'INVALID_OUTPUT' });
  }
  catalog.examples[0].files.push('example.tsx');
  writeFileSync(join(ui, 'publikit.manifest.json'), JSON.stringify(catalog));
  await assert.rejects(call('recipe', 'create-drawer', '--write'), { code: 'INVALID_FILE' });
  assert.deepEqual(readdirSync(root), before);
});

test('reports invalid catalogs with the owning file and keeps valid packages available', async (t) => {
  const { ui, call, catalog, add } = fixture(t);
  const other = add('@publikit/other');
  const file = join(other, 'publikit.manifest.json');
  for (const bad of ['{', JSON.stringify({ ...catalog, name: '@publikit/other', examples: null })]) {
    writeFileSync(file, bad);
    const { issues } = await call('doctor', 'ui');
    assert(issues.some((row) => row.code === 'INVALID_CATALOG' && row.file === file));
    assert.equal((await call('inspect', '@publikit/ui#Button')).name, 'Button');
  }
  writeFileSync(join(ui, 'publikit.manifest.json'), 'null');
  await assert.rejects(call('search', 'drawer'), { code: 'MISSING_CATALOG' });
});

test('doctor continues checking CSS even when a dependency or peer is missing', async (t) => {
  const { call, add } = fixture(t);
  add('@publikit/extra', {
    dependencies: { '@publikit/uninstalled': '2.0.0' },
    peerDependencies: { 'missing-peer': '1.0.0' },
  });
  const { issues } = await call('doctor');
  for (const code of ['MISSING_PEER', 'MISSING_DEPENDENCY', 'MISSING_CSS', 'MISSING_TAILWIND'])
    assert(
      issues.some((item) => item.code === code),
      code,
    );
  assert.deepEqual((await call('styles', 'ui')).imports, ['@publikit/ui']);
  await assert.rejects(call('styles', 'extra'), { code: 'MISSING_DEPENDENCY' });
});

test('doctor distinguishes declarations, comments and strings and checks Tailwind order within a file', async (t) => {
  const { root, call } = fixture(t);
  const inspect = async (text) => {
    writeFileSync(join(root, 'input.css'), text);
    return (await call('doctor')).issues.map((row) => row.code);
  };
  assert.deepEqual(await inspect(`@import 'tailwindcss'; a { content: '@import "@publikit/ui/styles.css"'; }`), [
    'MISSING_CSS',
  ]);
  assert.deepEqual(
    await inspect(`@import url("tailwindcss"); /* @import 'tailwindcss'; */
    @import/**/url( @publikit/ui/styles.css ) layer(components);`),
    [],
  );
  assert.deepEqual(await inspect(`@import '@publikit/ui/styles.css'; @import 'tailwindcss';`), ['CSS_ORDER']);
});

test('CLI emits one JSON envelope, a useful path and a nonzero exit code on bad input', (t) => {
  const { root } = fixture(t);
  const invoke = (...args) => {
    const result = spawnSync(process.execPath, [join(import.meta.dirname, '../bin/publikit.mjs'), ...args, '--json'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.equal(result.stderr, '');
    const { schemaVersion, ok, error } = JSON.parse(result.stdout);
    assert.equal(schemaVersion, 1);
    assert.equal(ok, false);
    return error;
  };
  assert.equal(invoke('styles', 'not-installed').code, 'UNKNOWN_PACKAGE');
  const file = join(root, 'package.json');
  writeFileSync(file, '{');
  const error = invoke('info');
  assert.equal(error.code, 'INVALID_JSON');
  assert.equal(error.file, file);
});

test('lookup by a lowercase export name also finds PascalCase components', async (t) => {
  const { ui, call, catalog } = fixture(t);
  catalog.components.push({ id: '@publikit/ui#ExpandableDrawer', name: 'ExpandableDrawer' });
  writeFileSync(join(ui, 'publikit.manifest.json'), JSON.stringify(catalog));
  assert.equal((await call('search', 'expandabledrawer')).matches[0]?.id, '@publikit/ui#ExpandableDrawer');
});

test('resolves the SDK core from SDK React as well as the app and checks host ranges', async (t) => {
  const { root, ui, add, call } = fixture(t);
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies: { '@publikit/ui': '^3.0.0' } }));
  const pkg = JSON.parse(readFileSync(join(ui, 'package.json'), 'utf8'));
  pkg.dependencies['@ui-sdk/react'] = '1.0.0';
  writeFileSync(join(ui, 'package.json'), JSON.stringify(pkg));
  const react = add('@ui-sdk/react', { version: '1.0.0', peerDependencies: { '@ui-sdk/core': '^1.0.0' } }, ui);
  add('@ui-sdk/core', { version: '1.0.0' }, react);
  const { issues } = await call('doctor');
  assert(issues.some(({ code }) => code === 'DUPLICATE_SDK'));
  assert(issues.some(({ code }) => code === 'PACKAGE_VERSION'));
});

test('rejects ambiguous recipe IDs before choosing a package or writing files', async (t) => {
  const { root, add, catalog, call } = fixture(t);
  const base = add('@publikit/other');
  writeFileSync(
    join(base, 'publikit.manifest.json'),
    JSON.stringify({
      ...catalog,
      name: '@publikit/other',
      components: [],
    }),
  );
  const before = readdirSync(root);
  await assert.rejects(call('recipe', 'create-drawer', '--write'), { code: 'DUPLICATE_EXAMPLE' });
  assert.deepEqual(readdirSync(root), before);
});

test('reports mismatched catalogs against the actual manifest', async (t) => {
  const { ui, call, catalog } = fixture(t);
  const file = join(ui, 'publikit.manifest.json');
  writeFileSync(file, JSON.stringify({ ...catalog, version: '0.0.1' }));
  const { issues } = await call('doctor');
  assert(issues.some((row) => row.code === 'CATALOG_MISMATCH' && row.file === file));
});

test('cleans up files from an interrupted recipe write and preserves unrelated files', (t) => {
  const { root } = fixture(t);
  const before = readdirSync(root);
  assert.throws(() => createFiles(root, 'example', { 'Example.tsx': 'first', 'records.ts': null }), {
    code: 'ERR_INVALID_ARG_TYPE',
  });
  assert.deepEqual(readdirSync(root), before);
});
test('styles only suggests the palette when the requested dependency tree includes UI', async (t) => {
  const { add, call } = fixture(t);
  add('@publikit/liquid-glass', { exports: { './styles.css': './styles.css' } });
  add('@publikit/dynamicbar', { dependencies: { '@publikit/ui': '2.0.0', '@publikit/liquid-glass': '2.0.0' } });
  const glass = await call('styles', 'liquid-glass');
  assert.deepEqual(glass.imports, ['@publikit/liquid-glass']);
  assert.equal(glass.theme.palette, '');
  assert.equal((await call('styles', 'dynamicbar')).theme.palette, '@import "@publikit/ui/palette.css";');
});
