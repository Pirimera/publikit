/**
 * Reads component props from the Publikit sources with the TypeScript
 * compiler, for the API tables on each demo page. Shared by the website and the archive builder.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  description?: string;
}

export interface ComponentApi {
  props: PropDoc[];
  /** Props that come from elsewhere, by origin; a short list keeps its names. */
  inherited: { from: string; count: number; names?: string[] }[];
}

/** Export name → its API, for the components of one entry. */
export type EntryApi = Record<string, ComponentApi>;

// Match the compiler's forward-slash source paths on Windows as well as POSIX.
const PUBLIKIT_DIR = path.resolve(import.meta.dirname, '../../packages').replaceAll('\\', '/');
const MAX_TYPE_LENGTH = 160;
/** Up to this many inherited props from one origin are named; more are counted. */
const MAX_NAMED = 24;

/** `@publikit/ui/chart` → the file its package.json `exports` points at. */
export function entryFile(entry: string): string {
  const [, folder, ...rest] = entry.split('/');
  const packageDir = path.join(PUBLIKIT_DIR, folder);
  const manifest = JSON.parse(readFileSync(path.join(packageDir, 'package.json'), 'utf8')) as {
    main?: string;
    exports?: Record<string, string | { import?: string }>;
  };
  const key = rest.length ? `./${rest.join('/')}` : '.';
  const target = manifest.exports?.[key];
  const file = typeof target === 'string' ? target : (target?.import ?? (key === '.' ? manifest.main : undefined));
  if (!file) {
    throw new Error(`No export "${key}" in ${folder}/package.json`);
  }
  return path.join(packageDir, file).replaceAll('\\', '/');
}

let program: ts.Program | undefined;
let stale: ts.Program | undefined;

/** One program over every entry; `invalidate` makes the next read rebuild it, reusing what did not change. */
function getProgram(entries: readonly string[]): ts.Program {
  if (!program || entries.some((entry) => !program?.getSourceFile(entryFile(entry)))) {
    program = ts.createProgram({
      rootNames: entries.map(entryFile),
      options: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        jsx: ts.JsxEmit.ReactJSX,
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        allowImportingTsExtensions: true,
      },
      oldProgram: stale,
    });
    stale = undefined;
  }
  return program;
}

export function invalidate(): void {
  if (program) {
    stale = program;
    program = undefined;
  }
}

function isOwnFile(fileName: string): boolean {
  return fileName.startsWith(PUBLIKIT_DIR + '/') && !fileName.includes('/node_modules/');
}

/** Where an inherited prop comes from: a package name, or "React" for DOM attributes. */
function originOf(fileName: string): string {
  const at = fileName.lastIndexOf('/node_modules/');
  if (at === -1) {
    return 'other';
  }
  const parts = fileName.slice(at + '/node_modules/'.length).split('/');
  const name = parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
  return name === '@types/react' ? 'React (HTML attributes)' : name;
}

/** Defaults written as destructuring initialisers: `function Button({ size = 'md' })`. */
function destructuredDefaults(declaration: ts.Declaration | undefined): Map<string, string> {
  const defaults = new Map<string, string>();
  let fn: ts.SignatureDeclaration | undefined;
  if (
    declaration &&
    (ts.isFunctionDeclaration(declaration) || ts.isArrowFunction(declaration) || ts.isFunctionExpression(declaration))
  ) {
    fn = declaration;
  } else if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer) {
    const init = declaration.initializer;
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
      fn = init;
    }
  }
  const first = fn?.parameters[0]?.name;
  if (first && ts.isObjectBindingPattern(first)) {
    for (const element of first.elements) {
      if (element.initializer) {
        const key = element.propertyName ?? element.name;
        if (ts.isIdentifier(key) || ts.isStringLiteral(key)) {
          defaults.set(key.text, valueText(element.initializer));
        }
      }
    }
  }
  return defaults;
}

/** Source text of a default; string literals in double quotes, as TypeScript prints types. */
function valueText(expression: ts.Expression): string {
  return ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)
    ? JSON.stringify(expression.text)
    : expression.getText();
}

/** Name of a property assignment, when it is a plain identifier or string. */
function propertyName(node: ts.Node): string | undefined {
  return ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
    ? node.name.text
    : undefined;
}

/**
 * The default of a cva variant prop. `VariantProps<typeof buttonVariants>`
 * declares `variant` at `cva(base, { variants: { variant: {…} } })`; its
 * default sits next to `variants`, in `defaultVariants: { variant: 'default' }`.
 */
function cvaDefault(declaration: ts.Declaration | undefined, name: string): string | undefined {
  const variants = declaration?.parent;
  const variantsProperty = variants?.parent;
  const config = variantsProperty?.parent;
  if (
    !variants ||
    !variantsProperty ||
    !config ||
    propertyName(variantsProperty) !== 'variants' ||
    !ts.isObjectLiteralExpression(config)
  ) {
    return undefined;
  }
  const defaults = config.properties.find((property) => propertyName(property) === 'defaultVariants');
  if (!defaults || !ts.isPropertyAssignment(defaults) || !ts.isObjectLiteralExpression(defaults.initializer)) {
    return undefined;
  }
  const value = defaults.initializer.properties.find((property) => propertyName(property) === name);
  return value && ts.isPropertyAssignment(value) ? valueText(value.initializer) : undefined;
}

function cleanType(text: string): string {
  const withoutUndefined = text
    .replace(/import\("[^"]+"\)\./g, '')
    .replace(/ \| undefined$/, '')
    .replace(/^undefined \| /, '');
  return withoutUndefined.length > MAX_TYPE_LENGTH
    ? `${withoutUndefined.slice(0, MAX_TYPE_LENGTH - 1)}…`
    : withoutUndefined;
}

function componentApi(checker: ts.TypeChecker, symbol: ts.Symbol): ComponentApi | undefined {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
  if (!declaration) {
    return undefined;
  }
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
  const signature = type.getCallSignatures()[0];
  if (!signature) {
    return undefined;
  }
  const parameter = signature.getParameters()[0];
  if (!parameter) {
    // A component that reads everything from context: it renders, and takes nothing.
    const returns = checker.typeToString(signature.getReturnType());
    return /Element|ReactNode/.test(returns) ? { props: [], inherited: [] } : undefined;
  }
  const propsType = checker.getTypeOfSymbolAtLocation(parameter, declaration);
  if (!(propsType.flags & ts.TypeFlags.Object) && !propsType.isUnionOrIntersection()) {
    return undefined;
  }
  const defaults = destructuredDefaults(declaration);
  const props: PropDoc[] = [];
  const inherited = new Map<string, string[]>();

  for (const prop of checker.getPropertiesOfType(checker.getApparentType(propsType))) {
    const propDeclaration = prop.valueDeclaration ?? prop.declarations?.[0];
    const fileName = propDeclaration?.getSourceFile().fileName ?? '';
    if (!isOwnFile(fileName) && prop.flags & ts.SymbolFlags.Optional) {
      const from = originOf(fileName);
      inherited.set(from, [...(inherited.get(from) ?? []), prop.name]);
      continue;
    }
    const jsDocDefault = prop
      .getJsDocTags(checker)
      .find((tag) => tag.name === 'default' || tag.name === 'defaultValue');
    const description = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim();
    const propType = checker.getTypeOfSymbolAtLocation(prop, propDeclaration ?? declaration);
    props.push({
      name: prop.name,
      type: cleanType(
        checker.typeToString(
          propType,
          undefined,
          ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope | ts.TypeFormatFlags.NoTruncation,
        ),
      ),
      required: !(prop.flags & ts.SymbolFlags.Optional),
      defaultValue:
        defaults.get(prop.name) ??
        (jsDocDefault ? ts.displayPartsToString(jsDocDefault.text) : undefined) ??
        cvaDefault(propDeclaration, prop.name),
      description: description || undefined,
    });
  }

  if (props.length === 0 && inherited.size === 0) {
    return undefined;
  }
  props.sort((a, b) => Number(b.required) - Number(a.required));
  return {
    props,
    inherited: [...inherited.entries()]
      .map(([from, names]) => ({
        from,
        count: names.length,
        names: names.length <= MAX_NAMED ? names.sort() : undefined,
      }))
      .sort((a, b) => a.count - b.count),
  };
}

/** The API of every component (PascalCase export with a props parameter) of one entry. */
export function extractEntryApi(entry: string, entries: readonly string[]): EntryApi {
  const current = getProgram(entries);
  const checker = current.getTypeChecker();
  const source = current.getSourceFile(entryFile(entry));
  const moduleSymbol = source && checker.getSymbolAtLocation(source);
  if (!moduleSymbol) {
    return {};
  }
  const api: EntryApi = {};
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    if (!/^[A-Z]/.test(exported.name)) {
      continue;
    }
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(symbol.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) {
      continue;
    }
    const component = componentApi(checker, symbol);
    if (component) {
      api[exported.name] = component;
    }
  }
  return api;
}

/** Keys of a closed string-literal union, ignoring null and undefined. Anything wider is not a variant set. */
function finiteStringLiterals(type: ts.Type): string[] | undefined {
  const parts = type.isUnion() ? type.types : [type];
  const keys: string[] = [];
  for (const part of parts) {
    if (part.isStringLiteral()) {
      keys.push(part.value);
      continue;
    }
    if (part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void)) {
      continue;
    }
    return undefined;
  }
  return keys.length > 0 ? keys : undefined;
}

/**
 * Own `variant` props whose type is a closed set of string literals, keyed by
 * export name. The story contract asks each demo to mention those keys.
 */
export function variantKeyMap(entry: string, entries: readonly string[]): Record<string, readonly string[]> {
  const current = getProgram(entries);
  const checker = current.getTypeChecker();
  const source = current.getSourceFile(entryFile(entry));
  const moduleSymbol = source && checker.getSymbolAtLocation(source);
  if (!moduleSymbol) {
    return {};
  }
  const map: Record<string, readonly string[]> = {};
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    if (!/^[A-Z]/.test(exported.name)) {
      continue;
    }
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(symbol.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) {
      continue;
    }
    const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (!declaration) {
      continue;
    }
    const signature = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures()[0];
    const parameter = signature?.getParameters()[0];
    if (!parameter) {
      continue;
    }
    const propsType = checker.getApparentType(checker.getTypeOfSymbolAtLocation(parameter, declaration));
    const prop = checker.getPropertiesOfType(propsType).find((item) => item.name === 'variant');
    if (!prop) {
      continue;
    }
    const propDeclaration = prop.valueDeclaration ?? prop.declarations?.[0];
    const propFile = propDeclaration?.getSourceFile().fileName ?? '';
    // A part that accepts button props (a carousel arrow, an attachment action) inherits
    // every button variant. Only a variant declared beside the component is its own set.
    if (!isOwnFile(propFile) || path.dirname(propFile) !== path.dirname(declaration.getSourceFile().fileName)) {
      continue;
    }
    const propType = checker.getTypeOfSymbolAtLocation(prop, propDeclaration ?? declaration);
    const keys = finiteStringLiterals(propType);
    if (keys) {
      map[exported.name] = keys;
    }
  }
  return map;
}

/** Read the guidance next to the implementation, following public re-exports. */
export function describeExports(entry: string, entries: readonly string[]) {
  const current = getProgram(entries);
  const checker = current.getTypeChecker();
  const source = current.getSourceFile(entryFile(entry));
  const module = source && checker.getSymbolAtLocation(source);
  if (!module) throw Error('Missing entry ' + entry);
  return checker
    .getExportsOfModule(module)
    .map((item) => {
      const symbol = item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item;
      const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
      const name = item.name;
      const slots = new Set<string>();
      let guidance;
      if (declaration && isOwnFile(declaration.getSourceFile().fileName)) {
        const file = declaration.getSourceFile().fileName.replace(/\.tsx?$/, '.publikit.json');
        if (existsSync(file)) guidance = JSON.parse(readFileSync(file, 'utf8'))[name];
        function walk(node: ts.Node) {
          if (
            ts.isJsxAttribute(node) &&
            node.name.getText() === 'data-slot' &&
            node.initializer &&
            ts.isStringLiteral(node.initializer)
          )
            slots.add(node.initializer.text);
          ts.forEachChild(node, walk);
        }
        walk(declaration);
      }
      return { name, kind: symbol.flags & ts.SymbolFlags.Value ? 'value' : 'type', slots: [...slots].sort(), guidance };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
