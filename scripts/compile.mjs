import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { packages } from './workspace.mjs';

// TypeScript keeps extensionless workspace imports. Resolve those to the actual
// emitted file for both native ESM and NodeNext declaration consumers.
function esmImports(context) {
  return (source) => {
    function visit(node) {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const specifier = node.moduleSpecifier;
        if (specifier?.text.startsWith('.')) {
          const next = rewrite(specifier);
          if (ts.isImportDeclaration(node)) {
            return context.factory.updateImportDeclaration(
              node,
              node.modifiers,
              node.importClause,
              next,
              node.attributes,
            );
          }
          return context.factory.updateExportDeclaration(
            node,
            node.modifiers,
            node.isTypeOnly,
            node.exportClause,
            next,
            node.attributes,
          );
        }
      }
      if (
        ts.isImportTypeNode(node) &&
        ts.isLiteralTypeNode(node.argument) &&
        ts.isStringLiteral(node.argument.literal) &&
        node.argument.literal.text.startsWith('.')
      ) {
        return context.factory.updateImportTypeNode(
          node,
          context.factory.createLiteralTypeNode(rewrite(node.argument.literal)),
          node.attributes,
          node.qualifier,
          node.typeArguments,
          node.isTypeOf,
        );
      }
      if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        node.arguments[0]?.text?.startsWith('.')
      ) {
        return context.factory.updateCallExpression(node, node.expression, node.typeArguments, [
          rewrite(node.arguments[0]),
          ...node.arguments.slice(1),
        ]);
      }
      return ts.visitEachChild(node, visit, context);
    }
    function rewrite(node) {
      const spec = node.text;
      if (/\.(js|json)$/.test(spec)) return node;
      const base = resolve(dirname(source.fileName), spec);
      const target = ['.ts', '.tsx', '/index.ts', '/index.tsx'].find((suffix) => existsSync(base + suffix));
      assert(target, source.fileName + ': unresolved ' + spec);
      return context.factory.createStringLiteral(spec + target.replace(/\.tsx?$/, '.js'));
    }
    return ts.visitNode(source, visit);
  };
}

export function compile(manifests, stage) {
  const roots = [];
  for (const [name, pkg] of manifests) {
    for (const entry of Object.values(pkg.exports)) {
      if (entry.import) roots.push(join(packages, name.slice(10), entry.import));
    }
  }
  // Start only at public entries. Keep module boundaries and peer imports intact.
  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    resolveJsonModule: true,
    strict: true,
    skipLibCheck: true,
    rootDir: packages,
    outDir: stage,
    declaration: true,
    noEmitOnError: true,
    types: [],
    newLine: ts.NewLineKind.LineFeed,
  };
  const program = ts.createProgram(roots, options);
  const result = program.emit(
    undefined,
    (path, text) => {
      const output = relative(stage, path).replaceAll('\\', '/');
      const match = /^([^/]+)\/src\/(.+)$/.exec(output);
      assert(match && manifests.has('@publikit/' + match[1]), 'Unexpected emit: ' + output);
      const target = join(stage, match[1], 'dist', match[2]);
      if (target.endsWith('.js') || target.endsWith('.d.ts')) {
        const pkg = manifests.get('@publikit/' + match[1]);
        const deps = { ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies };
        for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
          if (fileName.startsWith('.')) {
            assert(/\.(js|json)$/.test(fileName), output + ' unresolved specifier ' + fileName);
          } else {
            const dep = fileName
              .split('/')
              .slice(0, fileName.startsWith('@') ? 2 : 1)
              .join('/');
            assert(Object.hasOwn(deps, dep), output + ' undeclared dependency ' + fileName);
          }
        }
      }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, text);
    },
    undefined,
    false,
    { after: [esmImports], afterDeclarations: [esmImports] },
  );
  if (result.emitSkipped || result.diagnostics.length) {
    throw new Error(
      ts.formatDiagnostics(result.diagnostics.slice(0, 15), {
        getCanonicalFileName: (name) => name,
        getCurrentDirectory: () => packages,
        getNewLine: () => '\n',
      }),
    );
  }
}
