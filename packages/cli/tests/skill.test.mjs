import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'publikit-project-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(import.meta.dirname, '..');
  const cli = join(root, 'node_modules/@publikit/cli');
  for (const part of ['bin', 'lib']) cpSync(join(source, part), join(cli, part), { recursive: true });
  // Keep fixture dependencies local even in an isolated install.
  cpSync(join(source, 'node_modules/semver'), join(cli, 'node_modules/semver'), { dereference: true, recursive: true });
  const project = join(root, 'project');
  mkdirSync(project);
  const bundle = join(cli, 'skills/publikit');
  mkdirSync(bundle, { recursive: true });
  function version(v, body = 'Public API') {
    writeFileSync(join(cli, 'package.json'), JSON.stringify({ name: '@publikit/cli', version: v }));
    writeFileSync(join(bundle, 'SKILL.md'), '---\nname: publikit\ndescription: Read public APIs\n---\n' + body + '\n');
    writeFileSync(join(project, 'package.json'), JSON.stringify({ devDependencies: { '@publikit/cli': v } }));
  }
  version('1.0.0');
  const from = (cwd, ...args) => {
    const result = spawnSync(process.execPath, [join(cli, 'bin/publikit.mjs'), 'skill', ...args, '--json'], {
      cwd, encoding: 'utf8',
    });
    assert.equal(result.stderr, '');
    const data = JSON.parse(result.stdout);
    assert.equal(result.status, data.ok ? 0 : 1);
    return data;
  };
  const file = join(project, '.agents/skills/publikit/SKILL.md');
  return { root, project, from, invoke: (...args) => from(project, ...args), version, file, read: () => readFileSync(file, 'utf8') };
}

test('an incomplete archive cannot substitute a skill from the host checkout', (t) => {
  const { root, invoke, file } = fixture(t);
  rmSync(join(root, 'node_modules/@publikit/cli/skills/publikit/SKILL.md'));
  const host = join(root, 'skills/publikit');
  mkdirSync(host, { recursive: true });
  writeFileSync(join(host, 'SKILL.md'), 'Host instructions');
  assert.equal(invoke('install').error.code, 'MISSING_SKILL');
  assert(!existsSync(file));
});

test('a hoisted binary manages only the declaring workspace root or member', (t) => {
  const { root, project, from, file } = fixture(t);
  const declare = (cwd, extra) => writeFileSync(join(cwd, 'package.json'), JSON.stringify(extra));
  declare(root, { workspaces: ['project'] });
  assert.equal(from(root, 'install').error.code, 'LOCAL_CLI_REQUIRED');
  assert.equal(from(project, 'install').changed, true);
  assert(!existsSync(join(root, '.agents')));
  declare(root, { workspaces: ['project'], dependencies: { '@publikit/cli': '1.0.0' } });
  declare(project, { peerDependencies: { '@publikit/cli': '*' } });
  assert.equal(from(root, 'install').changed, true);
  assert.equal(from(root, 'check').ok, true);
  for (const action of ['install', 'check', 'update']) {
    assert.equal(from(project, action).error.code, 'LOCAL_CLI_REQUIRED');
  }
  assert(existsSync(file));
});

test('skill commands resolve the declared CLI, detect version and content drift, and preserve current copies', (t) => {
  const { invoke, read, file, version, project } = fixture(t);
  for (const action of ['check', 'update']) assert.equal(invoke(action).error.code, 'SKILL_MISSING');
  for (const args of [[], ['install', '--write'], ['update', '--force'], ['check', 'extra'], ['delete']])
    assert.equal(invoke(...args).error.code, 'USAGE');
  assert(!existsSync(join(project, '.agents')));
  assert.equal(invoke('install').changed, true);
  const initial = read();
  assert.equal(invoke('check').version, '1.0.0');
  assert.equal(invoke('install').changed, false);
  version('1.1.0');
  assert.equal(invoke('check').error.code, 'SKILL_OUTDATED');
  assert.equal(invoke('install').error.code, 'SKILL_OUTDATED');
  assert.equal(read(), initial);
  assert.equal(invoke('update').changed, true);
  version('1.1.0', 'Updated guide');
  assert.equal(invoke('check').error.code, 'SKILL_OUTDATED');
  assert.equal(invoke('update').changed, true);
  assert.match(read(), /Updated guide/);
  const windows = read().replaceAll('\n', '\r\n');
  writeFileSync(file, windows);
  assert.equal(invoke('check').ok, true);
  assert.equal(invoke('update').changed, false);
  assert.equal(read(), windows);
});

test('skill never overwrites edits or unmanaged files, even on an upgrade', (t) => {
  const { invoke, file, read, version } = fixture(t);
  invoke('install');
  const initial = read();
  version('2.0.0');
  for (const text of ['Host instructions', '', initial.replace('Public API', 'Custom API'), initial + 'extra']) {
    writeFileSync(file, text);
    for (const action of ['install', 'update', 'check']) assert.equal(invoke(action).error.code, 'SKILL_CONFLICT');
    assert.equal(read(), text);
  }
});

test('skill rejects directory links and a CLI undeclared by the target project', (t) => {
  const { root, project, invoke } = fixture(t);
  symlinkSync(root, join(project, '.agents'), 'junction');
  for (const action of ['install', 'update', 'check']) assert.equal(invoke(action).error.code, 'UNSAFE_PATH');
  assert(!existsSync(join(root, 'skills')));
  writeFileSync(join(project, 'package.json'), '{}');
  assert.equal(invoke('install').error.code, 'LOCAL_CLI_REQUIRED');
});
