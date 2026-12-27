import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { json, libraries, repo, run } from './workspace.mjs';
import { source } from './project.mjs';
import { peerVersions } from './baseline/consumer.mjs';
import { client } from './candidate/install.mjs';
import { checkInstalledTools } from './candidate/consumer.mjs';

const scratch = mkdtempSync(join(realpathSync.native(tmpdir()), 'publikit-workspace-'));
const root = join(scratch, 'host');
const vendor = join(root, 'vendor/publikit');
const manifests = libraries();
const read = (file) => readFileSync(file, 'utf8');

try {
  // Mirror the checked-out revision offline. Keep its verified upstream and
  // overlay the working files so a local test includes pending changes.
  const origin = source();
  run(scratch, 'git', 'clone', '--quiet', '--no-hardlinks', '--no-checkout', repo, vendor);
  run(vendor, 'git', 'remote', 'set-url', 'origin', 'https://' + origin.repository + '.git');
  assert.equal(run(vendor, 'git', 'rev-parse', 'HEAD'), origin.commit);
  // Use a real isolated Bun install. Only the package directories are members.
  const files = run(repo, 'git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard',
    '--', 'packages', 'catalog', 'scripts', 'skills/publikit', '.changeset/config.json', 'package.json', '.gitignore');
  for (const file of files.split('\0').filter(Boolean)) {
    if (!existsSync(join(repo, file))) continue;
    mkdirSync(dirname(join(vendor, file)), { recursive: true });
    copyFileSync(join(repo, file), join(vendor, file));
  }
  const dependencies = peerVersions(manifests);
  for (const name of manifests.keys()) dependencies[name] = 'workspace:*';
  const compiler = json(join(repo, 'node_modules/typescript/package.json'));
  dependencies.typescript = 'npm:' + compiler.name + '@' + compiler.version;
  writeFileSync(join(root, 'package.json'), JSON.stringify({
    name: 'workspace-consumer', private: true, workspaces: ['vendor/publikit/packages/*'], dependencies,
  }));
  const install = ['install', '--linker=isolated', '--ignore-scripts', '--no-progress'];
  await client(root, 'bun', install);
  await client(root, 'bun', [...install, '--frozen-lockfile']);
  const cli = join(root, 'node_modules/@publikit/cli/bin/publikit.mjs');
  const invoke = (...args) => {
    try {
      return JSON.parse(run(root, process.execPath, cli, ...args, '--json'));
    } catch (error) {
      console.error(error.stdout || error.message);
      throw error;
    }
  };
  const rows = new Map([...manifests].map(([name, manifest]) => [name, { archive: { manifest } }]));
  const skill = join(vendor, 'skills/publikit/SKILL.md');
  checkInstalledTools(root, rows, skill);
  writeFileSync(skill, read(skill) + '\nWorkspace update probe\n');
  assert.throws(() => run(root, process.execPath, cli, 'skill', 'check', '--json'),
    (error) => error.status === 1 && JSON.parse(error.stdout).error.code === 'SKILL_OUTDATED');
  assert.equal(invoke('skill', 'update').changed, true);
  assert.equal(invoke('skill', 'check').ok, true);
  assert.match(read(join(root, '.agents/skills/publikit/SKILL.md')), /Workspace update probe/);
  const styles = invoke('styles');
  writeFileSync(join(root, 'app.css'), '@import "tailwindcss";\n' + styles.css);
  assert.deepEqual(invoke('doctor').issues, []);
  console.log('Verified source workspace, CLI, skill and doctor for', rows.size, 'packages');

  const component = '@publikit/ui#Button';
  const before = invoke('inspect', component);
  const path = join(vendor, 'packages/ui/src/parts/button/button.publikit.json');
  const guidance = json(path);
  assert.equal(before.guidance.choose, guidance.Button.choose);
  guidance.Button.choose = 'Workspace freshness probe';
  writeFileSync(path, JSON.stringify(guidance));
  assert.equal(invoke('inspect', component).guidance.choose, guidance.Button.choose);
  const demo = join(vendor, 'catalog/demos/ui/button.demo.tsx');
  const original = read(demo);
  const id = before.examples[0];
  const example = invoke('recipe', id);
  writeFileSync(demo, original.replace('className="flex flex-wrap', 'data-workspace-probe="fresh" className="flex flex-wrap'));
  const changed = invoke('recipe', id);
  assert.notDeepEqual(changed.files, example.files);
  assert(JSON.stringify(changed.files).includes('data-workspace-probe'));
  for (const name of manifests.keys()) {
    assert(!existsSync(join(vendor, 'packages', name.slice(10), 'publikit.manifest.json')));
  }
  console.log('Verified fresh component guidance and recipe source without writing package catalogs');
} finally {
  rmSync(scratch, { recursive: true, force: true, maxRetries: 5 });
}
