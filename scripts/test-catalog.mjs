import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { installConsumer, installNpm } from './baseline/consumer.mjs';
import { buildArchives, readArtifacts } from './pack.mjs';
import { siteCatalog } from './site-catalog.mjs';
import { json, repo, run } from './workspace.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'publikit-catalog-'));
try {
  const args = process.argv.slice(2);
  assert(!args.length || (args.length === 2 && args[0] === '--artifacts'), 'Expected --artifacts <path>');
  const builds = args.length ? readArtifacts(args[1], scratch) : buildArchives(scratch);
  const archives = new Map([...builds].map(([name, item]) => [name, item.path]));
  verifyBeta(archives);
  const { dir } = installConsumer(scratch, archives, 'npm', 0);
  const tools = [
    'typescript',
    'vite',
    '@playwright/test',
    '@tailwindcss/vite',
    'tailwindcss',
    'recharts',
    '@tanstack/react-query',
    'date-fns',
    'lucide-react',
  ];
  installNpm(
    dir,
    ...tools.map((name) => {
      const pkg = json(join(repo, 'node_modules', name, 'package.json'));
      return name + '@' + (pkg.name === name ? '' : 'npm:' + pkg.name + '@') + pkg.version;
    }),
  );
  const require = createRequire(join(dir, 'package.json'));
  const cli = join(dir, 'node_modules/@publikit/cli');
  assert(!existsSync(join(cli, 'workspace.mjs')), 'Archive must not load a checkout adapter');
  assert.equal(
    readFileSync(join(cli, 'skills/publikit/SKILL.md'), 'utf8'),
    readFileSync(join(repo, 'skills/publikit/SKILL.md'), 'utf8'),
    'Installed CLI skill differs from the source',
  );
  assert.match(readFileSync(join(cli, 'README.md'), 'utf8'), /\(\.\/skills\/publikit\/SKILL\.md\)/);
  const { project, readExample } = require(join(cli, 'lib/project.mjs'));
  const { typeCheck } = require(join(cli, 'lib/verify.mjs'));
  const context = project(dir);
  assert.deepEqual(context.issues, []);
  const web = siteCatalog();
  for (const pkg of web.packages) {
    assert.deepEqual(context.catalogs.get(pkg.name), pkg, pkg.name + ' installed API differs from the website');
  }
  for (const [id, files] of Object.entries(web.sources)) {
    assert.deepEqual(readExample(context, id).files, files, id + ' installed source differs from the website');
  }
  console.log('Verified website parity with', context.catalogs.size, 'installed catalogs and', Object.keys(web.sources).length, 'examples');
  const ts = require('typescript');
  const { execute } = require(join(cli, 'lib/main.mjs'));
  const checkbox = await execute(dir, ['inspect', '@publikit/ui#Checkbox']);
  assert.match(checkbox.guidance.state, /indeterminate/);
  assert.match(checkbox.guidance.state, /next === true/);
  const tasks = json(join(repo, 'evals/coding-agents/tasks.json'));
  assert.equal(tasks.length, 12);
  for (const task of tasks) {
    const hit = (await execute(dir, ['search', task.query])).matches[0];
    assert.equal(hit?.id, task.expected, task.id + ' search');
  }
  console.log('Search matches', tasks.length);
  const examples = context.examples.map((item) => readExample(context, item.id));
  const ids = new Set(examples.map((row) => row.id));
  assert.equal(ids.size, examples.length);
  for (const item of context.components)
    assert(item.examples.length && item.examples.every((id) => ids.has(id)), item.id);
  for (const row of examples)
    for (const [file, code] of Object.entries(row.files)) {
      const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest);
      for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
        const specifier = statement.moduleSpecifier?.text;
        if (!specifier?.startsWith('@publikit/')) continue;
        const name = specifier.split('/').slice(0, 2).join('/');
        assert(row.dependencies.includes(name), row.id + ' dependency ' + name);
        const key = '.' + specifier.slice(name.length);
        const entries = Object.keys(context.manifests.get(name).exports);
        assert(
          entries.some(
            (entry) =>
              entry === key ||
              (entry.includes('*') && key.startsWith(entry.split('*')[0]) && key.endsWith(entry.split('*')[1])),
          ),
          row.id + ' public import ' + specifier,
        );
      }
    }
  console.log({
    packages: context.catalogs.size,
    entries: context.components.length,
    ...typeCheck(ts, dir, examples),
  });
  const invoke = (...args) => JSON.parse(run(dir, process.execPath, join(cli, 'bin/publikit.mjs'), ...args, '--json'));
  const installedSkill = invoke('skill', 'install');
  assert.equal(installedSkill.changed, true);
  assert.equal(invoke('skill', 'check').version, json(join(cli, 'package.json')).version);
  assert.equal(invoke('skill', 'update').changed, false);
  assert(readFileSync(join(dir, installedSkill.file), 'utf8').startsWith(readFileSync(join(cli, 'skills/publikit/SKILL.md'), 'utf8')));
  const recipe = invoke('recipe', 'list-detail', '--write');
  for (const file of recipe.created)
    assert.equal(readFileSync(join(dir, file), 'utf8'), recipe.files[file.split('/')[1]]);
  const result = invoke('verify', '--all');
  checkRecipes(context, result);
  assert(result.build);
  console.log(result);
} finally {
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
}

function checkRecipes(context, result) {
  const expected = context.examples.filter((row) => row.recipe).map((row) => row.id);
  assert(expected.includes('switch-layout'));
  assert.deepEqual(result.behaviors, expected);
}

// Future waves are absent here, including their transitive packages.
function verifyBeta(archives) {
  const dir = join(scratch, 'beta');
  mkdirSync(dir);
  const names = ['utils', 'hooks', 'ui', 'rulebuilder', 'filtersbar', 'views', 'generative', 'cli'].map(
    (name) => '@publikit/' + name,
  );
  const dependencies = Object.fromEntries(
    names.map((name) => [name, 'file:' + relative(dir, archives.get(name)).replaceAll('\\', '/')]),
  );
  for (const name of [
    'react',
    'react-dom',
    '@types/react',
    '@types/react-dom',
    'date-fns',
    'lucide-react',
    'recharts',
    'tailwindcss',
    '@tailwindcss/vite',
    'vite',
    '@playwright/test',
    'typescript',
  ]) {
    const pkg = json(join(repo, 'node_modules', name, 'package.json'));
    dependencies[name] = (pkg.name === name ? '' : 'npm:' + pkg.name + '@') + pkg.version;
  }
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'publikit-beta-consumer', private: true, type: 'module', dependencies }),
  );
  installNpm(dir);
  const require = createRequire(join(dir, 'package.json'));
  const cli = join(dir, 'node_modules/@publikit/cli');
  const { project, readExample } = require(join(cli, 'lib/project.mjs'));
  const { typeCheck } = require(join(cli, 'lib/verify.mjs'));
  const context = project(dir);
  assert.deepEqual(context.issues, []);
  assert.deepEqual([...context.catalogs.keys()].sort(), names.sort());
  for (const row of context.examples)
    for (const dep of row.dependencies)
      assert(dependencies[dep], row.id + ' requires ' + dep + ' outside the first beta');
  const examples = context.examples.map((item) => readExample(context, item.id));
  console.log('First beta', typeCheck(require('typescript'), dir, examples));
  const result = JSON.parse(run(dir, process.execPath, join(cli, 'bin/publikit.mjs'), 'verify', '--all', '--json'));
  checkRecipes(context, result);
  console.log('First beta recipes', result.behaviors);
}
