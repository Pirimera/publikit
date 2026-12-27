import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { libraries } from './workspace.mjs';
import { header, stylesheet as renderStyles } from '../packages/cli/lib/styles.mjs';

export function stylesheet(requested, manifests = libraries()) {
  return renderStyles(requested, manifests);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = args.indexOf('--out');
  const dir = flag === -1 ? null : args.splice(flag, 2)[1];
  assert(flag === -1 || dir, '--out needs a directory');
  const manifests = libraries();
  assert(args.length, 'Provide package names or --all');
  const { imports, css } = stylesheet(args.length === 1 && args[0] === '--all' ? manifests.keys() : args, manifests);
  if (dir) {
    const file = join(dir, 'publikit.css');
    assert(
      !existsSync(file) || readFileSync(file, 'utf8').startsWith(header),
      'Refusing to overwrite hand-written CSS',
    );
    writeFileSync(file, css);
  } else process.stdout.write(css);
  console.error('Declare these CSS dependencies directly:', imports.join(' '));
}
