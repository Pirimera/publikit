import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { themeForStyles } from './styles.mjs';
import { failure } from './files.mjs';
import { readExample } from './project.mjs';

const normalize = (file) => resolve(file).replaceAll('\\', '/');
const examplePath = (base, id, name) => normalize(join(base, id, name));

/** Overlay the consumer project. No generated files or package-local dependencies. */
export function typeCheck(ts, root, examples) {
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: ['react', 'react-dom'],
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    resolveJsonModule: true,
  };
  const base = join(root, '.publikit-verify');
  const files = new Map(
    examples.flatMap((row) => Object.entries(row.files).map(([name, code]) => [examplePath(base, row.id, name), code])),
  );
  const directories = new Set([normalize(base), ...Array.from(files.keys(), (file) => normalize(dirname(file)))]);
  const original = ts.createCompilerHost(options);
  const host = {
    ...original,
    getCurrentDirectory: () => root,
    fileExists: (file) => files.has(normalize(file)) || original.fileExists(file),
    directoryExists: (dir) => directories.has(normalize(dir)) || original.directoryExists(dir),
    readFile: (file) => files.get(normalize(file)) ?? original.readFile(file),
    getSourceFile(file, ...args) {
      const code = files.get(normalize(file));
      return code === undefined
        ? original.getSourceFile(file, ...args)
        : ts.createSourceFile(file, code, ts.ScriptTarget.ES2022, true);
    },
  };
  const program = ts.createProgram([...files.keys()], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  if (errors.length) {
    const first = errors[0];
    throw failure(
      'TYPES',
      errors.length + ' diagnostics. ' + ts.formatDiagnostics(errors.slice(0, 5), host),
      first.file?.fileName.split('.publikit-verify/').pop() ?? 'package.json',
    );
  }
  return { examples: examples.length, files: files.size, errors: 0 };
}

async function bundle(root, rows, load) {
  const { build } = await load('vite');
  const tailwind = (await load('@tailwindcss/vite')).default;
  const base = join(root, '.publikit-verify');
  const main = normalize(join(base, 'main.tsx'));
  const css = normalize(join(root, 'publikit-verify.css'));
  const files = new Map(
    rows.flatMap((row) => Object.entries(row.files).map(([name, code]) => [examplePath(base, row.id, name), code])),
  );
  const styles = [...new Set(rows.flatMap((row) => row.styles))];
  const theme = themeForStyles(styles);
  files.set(
    css,
    [
      theme.layers,
      '@import "tailwindcss" source(none);',
      ...styles.map((item) => '@import "' + item + '";'),
      theme.palette,
      theme.dark,
      ...rows.map((row) => '@source "./node_modules/' + row.owner + '/docs/examples/' + row.id + '";'),
    ].join('\n'),
  );
  files.set(
    main,
    [
      "import { createRoot } from 'react-dom/client';",
      "import '../publikit-verify.css';",
      ...rows.map((row, i) => 'import Demo' + i + " from './" + row.id + "/Example.tsx';"),
      'const Example=[' + rows.map((_, i) => 'Demo' + i).join(',') + '][Number(location.hash.slice(1))];',
      "createRoot(document.getElementById('root')).render(<Example />);",
    ].join('\n'),
  );
  const virtual = {
    name: 'publikit-example',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id === main) return main;
      if (!id.startsWith('.') || !importer || !files.has(importer)) return;
      const path = normalize(join(dirname(importer), id));
      return [path, path + '.ts', path + '.tsx'].find((key) => files.has(key));
    },
    load: (id) => files.get(id),
  };
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    logLevel: 'silent',
    publicDir: false,
    plugins: [virtual, tailwind()],
    css: { postcss: { plugins: [] } },
    build: { write: false, minify: false, rolldownOptions: { input: main, output: { codeSplitting: false } } },
  });
  const js = result.output.find((entry) => entry.isEntry)?.code;
  const style = result.output.find((entry) => entry.fileName.endsWith('.css'))?.source;
  if (!js || !style) throw failure('BUILD', 'Missing compiled JavaScript or CSS', 'Example.tsx');
  return { js, style };
}

async function check(page, id) {
  const shown = (text) => page.getByText(text, { exact: true }).first().waitFor();
  switch (id) {
    case 'list-detail':
      await page.getByText('Review copy', { exact: true }).click();
      return shown('Check names and captions.');
    case 'switch-layout': {
      const button = (name) => page.getByRole('button', { name, exact: true });
      await button('Choose artwork').click();
      await button('List').click();
      await page.getByRole('button', { name: 'Choose artwork', pressed: true }).waitFor();
      await button('Table').click();
      await page.getByRole('grid').waitFor();
      await button('Inbox').click();
      await shown('Select the cover image.');
      await button('Summary').click();
      await shown('Loaded');
      await button('Card').click();
      return page.getByRole('button', { name: 'Choose artwork', pressed: true }).waitFor();
    }
    case 'filtered-summary': {
      const input = page.getByRole('textbox');
      await input.fill('art');
      await shown('Choose artwork');
      await shown('1');
      await input.fill('none');
      return shown('No records found');
    }
    case 'filtered-list':
      await page.locator('input').first().fill('Budget');
      await shown('Budget airlines cut winter routes');
      return page.getByText('Why the river turned green').waitFor({ state: 'hidden' });
    case 'read-only-kanban':
      await shown('Review copy');
      await shown('Choose artwork');
      if (await page.locator('[draggable=true],[aria-keyshortcuts*="Arrow"]').count())
        throw Error('Board has move controls');
      return;
    case 'generated-report':
      await page.getByRole('region', { name: 'Record report' }).waitFor();
      await shown('Total records');
      return shown('Choose artwork');
    case 'create-drawer':
      await page.getByLabel('Title', { exact: true }).fill('Daily briefing');
      await page.getByRole('button', { name: 'Create story' }).click();
      return page.getByRole('status').filter({ hasText: 'Daily briefing' }).waitFor();
    case 'shared-navigation':
      await page.locator('a[href="#/tasks"]').first().click();
      return shown('Current path: /tasks');
    case 'editor-host':
      await page.locator('[contenteditable=true]').first().waitFor();
      return page.waitForFunction(
        () =>
          document.body.innerText.includes('Stand-up notes') ||
          Array.from(document.querySelectorAll('input,textarea')).some((field) => field.value === 'Stand-up notes'),
      );
    default:
      throw failure('NO_BEHAVIOR', 'Choose an installed recipe with a behavior check', id + '/Example.tsx');
  }
}

export async function verify(context, id) {
  const { root, examples } = context;
  const require = createRequire(join(root, 'package.json'));
  const recipes = examples.filter((row) => row.recipe);
  const ids = id === '--all' ? recipes.map((row) => row.id) : [id ?? recipes[0]?.id];
  if (!ids.length || ids.some((key) => !recipes.some((row) => row.id === key)))
    throw failure('UNKNOWN_RECIPE', 'Choose an installed recipe');
  const rows = ids.map((key) => readExample(context, key));
  const load = async (name) => import(pathToFileURL(require.resolve(name)).href);
  const types = typeCheck(require('typescript'), root, rows);
  const { js, style } = await bundle(root, rows, load).catch((error) => {
    throw failure('BUILD', error.message, error.id ?? 'package.json');
  });
  const browser = await require('@playwright/test').chromium.launch({
    channel: process.env.PUBLIKIT_BROWSER || undefined,
  });
  try {
    for (const [index, row] of rows.entries()) {
      const page = await browser.newPage({ serviceWorkers: 'block' });
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const origin = 'https://publikit.invalid/';
      await page.route('**/*', (route) => {
        const url = route.request().url();
        if (url === origin + 'app.js') return route.fulfill({ contentType: 'text/javascript', body: js });
        if (url === origin + 'app.css') return route.fulfill({ contentType: 'text/css', body: style });
        if (url === origin)
          return route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><link rel="stylesheet" href="/app.css"><div id="root" style="height:720px"></div><script type="module" src="/app.js"></script>',
          });
        return route.abort();
      });
      try {
        await page.goto(origin + '#' + index);
        await check(page, row.id);
        if (errors.length) throw Error(errors[0]);
      } catch (error) {
        throw failure('BEHAVIOR', errors[0] ?? error.message, row.id + '/Example.tsx');
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return { types, build: true, behaviors: ids };
}
