import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function envelope(status, result) {
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.ok, status === 0);
  if (status !== 0) {
    assert.equal(status, 1);
    for (const field of ['code', 'message', 'file']) assert.equal(typeof result.error[field], 'string');
  }
  return result;
}

// Both released and candidate readers must understand catalogs produced by the other build.
export async function checkReader(reader, app, names, version) {
  const cli = join(reader, 'node_modules/@publikit/cli');
  const { project, readExample } = await import(pathToFileURL(join(cli, 'lib/project.mjs')));
  const context = project(app);
  assert.deepEqual(context.issues, []);
  assert.deepEqual([...context.catalogs.keys()].sort(), [...names].sort());
  for (const { id } of context.examples) assert(Object.keys(readExample(context, id).files).length, id);
  function invoke(status, ...args) {
    const result = spawnSync(process.execPath, [join(cli, 'bin/publikit.mjs'), ...args, '--json'],
      { cwd: app, encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, status, args.join(' ') + ' ' + result.stderr + result.stdout.slice(0, 300));
    return envelope(status, JSON.parse(result.stdout));
  }
  const { packages } = invoke(0, 'info');
  assert.deepEqual(packages.map(row => row.name).sort(), [...names].sort());
  assert(packages.every(row => row.version === version && Array.isArray(row.styles)));
  const hit = invoke(0, 'search', 'list detail').matches[0];
  assert.equal(hit.id, 'list-detail');
  assert.equal(typeof invoke(0, 'recipe', hit.id).files['Example.tsx'], 'string');
  const drawer = invoke(0, 'inspect', '@publikit/ui#ExpandableDrawer');
  assert.equal(drawer.version, version);
  assert(drawer.props.some(prop => prop.name === 'storageKey' && prop.required));
  assert(invoke(0, 'styles', 'generative').css.includes('@publikit/ui/styles.css'));
  assert.equal(invoke(1, 'inspect', '@publikit/ui#MissingForContractTest').error.code, 'UNKNOWN_COMPONENT');
  return context.examples.length;
}
