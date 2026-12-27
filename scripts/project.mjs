import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { json, repo, run } from './workspace.mjs';

// Keep host-specific identifiers out of the public project and its artifacts.
const workspace = json(join(repo, 'package.json'));
const workspaceName = workspace.name;
const host = process.env.PUBLIKIT_HOST_NAME ?? process.env.npm_package_name;
const hostPattern =
  host && host !== 'publikit' && !host.startsWith('@publikit/')
    ? new RegExp('\\b' + host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i')
    : null;
export const hasHostName = (text) => Boolean(hostPattern?.test(text));

// The prefix is part of stored editor HTML. Only the serializer emits it.
const persistedKey = 'data-pho-${kebabCase(attrName)}';
export function hasAppReference(text, serializer = false) {
  const value = serializer ? text.replaceAll(persistedKey, '') : text;
  return (
    hasHostName(value) ||
    /\bpho\b|cloudflare_publikit_|\.agents\/skills\/(?!(?:publikit(?:-development)?|ui-sdk)\/)|src\/(?:shell|services|platform|apps|integrations|routes)\/|src\/styles\/index\.css|@\/[\w.-]|data-palette\b/i.test(
      value,
    )
  );
}

export function checkPublicDirectory(directory, name) {
  let count = 0;
  for (const path of readdirSync(directory, { recursive: true })) {
    const file = path.split(sep).join('/');
    if (!/(?:\.(?:[cm]?[jt]sx?|json|css|html?|mdx?|txt|svg|xml|ya?ml|webmanifest)|\bLICENSE|\bNOTICE)$/i.test(file))
      continue;
    const serializer = name === '@publikit/block-editor' && file === 'dist/lib/attrSerialization.js';
    const text = readFileSync(join(directory, path), 'utf8');
    assert(
      !hasAppReference(file) && !hasAppReference(text, serializer),
      name + '/' + file + ' contains an application reference',
    );
    count++;
  }
  assert(count, name + ' has no readable files');
  return count;
}

// Never derive published links from a surrounding checkout or a fork.
export const publicRepository =
  workspaceName === 'publikit' && workspace.repository?.url === 'git+https://github.com/Pirimera/publikit.git'
    ? 'github.com/Pirimera/publikit'
    : null;

export function checkProjectLinks(pkg, dir) {
  assert(publicRepository, 'Expected the verified Publikit repository');
  const base = 'https://' + publicRepository;
  const directory = relative(repo, dir).split(sep).join('/');
  assert.equal(directory, pkg.name === 'publikit' ? '' : 'packages/' + pkg.name.slice('@publikit/'.length));
  assert.deepEqual(pkg.repository, {
    type: 'git',
    url: 'git+' + base + '.git',
    ...(directory ? { directory } : {}),
  });
  assert.deepEqual(pkg.bugs, { url: base + '/issues' });
  assert.equal(pkg.homepage, base + (directory ? '/tree/main/' + directory : '') + '#readme');
}

// An empty repository can run local checks. It can never pass a clean release check.
export function checkoutState(status) {
  const lines = status.split(/\r?\n/);
  const oid = lines[0].match(/^# branch\.oid (\(initial\)|[a-f0-9]{40}|[a-f0-9]{64})$/)?.[1];
  assert(oid, 'Expected a Git branch object ID');
  const commit = oid === '(initial)' ? null : oid;
  return { commit, dirty: !commit || lines.some(line => line && !line.startsWith('# ')) };
}

export function source() {
  checkProjectLinks(workspace, repo);
  assert(existsSync(join(repo, '.git')), 'Expected a Publikit checkout, not the parent repository');
  const state = checkoutState(run(repo, 'git', 'status', '--porcelain=v2', '--branch', '--untracked-files=normal'));
  if (publicRepository) {
    assert(state.commit, 'Missing public source commit');
    const remote = run(repo, 'git', 'remote', 'get-url', 'origin')
      .replace(/^(?:https:\/\/|ssh:\/\/)(?:[^/]+@)?|^git@/, '')
      .replace(':', '/')
      .replace(/(?:\.git)?\/?$/, '');
    assert(remote.toLowerCase() === publicRepository.toLowerCase(), 'Unexpected repository origin');
  }
  return { repository: publicRepository, ...state };
}
