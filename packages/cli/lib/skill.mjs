import { createHash, randomUUID } from 'node:crypto';
import { linkSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { failure } from './files.mjs';

const cli = dirname(import.meta.dirname);
const parts = ['.agents', 'skills', 'publikit'];
const file = [...parts, 'SKILL.md'].join('/');
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });
const normalize = (text) => text.replaceAll('\r\n', '\n');
const stamp = (version, body) => createHash('sha256').update(version + '\n' + body).digest('hex');

export function installedHere(root) {
  const manifest = join(root, 'package.json');
  if (!stat(manifest)?.isFile()) return false;
  const host = JSON.parse(readFileSync(manifest, 'utf8').replace(/^\uFEFF/, ''));
  const name = '@publikit/cli';
  if (!host.dependencies?.[name] && !host.devDependencies?.[name]) return false;
  // Resolve the nearest install, including hoisted workspace dependencies.
  for (let dir = root; ; dir = dirname(dir)) {
    const local = join(dir, 'node_modules', name);
    if (stat(local)) return realpathSync(local) === realpathSync(cli);
    if (dirname(dir) === dir) return false;
  }
}

function bundled(root, source) {
  if (!stat(join(root, 'package.json'))?.isFile()) throw failure('MISSING_PROJECT', 'Run from the project containing package.json');
  if (!installedHere(root))
    throw failure('LOCAL_CLI_REQUIRED', 'Declare @publikit/cli in this project and run its installed binary');
  const { version } = JSON.parse(readFileSync(join(cli, 'package.json'), 'utf8'));
  const path = source ?? join(cli, 'skills/publikit/SKILL.md');
  if (!stat(path)?.isFile()) throw failure('MISSING_SKILL', 'Restore the skill for this CLI installation', path);
  const body = normalize(readFileSync(path, 'utf8'));
  return { version, content: body + '\n<!-- publikit-skill ' + version + ' ' + stamp(version, body) + ' -->\n' };
}

function current(root, create) {
  let path = root;
  for (const part of parts) {
    path = join(path, part);
    if (!stat(path) && create) mkdirSync(path);
    const entry = stat(path);
    if (!entry) return;
    if (!entry.isDirectory()) throw failure('UNSAFE_PATH', 'Expected a directory without links', file);
  }
  const target = join(path, 'SKILL.md');
  const entry = stat(target);
  if (!entry) return;
  if (!entry.isFile()) throw failure('UNSAFE_PATH', 'Expected a regular skill file without links', file);
  return normalize(readFileSync(target, 'utf8'));
}

export function manageSkill(project, action, source) {
  const root = realpathSync(project);
  const { version, content } = bundled(root, source);
  const previous = current(root, action === 'install');
  const result = { action, file, version, changed: false };
  if (previous === content) return result;
  const conflict = () => failure('SKILL_CONFLICT', 'Local skill preserved. Review and move it before installing.', file);
  if (previous === undefined) {
    if (action !== 'install') throw failure('SKILL_MISSING', 'Run publikit skill install', file);
  } else {
    const mark = /\n<!-- publikit-skill (\S+) ([a-f0-9]{64}) -->\n$/.exec(previous);
    if (!mark || stamp(mark[1], previous.slice(0, mark.index)) !== mark[2]) throw conflict();
    if (action !== 'update')
      throw failure('SKILL_OUTDATED', 'Run publikit skill update to match CLI ' + version, file);
  }
  const target = join(root, file);
  const temp = join(dirname(target), '.' + randomUUID() + '.tmp');
  writeFileSync(temp, content, { flag: 'wx' });
  try {
    if (current(root, false) !== previous) throw conflict();
    // Publish a complete file. Installation must fail if another writer won the name.
    if (previous === undefined) linkSync(temp, target);
    else renameSync(temp, target);
  } finally {
    if (stat(temp)) unlinkSync(temp);
  }
  return { ...result, changed: true };
}
