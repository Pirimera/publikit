/**
 * Reads what the shell needs to know about every demo without loading it: the
 * title, description, covered exports and story names, from the `defineDemo`
 * call in each `*.demo.tsx`. Runs in Node, for development and packaging
 * and supplies plain JSON so search can match an
 * export (`DialogTitle`) or a story while the demo modules stay lazy.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export interface DemoSummary {
  title: string;
  description?: string;
  /** Names the demo's `covers` lists. */
  covers: string[];
  /** Story names, in page order. */
  stories: string[];
}

/** Demo id (`<folder>/<slug>`) → its summary. */
export type DemoIndex = Record<string, DemoSummary>;

export const DEMOS_DIR = path.resolve(import.meta.dirname, '../../catalog/demos');
const DEMO_FILE = /\.demo\.tsx$/;

function isText(node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
}

export function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
  for (const item of object.properties) {
    if (
      ts.isPropertyAssignment(item) &&
      (ts.isIdentifier(item.name) || ts.isStringLiteral(item.name)) &&
      item.name.text === name
    ) {
      return item.initializer;
    }
  }
  return undefined;
}

export function text(object: ts.ObjectLiteralExpression, name: string): string | undefined {
  const value = property(object, name);
  return value && isText(value) ? value.text : undefined;
}

export function elements(object: ts.ObjectLiteralExpression, name: string): readonly ts.Expression[] {
  const value = property(object, name);
  return value && ts.isArrayLiteralExpression(value) ? value.elements : [];
}

/** The object passed to `defineDemo(…)`, wherever the call sits in the file. */
export function findDefinition(node: ts.Node): ts.ObjectLiteralExpression | undefined {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineDemo') {
    const [argument] = node.arguments;
    return argument && ts.isObjectLiteralExpression(argument) ? argument : undefined;
  }
  return ts.forEachChild(node, findDefinition);
}

/** The summary of one demo file, or `undefined` when it has no literal `defineDemo({ … })`. */
export function summarizeDemo(source: string, fileName = 'demo.tsx'): DemoSummary | undefined {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  const definition = findDefinition(file);
  const title = definition && text(definition, 'title');
  if (!definition || title === undefined) {
    return undefined;
  }
  return {
    title,
    description: text(definition, 'description'),
    covers: elements(definition, 'covers')
      .filter(isText)
      .map((item) => item.text),
    stories: elements(definition, 'stories').flatMap((story) =>
      ts.isObjectLiteralExpression(story) ? (text(story, 'name') ?? []) : [],
    ),
  };
}

/** Every demo under `catalog/demos/<folder>/<slug>.demo.tsx`. */
export function buildDemoIndex(dir: string = DEMOS_DIR): DemoIndex {
  const index: DemoIndex = {};
  for (const folder of readdirSync(dir, { withFileTypes: true })) {
    if (!folder.isDirectory()) {
      continue;
    }
    for (const file of readdirSync(path.join(dir, folder.name))) {
      if (!DEMO_FILE.test(file)) {
        continue;
      }
      const filePath = path.join(dir, folder.name, file);
      const summary = summarizeDemo(readFileSync(filePath, 'utf8'), filePath);
      if (summary) {
        index[`${folder.name}/${file.replace(DEMO_FILE, '')}`] = summary;
      }
    }
  }
  return index;
}
