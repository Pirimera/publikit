import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { hasAppReference, publicRepository, source } from '../project.mjs';
import { publicationOrder, stylesheet, themeForStyles } from '../../packages/cli/lib/styles.mjs';
import { buildDemoIndex } from './demo-index.ts';
import { createExampleReader } from './examples.ts';
import { describeExports, extractEntryApi, variantKeyMap } from './extract.ts';

function markdown(component) {
  const { id, description, guidance, props, variants, slots, subcomponents, examples } = component;
  return (
    [
      '# ' + id,
      description,
      ...Object.values(guidance ?? {}).filter((item) => typeof item === 'string'),
      ...[
        ['Variants', variants],
        ['Slots', slots],
        ['Related exports', subcomponents],
        ['Examples', examples],
      ]
        .filter(([, values]) => values.length)
        .map(([label, values]) => '## ' + label + '\n\n' + values.join(', ')),
      ...(props.length
        ? [
            '## Props',
            props
              .map(
                (prop) =>
                  '- `' +
                  prop.name +
                  (prop.required ? '' : '?') +
                  '` · ' +
                  prop.type +
                  (prop.defaultValue !== undefined ? ' (default ' + prop.defaultValue + ')' : ''),
              )
              .join('\n'),
          ]
        : []),
    ]
      .filter(Boolean)
      .join('\n\n') + '\n'
  );
}

function links(row, name) {
  return {
    docs: '/docs/' + row.demo + '/' + (name ? '#api-' + name : '#' + row.id),
  };
}

function emitFile(target, path, content) {
  const file = join(target, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export function createCatalog(manifests, emit = emitFile) {
  const commit = publicRepository ? source().commit : null;
  const entries = [...manifests.keys()].sort().flatMap((name) =>
    Object.entries(manifests.get(name).exports)
      .filter(([, item]) => item.import)
      .map(([key]) => name + key.slice(1)),
  );
  const index = buildDemoIndex();
  const examples = Object.keys(index).sort().flatMap(createExampleReader(index));
  assert.equal(new Set(examples.map((row) => row.id)).size, examples.length, 'Duplicate example id');
  const privateSource = (text) => hasAppReference(text) || /supabase/i.test(text);
  for (const example of examples) {
    for (const code of Object.values(example.files))
      assert(!privateSource(code), example.id + ' contains application-specific source');
    assert(entries.includes(example.entry), example.entry);
    assert(/^[a-z0-9-]+$/.test(example.id), example.id);
  }
  // TypeScript assigns literal type IDs lazily. Extract in the same order regardless
  // of the order in which the website or archive writer requests each package.
  const metadata = new Map();
  for (const name of publicationOrder([...manifests.values()]).keys()) {
    for (const entry of entries) {
      if (entry !== name && !entry.startsWith(name + '/')) continue;
      metadata.set(entry, {
        api: extractEntryApi(entry, entries),
        variants: variantKeyMap(entry, entries),
        symbols: describeExports(entry, entries),
      });
    }
  }
  return function writeCatalog(target, pkg) {
    const write = (path, content) => emit(target, path, content);
    const own = entries.filter((entry) => entry === pkg.name || entry.startsWith(pkg.name + '/'));
    const rows = examples.filter((row) => own.includes(row.entry));
    const components = [];
    const exports = {};
    for (const entry of own) {
      const { api, variants, symbols } = metadata.get(entry);
      exports[entry] = symbols.map(({ name, kind }) => ({ name, kind }));
      const demos = rows.filter((row) => row.entry === entry);
      const covered = new Set(demos.flatMap((row) => index[row.demo].covers));
      for (const name of covered)
        assert(
          symbols.some((item) => item.name === name),
          entry + '#' + name,
        );
      for (const { name, slots, guidance } of symbols) {
        if (!covered.has(name) && !api[name]) continue;
        const related = demos.filter((row) => index[row.demo].covers.includes(name));
        const primary = related.find((row) => !row.recipe);
        const id = entry + '#' + name;
        assert(related.length, 'Missing example ' + id);
        const component = {
          id,
          links: links(primary ?? related[0], name),
          entry,
          name,
          description: index[primary?.demo]?.description ?? related[0]?.description,
          ...(api[name] ?? { props: [], inherited: [] }),
          variants: variants[name] ?? [],
          slots: [
            ...new Set([
              ...slots,
              ...(api[name]?.props ?? [])
                .filter((prop) => /^(?:React\.)?ReactNode$|Slot$/.test(prop.type) || /^render[A-Z]/.test(prop.name))
                .map((prop) => prop.name),
            ]),
          ].sort(),
          subcomponents: primary
            ? index[primary.demo].covers.filter(
                (other) => other !== name && (index[primary.demo].covers[0] === name || other.startsWith(name)),
              )
            : [],
          guidance,
          agent: { registration: 'explicit', actions: guidance?.agent ?? [] },
          examples: related.map((row) => row.id),
          document: 'docs/components/' + entry.split('/').slice(2).concat(name).join('-') + '.md',
        };
        components.push(component);
        write(component.document, markdown(component));
      }
    }
    const catalog = {
      schemaVersion: 1,
      name: pkg.name,
      version: pkg.version,
      commit,
      exports,
      components,
      styles: stylesheet([pkg.name], manifests).imports.map((name) => name + '/styles.css'),
      dependencies: pkg.dependencies ?? {},
      peers: pkg.peerDependencies ?? {},
      examples: rows.map(({ files, ...row }) => {
        for (const [name, content] of Object.entries(files)) write('docs/examples/' + row.id + '/' + name, content);
        const styles = stylesheet(
          row.dependencies.filter((dep) => dep.startsWith('@publikit/')),
          manifests,
        ).imports.map((name) => name + '/styles.css');
        return { ...row, links: links(row), styles, theme: styles.length ? themeForStyles(styles) : null, files: Object.keys(files) };
      }),
    };
    const encoded = JSON.stringify(catalog);
    assert(!privateSource(encoded), pkg.name + ' contains application-specific metadata');
    assert(!/([A-Z]:[\\/]|\/node_modules\/|@\/)/.test(encoded), pkg.name + ' contains a private path');
    write('publikit.manifest.json', encoded + '\n');
    write(
      'docs/llms.txt',
      [
        '# ' + pkg.name + ' ' + pkg.version,
        '',
        '[Manifest](../publikit.manifest.json)',
        ...catalog.styles,
        ...components.map((item) => '- [' + item.id + '](' + item.document.slice(5) + ')'),
        ...rows.filter((row) => row.recipe).map((row) => '- [' + row.title + '](examples/' + row.id + '/Example.tsx)'),
        ...(pkg.bin ? ['[Agent skill](../skills/publikit/SKILL.md)'] : []),
      ].join('\n') + '\n',
    );
    return catalog;
  };
}
