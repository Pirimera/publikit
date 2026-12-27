import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { satisfies, validRange } from 'semver';
import { exampleFiles, failure } from './files.mjs';
import { stylesheet } from './styles.mjs';

export function json(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error instanceof SyntaxError) throw failure('INVALID_JSON', 'Expected valid JSON', file);
    throw error;
  }
}

function catalogFor(file, pkg, name, generated) {
  let catalog;
  try {
    catalog = generated ?? json(file);
  } catch (error) {
    if (error.code !== 'INVALID_JSON') throw error;
  }
  if (catalog && (catalog.schemaVersion !== 1 || catalog.version !== pkg.version || catalog.name !== name))
    throw failure('CATALOG_MISMATCH', 'Reinstall ' + name + ' with a matching schema v1 catalog', file);
  const validComponent = (row) => {
    const entry = row?.entry ?? name;
    return (
      typeof row?.name === 'string' &&
      typeof entry === 'string' &&
      (entry === name || entry.startsWith(name + '/')) &&
      row.id === entry + '#' + row.name
    );
  };
  const validExample = (row) =>
    typeof row?.id === 'string' &&
    /^[a-z0-9-]+$/.test(row.id) &&
    typeof row.title === 'string' &&
    typeof row.recipe === 'boolean' &&
    Array.isArray(row.files) &&
    (row.styles === undefined ||
      (Array.isArray(row.styles) &&
        row.styles.every((style) => typeof style === 'string' && /^@publikit\/[\w-]+\/styles\.css$/.test(style))));
  if (
    !Array.isArray(catalog?.components) ||
    !catalog.components.every(validComponent) ||
    !Array.isArray(catalog.examples) ||
    !catalog.examples.every(validExample)
  )
    throw failure('INVALID_CATALOG', 'Invalid installed catalog for ' + name, file);
  return catalog;
}

function locate(dir, name) {
  if (!/^(@[\w.-]+\/)?[\w-][\w.-]*$/.test(name)) return;
  const bases = createRequire(join(dir, 'package.json')).resolve.paths(name) ?? [];
  for (const base of bases) {
    const path = join(base, name);
    if (existsSync(join(path, 'package.json'))) return realpathSync(path);
  }
}

export function project(root, workspace) {
  const manifests = new Map(),
    catalogs = new Map(),
    paths = new Map(),
    issues = [];
  const sdk = new Map();
  const inspect = (dir, name) => {
    const base = locate(dir, name);
    if (!base) return;
    const pkg = json(join(base, 'package.json'));
    if (name.startsWith('@ui-sdk/')) {
      if (sdk.has(name) && sdk.get(name) !== base)
        issues.push({ code: 'DUPLICATE_SDK', file: 'package.json', message: 'Deduplicate ' + name });
      if (sdk.get(name) === base) return pkg;
      sdk.set(name, base);
      if (name === '@ui-sdk/react' && pkg.peerDependencies?.['@ui-sdk/core']) inspect(base, '@ui-sdk/core');
      return pkg;
    }
    if (!name.startsWith('@publikit/')) return pkg;
    if (paths.has(name)) {
      if (paths.get(name) !== base)
        issues.push({ code: 'DUPLICATE_PACKAGE', file: 'package.json', message: 'Deduplicate ' + name });
      return pkg;
    }
    paths.set(name, base);
    manifests.set(name, pkg);
    const file = join(base, 'publikit.manifest.json');
    const generated = workspace?.byPath.get(base);
    if (generated || existsSync(file)) {
      try {
        catalogs.set(name, catalogFor(file, pkg, name, generated));
      } catch (error) {
        if (!['INVALID_CATALOG', 'CATALOG_MISMATCH'].includes(error.code)) throw error;
        issues.push({ code: error.code, file, message: error.message });
      }
    } else issues.push({ code: 'MISSING_CATALOG', file, message: 'Install a packaged version of ' + name });
    for (const [dep, range] of Object.entries({ ...pkg.dependencies, ...pkg.peerDependencies }).sort()) {
      const peer = pkg.peerDependencies?.[dep];
      if (!peer && !dep.startsWith('@publikit/') && !dep.startsWith('@ui-sdk/')) continue;
      const installed = inspect(base, dep);
      if (!installed && !pkg.peerDependenciesMeta?.[dep]?.optional)
        issues.push({
          code: peer ? 'MISSING_PEER' : 'MISSING_DEPENDENCY',
          file: 'package.json',
          message: name + ' needs ' + dep + '@' + range,
        });
      if (installed && !range.startsWith('workspace:') && !satisfies(installed.version, range))
        issues.push({
          code: peer ? 'PEER_VERSION' : 'PACKAGE_VERSION',
          file: 'package.json',
          message: name + ' needs ' + dep + '@' + range + ', found ' + installed.version,
        });
    }
    return pkg;
  };
  const scope = join(root, 'node_modules/@publikit');
  const host = existsSync(join(root, 'package.json')) ? json(join(root, 'package.json')) : {};
  const declared = { ...host.peerDependencies, ...host.devDependencies, ...host.dependencies };
  const names = new Set([
    ...Object.keys(declared).filter((dep) => dep.startsWith('@publikit/')),
    ...(existsSync(scope) ? readdirSync(scope).map((folder) => '@publikit/' + folder) : []),
  ]);
  for (const name of [...names].sort()) {
    const installed = inspect(root, name);
    const range = declared[name];
    if (!installed) issues.push({ code: 'MISSING_PACKAGE', file: 'package.json', message: 'Install ' + name });
    else if (range && validRange(range) && !satisfies(installed.version, range))
      issues.push({
        code: 'PACKAGE_VERSION',
        file: 'package.json',
        message: name + ' requires ' + range + ', found ' + installed.version,
      });
  }
  for (const name of ['@ui-sdk/core', '@ui-sdk/react']) inspect(root, name);
  if (!manifests.size)
    issues.push({ code: 'NO_PACKAGES', file: 'package.json', message: 'Install Publikit packages in this project' });
  const packages = [...manifests]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, pkg]) => ({
      name,
      version: pkg.version,
      styles: Object.keys(pkg.exports ?? {})
        .filter((key) => key.endsWith('.css'))
        .map((key) => name + key.slice(1)),
    }));
  if (new Set(packages.map((row) => row.version)).size > 1)
    issues.push({ code: 'PACKAGE_VERSION', file: 'package.json', message: 'Use one Publikit release across packages' });
  const info = {
    packages,
    react: inspect(root, 'react')?.version ?? null,
    tailwind: inspect(root, 'tailwindcss')?.version ?? null,
  };
  const components = [...catalogs.values()].flatMap((row) => row.components);
  const examples = [...catalogs.values()].flatMap((row) =>
    row.examples.map((example) => ({ ...example, owner: row.name })),
  );
  const seen = new Set();
  for (const { id, owner } of examples) {
    if (seen.has(id))
      issues.push({
        code: 'DUPLICATE_EXAMPLE',
        file: join(paths.get(owner), 'publikit.manifest.json'),
        message: 'Duplicate example ' + id,
      });
    seen.add(id);
  }
  return { root, manifests, catalogs, paths, info, issues, components, examples, workspace };
}

export function readExample(context, id) {
  const [row, duplicate] = context.examples.filter((item) => item.id === id);
  if (duplicate) throw failure('DUPLICATE_EXAMPLE', 'Duplicate example ' + id);
  if (!row || !/^[a-z0-9-]+$/.test(id)) throw failure('UNKNOWN_EXAMPLE', 'No installed example ' + id);
  const base = context.paths.get(row.owner);
  const sources = context.workspace?.byPath.has(base) ? context.workspace.sources : undefined;
  return { ...row, files: exampleFiles(base, row, sources) };
}

// Match quoted strings before looking for imports so content and comments cannot count as CSS entries.
function cssImports(source) {
  const text = source.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\//g, (token) =>
    token.startsWith('/*') ? ' ' : token,
  );
  const tokens =
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@import\b\s*(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)'";]+))\s*\)|"([^"]+)"|'([^']+)')/gi;
  const refs = [];
  for (const match of text.matchAll(tokens)) {
    const ref = match.slice(1).find(Boolean);
    if (ref) refs.push(ref);
  }
  return refs;
}

export function doctor(context, requested) {
  const issues = [...context.issues];
  const expected = stylesheet(requested, context.manifests, { diagnose: true }).imports;
  if (!expected.length) return issues;
  const refs = [];
  const imports = new Set(expected.map((name) => name + '/styles.css'));
  function collect(path, recursive) {
    if (!existsSync(path)) return;
    for (const file of readdirSync(path, { withFileTypes: true })) {
      if (file.isFile() && file.name.endsWith('.css')) {
        const source = join(path, file.name);
        const local = cssImports(readFileSync(source, 'utf8'));
        const tailwind = local.indexOf('tailwindcss');
        if (tailwind > 0 && local.slice(0, tailwind).some((ref) => imports.has(ref)))
          issues.push({ code: 'CSS_ORDER', file: source, message: 'Import tailwindcss before Publikit styles' });
        refs.push(...local);
      }
      if (recursive && file.isDirectory() && file.name !== 'node_modules') collect(join(path, file.name), true);
    }
  }
  collect(context.root, false);
  collect(join(context.root, 'src'), true);
  for (const name of expected) {
    const count = refs.filter((ref) => ref === name + '/styles.css').length;
    if (count !== 1)
      issues.push({
        code: count ? 'DUPLICATE_CSS' : 'MISSING_CSS',
        file: 'publikit.css',
        message: 'Import ' + name + '/styles.css once',
      });
  }
  if (!context.info.tailwind?.startsWith('4.'))
    issues.push({ code: 'TAILWIND_VERSION', file: 'package.json', message: 'Install Tailwind CSS 4' });
  if (!refs.includes('tailwindcss'))
    issues.push({
      code: 'MISSING_TAILWIND',
      file: 'src/app.css',
      message: 'Import tailwindcss before Publikit styles',
    });
  return issues;
}
