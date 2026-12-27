import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const repo = resolve(import.meta.dirname, '..');
export const packages = join(repo, 'packages');
export const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const run = (cwd, cmd, ...args) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trim();

export { publicationOrder } from '../packages/cli/lib/styles.mjs';

export function libraries() {
  const manifests = new Map();
  for (const folder of readdirSync(packages)) {
    const path = join(packages, folder, 'package.json');
    if (!existsSync(path)) continue;
    const pkg = json(path);
    if (!pkg.exports?.['.'] && !pkg.bin?.publikit) continue;
    assert.equal(pkg.name, '@publikit/' + folder);
    manifests.set(pkg.name, pkg);
  }
  return manifests;
}
