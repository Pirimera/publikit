import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { build } from 'vite';
import { client } from '../candidate/install.mjs';
import { publicPaths } from './plan.mjs';

export async function singlePackage(dir, manager, pkg) {
  if (pkg.bin?.publikit) {
    const cli = async (...args) => JSON.parse(await client(dir, manager.name,
      [...manager.exec, 'publikit', ...args, '--json']));
    const info = await cli('info');
    assert.deepEqual(info.packages.map(item => item.name), [pkg.name]);
    assert.equal((await cli('skill', 'install')).changed, true);
    assert.equal((await cli('skill', 'check')).ok, true);
    return { cli: true, skill: true };
  }
  // The build harness lives outside the application. Import only public paths
  // that a user can reach without installing any optional peer.
  const imports = publicPaths(pkg);
  assert(imports.includes(pkg.name));
  const input = join(dir, 'main.js');
  writeFileSync(input, imports.map((key, i) => key.endsWith('.css')
    ? 'import ' + JSON.stringify(key) + ';'
    : 'import * as api' + i + ' from ' + JSON.stringify(key) + '; console.log(Object.keys(api' + i + '));'
  ).join('\n'));
  const result = await build({
    root: dir, configFile: false, envDir: false, publicDir: false, logLevel: 'error',
    build: { write: false, minify: false, rolldownOptions: { input, onwarn(warning, warn) {
      if (warning.code === 'UNRESOLVED_IMPORT') throw Error(warning.message);
      warn(warning);
    } } },
  });
  assert(result.output.some(file => file.type === 'chunk' && file.isEntry));
  if (pkg.exports['./styles.css']) assert(result.output.some(file => file.fileName.endsWith('.css')));
  return { imports };
}
