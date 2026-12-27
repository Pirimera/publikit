import { statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { buildDemoIndex, DEMOS_DIR, elements, findDefinition, property, text } from './demo-index.ts';

export type Example = {
  id: string;
  demo: string;
  entry: string;
  title: string;
  story: string;
  recipe: boolean;
  description: string;
  dependencies: string[];
  files: Record<string, string>;
};

const locale = `import { ar, enUS, tr } from 'date-fns/locale';
export type LocaleCode = 'en' | 'tr' | 'ar';
export function useExampleLocale(locale: LocaleCode = 'en') {
  return { locale, dir: locale === 'ar' ? 'rtl' : 'ltr', dateLocale: { ar, en: enUS, tr }[locale] } as const;
}
`;

// Follow bindings, including JSX tags and object shorthands. Local parameters
// with the same name as an import must not pull in an unrelated dependency.
function collect(source: ts.SourceFile, checker: ts.TypeChecker, render: ts.Identifier) {
  const statements = new Set<ts.Statement>();
  const imports = new Set<ts.Declaration>();
  function walk(node: ts.Node) {
    if (ts.isIdentifier(node)) {
      const symbol =
        ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node
          ? checker.getShorthandAssignmentValueSymbol(node.parent)
          : checker.getSymbolAtLocation(node);
      for (const declaration of symbol?.declarations ?? []) {
        if (declaration.getSourceFile() !== source) continue;
        let root: ts.Node = declaration;
        while (root.parent !== source) root = root.parent;
        if (!ts.isStatement(root)) continue;
        if (ts.isImportDeclaration(root)) {
          imports.add(declaration);
          statements.add(root);
        } else if (!statements.has(root)) {
          statements.add(root);
          walk(root);
        }
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(render);
  return { statements, imports };
}

function bundle(source: ts.SourceFile, checker: ts.TypeChecker, render: ts.Identifier) {
  const selected = collect(source, checker, render);
  const files: Record<string, string> = { 'Example.tsx': '' };
  const origins = new Map<string, string>();
  const dependencies = new Set(['react', 'react-dom']);
  function helper(base: string) {
    const file = [base, base + '.ts', base + '.tsx'].find((candidate) =>
      statSync(candidate, { throwIfNoEntry: false })?.isFile(),
    );
    if (!file || path.relative(path.dirname(DEMOS_DIR), file).startsWith('..'))
      throw Error('Unresolved example helper ' + base);
    const name = path.basename(file);
    if (origins.has(name) && origins.get(name) !== file) throw Error('Ambiguous helper ' + file);
    if (!origins.has(name)) {
      origins.set(name, file);
      const child = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
      files[name] = print(child);
    }
    return './' + path.parse(name).name;
  }
  function kit(name: string) {
    if (name === 'placeholderImage') return helper(path.resolve(DEMOS_DIR, '../kit/placeholder'));
    if (name === 'useStoryRouting') return helper(path.resolve(DEMOS_DIR, '../kit/story-routing'));
    if (name !== 'usePreviewEnv' && name !== 'LocaleCode') throw Error('Unsupported catalog dependency ' + name);
    files['locale.ts'] = locale;
    dependencies.add('date-fns');
    return './locale';
  }
  function print(unit: ts.SourceFile) {
    const result: string[] = [];
    for (const statement of unit.statements) {
      if (unit === source && !selected.statements.has(statement)) continue;
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
        result.push(statement.getText(unit));
        continue;
      }
      const specifier = statement.moduleSpecifier.text;
      const clause = statement.importClause;
      const bindings = clause?.namedBindings;
      const needed = (part: ts.Declaration) => unit !== source || selected.imports.has(part);
      const named = bindings && ts.isNamedImports(bindings) ? bindings.elements.filter(needed) : [];
      const prefix = clause?.isTypeOnly ? 'import type ' : 'import ';
      if (specifier.endsWith('/kit')) {
        for (const part of named)
          result.push(prefix + '{ ' + part.getText(unit) + " } from '" + kit(part.name.text) + "';");
        continue;
      }
      const target = specifier.startsWith('.')
        ? helper(path.resolve(path.dirname(unit.fileName), specifier))
        : specifier;
      if (!target.startsWith('.'))
        dependencies.add(
          target
            .split('/')
            .slice(0, target.startsWith('@') ? 2 : 1)
            .join('/'),
        );
      const parts = [];
      if (clause?.name && needed(clause)) parts.push(clause.name.text);
      if (bindings && ts.isNamespaceImport(bindings) && needed(bindings)) parts.push(bindings.getText(unit));
      if (named.length) parts.push('{ ' + named.map((item) => item.getText(unit)).join(', ') + ' }');
      if (clause && !parts.length) throw Error('Missing import bindings for ' + specifier);
      result.push(prefix + (clause ? parts.join(', ') + ' from ' : '') + "'" + target + "';");
    }
    return (
      result
        .join('\n\n')
        .replaceAll('usePreviewEnv', 'useExampleLocale')
        .replaceAll('previewI18n', 'exampleI18n')
        .replaceAll('\r\n', '\n') + '\n'
    );
  }
  files['Example.tsx'] = print(source) + '\nexport default ' + render.text + ';\n';
  for (const [name, code] of Object.entries(files)) {
    if (
      /@ts-(?:ignore|nocheck|expect-error)|@publikit\/[^/\s'"]+\/(?:src|dist)\/|['"]@\/|usePreviewEnv|defineDemo\(/.test(
        code,
      )
    )
      throw Error('Nonportable source ' + source.fileName + ' ' + name);
  }
  return { files, dependencies: [...dependencies].sort() };
}

export function createExampleReader(index = buildDemoIndex()) {
  const pathFor = (id: string) => path.join(DEMOS_DIR, id + '.demo.tsx');
  // Only local symbol identities are needed here. Type checking takes place
  // independently in the consumer, against the installed declarations.
  const program = ts.createProgram(Object.keys(index).map(pathFor), {
    noResolve: true,
    noLib: true,
    types: [],
    jsx: ts.JsxEmit.ReactJSX,
  });
  const checker = program.getTypeChecker();
  return (demo: string): Example[] => {
    const source = program.getSourceFile(pathFor(demo));
    const definition = source && findDefinition(source);
    if (!definition || !source) throw Error('Missing demo ' + demo);
    const entry = text(definition, 'entry');
    if (!entry) throw Error('Missing literal entry ' + demo);
    const recipe = text(definition, 'kind') === 'recipe';
    const stories = elements(definition, 'stories');
    return stories.map((node, i) => {
      if (!ts.isObjectLiteralExpression(node)) throw Error('Invalid story ' + demo);
      const render = property(node, 'render');
      const story = text(node, 'name');
      if (!render || !ts.isIdentifier(render) || !story) throw Error('Expected a named render function for ' + demo);
      const id = recipe && stories.length === 1 ? demo.split('/')[1] : demo.replace('/', '-') + '-' + (i + 1);
      const example = bundle(source, checker, render);
      if (text(definition, 'kind') === 'foundation' && !example.dependencies.includes('@publikit/ui')) {
        example.dependencies.push('@publikit/ui');
        example.dependencies.sort();
      }
      return {
        id,
        demo,
        entry,
        title: index[demo].title,
        story,
        recipe,
        description: [index[demo].description, text(node, 'description')].filter(Boolean).join(' '),
        ...example,
      };
    });
  };
}
