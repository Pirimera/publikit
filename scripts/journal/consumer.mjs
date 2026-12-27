import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { repo, run, json } from '../workspace.mjs';
import { buildArchives, readArtifacts, version } from '../pack.mjs';
import { installNpm } from '../baseline/consumer.mjs';

export const source = join(repo, 'examples/field-journal');
export const web = join(repo, 'apps/web');

export function prepareConsumer(scratch, argv) {
  const [option, value] = argv;
  assert(
    !argv.length || (argv.length === 2 && ['--artifacts', '--published'].includes(option)),
    'Expected --artifacts <path> or --published <exact version>',
  );
  const published = option === '--published';
  if (published) assert(/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(value), 'Supply an exact published version');
  const release = published ? value : version;
  const builds = published
    ? null
    : option === '--artifacts'
      ? readArtifacts(resolve(value), scratch)
      : buildArchives(scratch);
  const dir = join(scratch, 'consumer');
  mkdirSync(dir);
  const location = relative(repo, dir);
  assert(isAbsolute(location) || location.startsWith('..' + sep), 'Consumer must be outside the workspace');
  for (const file of ['src', 'index.html', 'vite.config.ts', 'tsconfig.json']) {
    cpSync(join(source, file), join(dir, file), { recursive: true });
  }
  const pkg = json(join(source, 'package.json'));
  for (const section of [pkg.dependencies, pkg.devDependencies]) {
    for (const name of Object.keys(section)) {
      if (!name.startsWith('@publikit/')) continue;
      if (!published) assert.equal(section[name], version, name + ' example version');
      section[name] = published ? release : 'file:' + relative(dir, builds.get(name).path).replaceAll('\\', '/');
    }
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
  installNpm(dir);
  const require = createRequire(join(dir, 'package.json'));
  assert.throws(() => require.resolve('@openuidev/lang-core'), /Cannot find module/);
  const cli = (...args) => {
    const result = JSON.parse(
      run(dir, process.execPath, join(dir, 'node_modules/@publikit/cli/bin/publikit.mjs'), ...args, '--json'),
    );
    assert.equal(result.schemaVersion, 1);
    assert(result.ok);
    return result;
  };
  const info = cli('info');
  for (const item of info.packages) {
    assert.equal(item.version, release);
    assert(existsSync(join(dir, 'node_modules', item.name, 'publikit.manifest.json')));
  }
  const hit = cli('search', 'list detail').matches[0];
  assert.equal(hit.id, 'list-detail');
  const drawer = cli('inspect', '@publikit/ui#ExpandableDrawer');
  assert(drawer.props.some((prop) => prop.name === 'storageKey' && prop.required));
  assert(drawer.slots.includes('footer') && drawer.subcomponents.includes('DrawerSection'));
  const recipe = cli('recipe', hit.id, '--write', '--out', 'starter');
  assert.deepEqual(recipe.created.sort(), ['starter/Example.tsx', 'starter/records.ts']);
  for (const [file, code] of Object.entries(recipe.files))
    assert.equal(readFileSync(join(dir, 'starter', file), 'utf8'), code);
  const styles = cli('styles', 'generative', '--write');
  assert.equal(styles.css, readFileSync(join(source, 'publikit.css'), 'utf8').replaceAll('\r\n', '\n'));
  assert.deepEqual(cli('doctor').issues, []);
  const typed = run(dir, process.execPath, join(dir, 'node_modules/typescript/bin/tsc6'), '--noEmit', '--listFiles');
  for (const name of recipe.created)
    assert(typed.replaceAll('\\', '/').includes('/' + name), name + ' was not checked');
  assert.deepEqual(cli('verify', hit.id).behaviors, [hit.id]);
  console.log(
    'Installed',
    release,
    info.packages.length,
    'packages. CLI search, inspect, copy, types, styles, doctor and behavior passed.',
  );
  return dir;
}

export function buildExample(dir, outDir) {
  const base = dir === source ? repo : dir;
  if (dir === source) run(dir, process.execPath, join(repo, 'node_modules/typescript/bin/tsc6'), '--noEmit');
  run(
    dir,
    process.execPath,
    join(base, 'node_modules/vite/bin/vite.js'),
    'build',
    '--outDir',
    outDir,
    '--logLevel',
    'error',
  );
}
