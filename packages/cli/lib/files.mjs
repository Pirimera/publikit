import {
  closeSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

export function failure(code, message, file = 'package.json') {
  return Object.assign(new Error(message), { code, file });
}

function portable(name) {
  return (
    /^[a-zA-Z0-9_-][\w.-]*$/.test(name) &&
    !name.endsWith('.') &&
    !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)
  );
}

export function exampleFiles(base, row, sources) {
  const names = row.files;
  if (
    !Array.isArray(names) ||
    !names.includes('Example.tsx') ||
    names.some((name) => typeof name !== 'string' || !portable(name) || !/^[\w-]+\.tsx?$/.test(name)) ||
    new Set(names.map((name) => name.toLowerCase())).size !== names.length
  )
    throw failure('INVALID_FILE', 'Expected unique local TypeScript files including Example.tsx', row.id);
  return Object.fromEntries(
    names.map((name) => {
      if (sources) {
        const code = sources[row.id]?.[name];
        if (typeof code !== 'string') throw failure('INVALID_FILE', 'Missing workspace example source', row.id);
        return [name, code];
      }
      const file = join(base, 'docs/examples', row.id, name);
      if (realpathSync(file) !== file || !lstatSync(file).isFile())
        throw failure('INVALID_FILE', 'Expected a regular packaged file', file);
      return [name, readFileSync(file, 'utf8')];
    }),
  );
}

export function createFiles(root, output, files) {
  if (!portable(output)) throw failure('INVALID_OUTPUT', 'Choose a local file or directory name', output);
  const path = join(root, output);
  const directory = typeof files !== 'string';
  const entries = directory ? Object.entries(files) : [[output, files]];
  const created = [];
  let madeDirectory = false;
  try {
    if (directory) {
      mkdirSync(path);
      madeDirectory = true;
    }
    for (const [name, content] of entries) {
      const file = directory ? output + '/' + name : output;
      const fd = openSync(join(root, file), 'wx');
      created.push(file);
      try {
        writeFileSync(fd, content);
      } finally {
        closeSync(fd);
      }
    }
    return created;
  } catch (error) {
    // Remove only outputs opened exclusively by this call. Never recursively remove a directory.
    for (const file of created) unlinkSync(join(root, file));
    if (madeDirectory) {
      try {
        rmdirSync(path);
      } catch (cleanup) {
        if (cleanup.code !== 'ENOTEMPTY') throw cleanup;
      }
    }
    if (error.code === 'EEXIST')
      throw failure('EXISTS', 'Choose another --out name. Existing files are preserved.', output);
    throw error;
  }
}
