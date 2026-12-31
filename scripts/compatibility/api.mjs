import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { join } from 'node:path';
import ts from 'typescript';
import { json } from '../workspace.mjs';
import { releaseTag } from '../versions.mjs';

export function checkCatalog(catalog, name, version) {
  assert.equal(catalog.schemaVersion, 1, name + ' catalog schema');
  assert.equal(catalog.name, name);
  assert.equal(catalog.version, version);
  assert(Array.isArray(catalog.styles) && Array.isArray(catalog.examples));
  assert(Array.isArray(catalog.components) && catalog.exports && catalog.peers && catalog.dependencies);
  const ids = new Set();
  for (const component of catalog.components) {
    assert.equal(component.id, (component.entry ?? name) + '#' + component.name);
    assert(!ids.has(component.id), 'Duplicate component ' + component.id);
    ids.add(component.id);
    for (const prop of component.props) {
      assert.equal(typeof prop.name, 'string');
      assert.equal(typeof prop.type, 'string');
      assert.equal(typeof prop.required, 'boolean');
    }
  }
  for (const example of catalog.examples) {
    assert.equal(typeof example.recipe, 'boolean');
    assert(Array.isArray(example.files) && example.files.length && Array.isArray(example.dependencies));
  }
}

// Follow re-exports to declarations, including public functions and types outside the UI catalog.
function declarations(entries) {
  const program = ts.createProgram([...entries.values()], {
    target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, types: [], skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
  const result = new Map();
  for (const [entry, path] of entries) {
    const file = program.getSourceFile(path);
    assert(file, 'Missing declaration ' + entry);
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(file))) {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      const nodes = target.getDeclarations();
      assert(nodes?.length, 'Unresolved export ' + entry + '#' + symbol.name);
      result.set(entry + '#' + symbol.name, nodes.map(node =>
        printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile())).join('\n'));
    }
  }
  return result;
}

export function snapshot(dir, names, version) {
  const api = new Map();
  const entries = new Map();
  for (const name of names) {
    const root = join(dir, 'node_modules', name);
    const pkg = json(join(root, 'package.json'));
    const catalog = json(join(root, 'publikit.manifest.json'));
    checkCatalog(catalog, name, version);
    for (const [key, value] of Object.entries(pkg.exports)) {
      const entry = name + key.slice(1);
      api.set('entry ' + entry, Object.keys(typeof value === 'string' ? {} : value).sort());
      if (value.types) entries.set(entry, join(root, value.types));
    }
    for (const [peer, range] of Object.entries(pkg.peerDependencies ?? {})) {
      api.set('peer ' + name + ' ' + peer, { range, required: !pkg.peerDependenciesMeta?.[peer]?.optional });
    }
    for (const [entry, symbols] of Object.entries(catalog.exports)) {
      for (const { name: symbol, kind } of symbols) api.set('export ' + entry + '#' + symbol, kind);
    }
    for (const { id, props, slots, variants, subcomponents } of catalog.components) {
      api.set('component ' + id, { slots, variants, subcomponents });
      for (const { name: prop, required, type } of props) api.set('prop ' + id + '.' + prop, { required, type });
    }
    for (const example of catalog.examples) if (example.recipe) api.set('recipe ' + example.id, name);
  }
  for (const [name, signature] of declarations(entries)) api.set('declaration ' + name, signature);
  return api;
}

export function compare(previous, current) {
  const changes = [];
  // Nobody has installed a package that was not there before, so its peers ask nothing new of anyone.
  const isNew = name => ![...previous.keys()].some(key => key === 'entry ' + name || key.startsWith('entry ' + name + '/'));
  for (const key of [...new Set([...previous.keys(), ...current.keys()])].sort()) {
    const before = previous.get(key);
    const after = current.get(key);
    if (isDeepStrictEqual(before, after)) continue;
    let impact = 'review';
    if (after === undefined) impact = key.startsWith('peer ') ? 'review' : 'breaking';
    else if (before === undefined) {
      const existingComponent = key.startsWith('prop ') && previous.has('component ' + key.slice(5, key.lastIndexOf('.')));
      if (after.required && (existingComponent || (key.startsWith('peer ') && !isNew(key.split(' ')[1])))) impact = 'breaking';
      else impact = key.startsWith('peer ') ? 'review' : 'addition';
    } else if (key.startsWith('export ') || (!before.required && after.required)) impact = 'breaking';
    changes.push({ key, impact, before, after });
  }
  return changes;
}

// A maintenance PR can carry a pending minor changeset. Once Changesets has
// applied it, enforce the minimum bump on beta candidates and stable releases.
export function checkBump(baseline, candidate, changes) {
  assert.equal(releaseTag(baseline), 'latest');
  releaseTag(candidate);
  const [major, minor, patch] = baseline.split('.').map(Number);
  const [nextMajor, nextMinor, nextPatch] = candidate.split('-')[0].split('.').map(Number);
  if (nextMajor > major) return;
  assert.equal(nextMajor, major, 'Version regressed');
  assert(!changes.some(change => change.impact === 'breaking'), 'Breaking change requires a major migration');
  if (candidate === baseline || nextMinor > minor) return;
  assert(nextMinor === minor && nextPatch > patch, 'Version must advance beyond the stable baseline');
  assert(!changes.some(change => change.impact === 'addition'), 'An addition requires at least a minor release');
}
