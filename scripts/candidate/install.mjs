import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, isAbsolute } from 'node:path';
import { json, repo, run } from '../workspace.mjs';
import { peerVersions } from '../baseline/consumer.mjs';
import { startRegistry } from './registry.mjs';

export const npm =
  process.platform === 'win32'
    ? [
        process.execPath,
        join(dirname(run(repo, 'where.exe', 'npm.cmd').split(/\r?\n/)[0]), 'node_modules/npm/bin/npm-cli.js'),
      ]
    : ['npm'];

export async function client(dir, manager, args) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(npm_|pnpm_|bun_config_|node_auth_token|node_path|node_options)/i.test(key),
    ),
  );
  Object.assign(env, {
    NPM_CONFIG_USERCONFIG: join(dir, 'empty.npmrc'),
    NPM_CONFIG_GLOBALCONFIG: join(dir, 'empty-global.npmrc'),
    // Keep the install cache outside Vite's project tree and dependency scan.
    BUN_INSTALL_CACHE_DIR: dir + '-cache',
    OPENUI_TELEMETRY_DISABLED: '1',
  });
  const [cmd, ...prefix] = manager === 'npm' ? npm : [manager];
  const result = await promisify(execFile)(cmd, [...prefix, ...args], {
    cwd: dir,
    env,
    windowsHide: true,
    timeout: 300000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return result.stdout.trim();
}

export function assertInside(dir, path) {
  const sub = relative(realpathSync(dir), realpathSync(path));
  assert(!isAbsolute(sub) && !sub.startsWith('..'), 'Dependency outside fixture: ' + path);
}

// Walk from each actual importer. A transitive dependency need not exist at the app root.
export function installedGraph(dir, manifests, roots) {
  const found = new Map();
  function visit(parent, name) {
    const from = createRequire(join(parent, 'package.json'));
    const path = from.resolve.paths(name).map(root => join(root, name)).find(existsSync);
    assert(path, 'Missing dependency ' + name + ' from ' + parent);
    assertInside(dir, path);
    const location = realpathSync(path);
    if (found.has(name)) {
      assert.equal(location, found.get(name), 'Duplicate ' + name);
      return;
    }
    found.set(name, location);
    const pkg = manifests.get(name);
    assert(pkg, 'Unexpected dependency ' + name);
    const actual = json(join(location, 'package.json'));
    assert.equal(actual.name, name);
    assert.equal(actual.version, pkg.version);
    assert.deepEqual(actual.exports, pkg.exports);
    for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies })) {
      if (dep.startsWith('@publikit/')) visit(location, dep);
    }
  }
  for (const name of roots) visit(dir, name);
  assert.deepEqual(new Set(found.keys()), new Set(manifests.keys()));
  return found;
}

export async function install(dir, manager, rows, optional, options = {}) {
  const { registry: localRegistry, single, allPeers = false } = options;
  mkdirSync(dir);
  const registry = localRegistry ?? await startRegistry(rows);
  try {
    assert.match(registry.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    registry.downloads.clear();
    const manifests = new Map([...rows].map(([name, row]) => [name, row.archive.manifest]));
    const deps = peerVersions(manifests, { types: !single, optional: allPeers });
    const roots = single ? [single] : [...manifests.keys()];
    for (const name of roots) deps[name] = manifests.get(name).version;
    if (allPeers && manifests.has('@publikit/media')) {
      deps['@videojs/react'] = manifests.get('@publikit/media').dependencies['@videojs/react'];
    }
    if (!single) {
      for (const key of ['typescript', 'vite', 'tailwindcss', '@tailwindcss/vite']) {
        const { name, version } = json(join(repo, 'node_modules', key, 'package.json'));
        deps[key] = name === key ? version : 'npm:' + name + '@' + version;
      }
    }
    if (optional) {
      deps.recharts = json(join(repo, 'node_modules/recharts/package.json')).version;
    }
    const pkg = { name: 'candidate-consumer', private: true, type: 'module', dependencies: deps };
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
    writeFileSync(
      join(dir, '.npmrc'),
      'registry=https://registry.npmjs.org/\n@publikit:registry=' + registry.url + '\n',
    );
    writeFileSync(join(dir, 'bunfig.toml'), '[install.scopes]\n"@publikit" = "' + registry.url + '"\n');
    // Each consumer must fetch its own archives, even when waves share a server.
    const flags = {
      npm: ['--install-strategy=linked', '--no-audit', '--no-fund', '--cache=' + dir + '-cache'],
      pnpm: ['--node-linker=isolated', '--store-dir=' + dir + '-store', '--reporter=append-only'],
      bun: ['--linker=isolated', '--no-progress'],
    };
    await client(dir, manager, ['install', '--ignore-scripts', ...flags[manager]]);
    assert.deepEqual(registry.rejected, []);
    assert.deepEqual(
      registry.downloads,
      new Set(rows.keys()),
      manager + ' did not fetch the exact set of local archives',
    );
    installedGraph(dir, manifests, roots);
    const from = createRequire(join(dir, 'package.json'));
    for (const pkg of manifests.values()) {
      for (const [name, meta] of Object.entries(pkg.peerDependenciesMeta ?? {})) {
        if (!meta.optional) continue;
        const found = from.resolve.paths(name).map(root => join(root, name)).find(existsSync);
        if (deps[name]) {
          assert(found, 'Missing optional peer ' + name);
          assertInside(dir, found);
          assert.equal(json(join(found, 'package.json')).version, deps[name]);
        } else assert(!found, 'Unexpected optional peer ' + name);
      }
    }
    return deps;
  } finally {
    if (!localRegistry) registry.close();
  }
}
