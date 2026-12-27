import assert from 'node:assert/strict';
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createRequire } from 'node:module';
import { json, libraries, packages, repo, run } from '../workspace.mjs';
import { stylesheet, theme } from '../../packages/cli/lib/styles.mjs';
import { version } from '../pack.mjs';

export function installNpm(dir, ...extra) {
  const args = [
    'install',
    '--no-audit',
    '--no-fund',
    '--ignore-scripts',
    '--registry=https://registry.npmjs.org',
    ...extra,
  ];
  if (process.platform === 'win32') {
    const npm = run(repo, 'where.exe', 'npm.cmd').split(/\r?\n/)[0];
    run(dir, process.execPath, join(dirname(npm), 'node_modules/npm/bin/npm-cli.js'), ...args);
  } else run(dir, 'npm', ...args);
}

export function peerVersions(manifests, { types = true, optional = false } = {}) {
  const dependencies = {};
  for (const [name, pkg] of manifests) {
    const base = join(packages, name.slice(10));
    for (const dep of Object.keys(pkg.peerDependencies ?? {})) {
      if (dep.startsWith('@publikit/') || (!optional && pkg.peerDependenciesMeta?.[dep]?.optional)) continue;
      const local = join(base, 'node_modules', dep, 'package.json');
      dependencies[dep] = json(existsSync(local) ? local : join(repo, 'node_modules', dep, 'package.json')).version;
    }
  }
  if (types) {
    for (const dep of ['@types/react', '@types/react-dom'])
      dependencies[dep] = json(join(repo, 'node_modules', dep, 'package.json')).version;
  }
  return dependencies;
}

export function installConsumer(scratch, archives, manager, minimumAge) {
  const dir = join(scratch, manager);
  mkdirSync(dir);
  const manifests = libraries();
  const dependencies = peerVersions(manifests);
  const files = {};
  for (const [name, path] of archives) files[name] = 'file:' + relative(dir, path).replaceAll('\\', '/');
  const manifest = {
    name: 'publikit-consumer',
    private: true,
    type: 'module',
    dependencies: { ...dependencies, ...files },
  };
  if (manager === 'bun') manifest.overrides = files;
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest, null, 2));
  const flags = ['--ignore-scripts', '--registry=https://registry.npmjs.org'];
  if (manager === 'npm') installNpm(dir);
  else run(dir, 'bun', 'install', '--linker=isolated', '--minimum-release-age=' + minimumAge, ...flags);
  const resolveFrom = (path) => createRequire(join(path, 'package.json')).resolve;
  const root = resolveFrom(dir);
  assert.throws(() => root('recharts'), /Cannot find module/);
  assert.throws(() => root('@openuidev/lang-core'), /Cannot find module/);
  run(
    dir,
    process.execPath,
    '--input-type=module',
    '-e',
    `
    import {validateLayout} from '@publikit/generative/schema';
    const result = validateLayout({type:'Report',sections:[{type:'Metric',source:'total'}]},
      [{type:'Metric',key:'total',description:'Total'}]);
    if (result.status !== 'ready') throw Error('Standalone schema validation failed');
  `,
  );
  const entries = [];
  const installed = join(dir, 'node_modules');
  const seen = new Map();
  for (const [name, pkg] of manifests) {
    const base = realpathSync(join(installed, name));
    const resolve = resolveFrom(base);
    const actual = json(join(base, 'package.json'));
    assert.equal(actual.version, version);
    const catalog = json(join(base, 'publikit.manifest.json'));
    assert.equal(catalog.version, version);
    assert.equal(catalog.name, name);
    assert.equal(catalog.schemaVersion, 1);
    if (pkg.bin?.publikit) {
      const invoke = (...args) =>
        JSON.parse(run(dir, process.execPath, join(base, pkg.bin.publikit), ...args, '--json'));
      assert.equal(invoke('info').packages.length, manifests.size);
      assert.equal(invoke('search', 'filtered list').matches[0].id, 'filtered-list');
      const drawer = invoke('inspect', '@publikit/ui#ExpandableDrawer');
      assert(drawer.props.some((item) => item.required && item.name === 'storageKey'));
      assert(drawer.slots.includes('footer'));
      assert(drawer.subcomponents.includes('DrawerSection'));
      assert(invoke('recipe', 'list-detail').files['records.ts']);
    }
    for (const key of Object.keys(pkg.exports)) {
      if (key === './i18n/*.json') {
        for (const lang of ['ar', 'en', 'tr']) json(root(name + '/i18n/' + lang + '.json'));
      } else entries.push(name + key.slice(1));
    }
    for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })) {
      if (dep.startsWith('@publikit/')) {
        const linked = resolve
          .paths(dep)
          .map((dir) => join(dir, dep))
          .find(existsSync);
        assert.equal(realpathSync(linked), realpathSync(join(installed, dep)), name + ' resolved a duplicate ' + dep);
      }
      if (!['react', 'react-dom', '@ui-sdk/react', '@ui-sdk/core'].includes(dep)) continue;
      const id = resolve(dep === '@ui-sdk/react' ? '@ui-sdk/react/button' : dep);
      assert.equal(id, seen.get(dep) ?? id, name + ' resolved a duplicate ' + dep);
      seen.set(dep, id);
    }
  }
  assert.equal(seen.size, 4);
  run(
    dir,
    process.execPath,
    '--input-type=module',
    '-e',
    'import {accessSync} from "node:fs"; for(const e of ' +
      JSON.stringify(entries) +
      ')accessSync(new URL(import.meta.resolve(e)))',
  );
  const css = join(dir, 'app.css');
  const uiOnly = join(dir, 'ui.css');
  const styles = (names) =>
    [theme.layers, theme.base, stylesheet(names, manifests).css, theme.palette, theme.dark].join('\n');
  writeFileSync(css, styles(manifests.keys()));
  writeFileSync(uiOnly, styles(['ui']));
  const filesToCheck = [...manifests.values()].flatMap((pkg) =>
    Object.entries(pkg.exports)
      .filter(([key, entry]) => entry.import && key !== './chart')
      .map(([key]) => 'import "' + pkg.name + key.slice(1) + '";'),
  );
  writeFileSync(
    join(dir, 'check.ts'),
    [...filesToCheck, "import {useLatestRef} from '@publikit/hooks';", 'void useLatestRef;'].join('\n'),
  );
  run(
    dir,
    process.execPath,
    join(repo, 'node_modules/typescript/bin/tsc6'),
    '--noEmit',
    '--skipLibCheck',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--target',
    'es2022',
    '--noUncheckedSideEffectImports',
    'check.ts',
  );
  return { dir, css, uiOnly, hooksVersion: json(join(installed, '@publikit/hooks/package.json')).version };
}
