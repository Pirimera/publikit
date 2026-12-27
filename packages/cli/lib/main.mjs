import { existsSync } from 'node:fs';
import { createFiles, failure } from './files.mjs';
import { doctor, project, readExample } from './project.mjs';
import { installedHere, manageSkill } from './skill.mjs';
import { stylesheet, themeForStyles } from './styles.mjs';

const commands = ['info', 'search', 'inspect', 'recipe', 'styles', 'doctor', 'verify', 'skill'];
const skillActions = ['install', 'update', 'check'];
function search(ctx, query) {
  const tokens = (value) =>
    value
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const terms = tokens(query);
  if (!terms.length) throw failure('MISSING_QUERY', 'Supply a search phrase');
  const items = [
    ...ctx.examples.filter((item) => item.recipe).map((row) => ({ ...row, kind: 'recipe' })),
    ...ctx.components.map((row) => ({ ...row, kind: 'component', title: row.name })),
  ];
  return items
    .map(({ id, title, description = '', guidance, kind, links }) => {
      const words = tokens(title);
      const text = tokens(description + ' ' + (guidance?.choose ?? ''));
      const score =
        terms.reduce(
          (result, term) =>
            result +
            (words.includes(term) ? 8 : words.some((word) => word.startsWith(term)) ? 4 : text.includes(term) ? 1 : 0),
          0,
        ) + (words.join('') === terms.join('') ? 10 : 0);
      return { id, kind, title, score, links };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, 12);
}

function parse(argv) {
  const [command, ...args] = argv.filter((arg) => arg !== '--json');
  const params = [];
  let output,
    write = false;
  const usage = () => {
    throw failure('USAGE', 'Use publikit --help for available commands. --out requires --write and a name.');
  };
  if (!command || command === '--help') {
    if (args.length) usage();
    return {};
  }
  if (!commands.includes(command)) usage();
  for (let i = 0; i < args.length; i++) {
    const value = args[i];
    if (value === '--write') {
      if (write || !['styles', 'recipe'].includes(command)) usage();
      write = true;
    } else if (value === '--out') {
      if (output !== undefined) usage();
      output = args[++i];
      if (!output || output.startsWith('--')) usage();
    } else if (value.startsWith('--') && !(command === 'verify' && value === '--all')) usage();
    else params.push(value);
  }
  if (output && !write) usage();
  if (command === 'skill' && (params.length !== 1 || !skillActions.includes(params[0]))) usage();
  if (command === 'info' && params.length) usage();
  if (['inspect', 'recipe'].includes(command) && params.length !== 1) usage();
  if (command === 'verify' && params.length > 1) usage();
  return { command, params, write, output };
}

export async function execute(root, argv) {
  const { command, params, write, output } = parse(argv);
  if (!command) return { commands, skill: skillActions };
  // Only the CLI's own checkout can supply the source adapter. Never discover
  // executable code by walking a consuming project's directories.
  const workspace = existsSync(new URL('../workspace.mjs', import.meta.url)) ? await import('../workspace.mjs') : null;
  if (command === 'skill') return manageSkill(root, params[0], workspace?.skill);
  const catalogs = workspace && !['info', 'styles'].includes(command) && installedHere(root)
    ? await workspace.workspaceCatalog() : null;
  const ctx = project(root, catalogs);
  const requested = params.length ? params : [...ctx.manifests.keys()];
  if (command === 'info') return ctx.info;
  if (command === 'doctor') {
    const issues = doctor(ctx, requested);
    return { issues };
  }
  if (command === 'styles') {
    const css = stylesheet(requested, ctx.manifests);
    if (!css.imports.length) throw failure('NO_STYLES', 'Select a package that exports styles');
    const name = output ?? 'publikit.css';
    if (!name.endsWith('.css')) throw failure('INVALID_OUTPUT', 'Choose a .css file', name);
    const theme = themeForStyles(css.imports.map((item) => item + '/styles.css'));
    return { ...css, theme, created: write ? createFiles(root, name, css.css) : [] };
  }
  if (!ctx.catalogs.size) throw failure('MISSING_CATALOG', 'Install packages with a schema v1 catalog');
  if (command === 'search') return { matches: search(ctx, params.join(' ')) };
  const [id] = params;
  if (command === 'inspect') {
    const component = ctx.components.find((row) => row.id === id);
    const catalog = ctx.catalogs.get(id?.split('/').slice(0, 2).join('/').split('#')[0]);
    if (!component || !catalog) throw failure('UNKNOWN_COMPONENT', 'No installed component ' + id);
    return {
      ...component,
      version: catalog.version,
      styles: catalog.styles,
      dependencies: catalog.dependencies,
      peers: catalog.peers,
    };
  }
  if (command === 'recipe') {
    const example = readExample(ctx, id);
    return { ...example, created: write ? createFiles(root, output ?? id, example.files) : [] };
  }
  const { verify } = await import('./verify.mjs');
  return verify(ctx, id);
}

export async function main(args) {
  let result;
  try {
    const data = await execute(process.cwd(), args);
    result = { ...data, schemaVersion: 1, ok: !data.issues?.length };
  } catch (error) {
    result = {
      schemaVersion: 1,
      ok: false,
      error: { code: error.code ?? 'FAILED', file: error.file ?? error.path ?? 'package.json', message: error.message },
    };
  }
  if (args.includes('--json')) console.log(JSON.stringify(result));
  else if (result.files)
    console.log(
      JSON.stringify({ ...result, files: Object.keys(result.files) }, null, 2) +
        '\n' +
        Object.entries(result.files)
          .map(([name, code]) => '\n// ' + name + '\n' + code)
          .join(''),
    );
  else console.log(JSON.stringify(result, null, 2));
  return result.ok ? 0 : 1;
}
