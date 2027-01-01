import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';
import { checkPublicDirectory } from './project.mjs';
import { libraries, repo } from './workspace.mjs';
const packages = libraries();

const web = join(repo, 'apps/web');
const fromWeb = createRequire(join(web, 'package.json'));
const axe = fromWeb('axe-core');
const ts = fromWeb('typescript');

function checkExamples(examples) {
  const files = new Map(examples.map((code, i) => [join(web, 'example-' + i + '.tsx'), code]));
  const options = {
    noEmit: true, strict: true, skipLibCheck: true, types: [],
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
  };
  const host = ts.createCompilerHost(options);
  const { readFile, fileExists } = host;
  host.fileExists = (path) => files.has(resolve(path)) || fileExists(path);
  host.readFile = (path) => files.get(resolve(path)) ?? readFile(path);
  const program = ts.createProgram([...files.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
}

checkPublicDirectory(join(web, 'dist'), 'Product website');
const server = await preview({
  root: web, configFile: false, appType: 'mpa',
  preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
});
const url = server.resolvedUrls.local[0];
const docs = 'docs/ui/calendar/';
const errors = [];
const examples = [];
let browser;

async function ready(page) {
  await expect(page.locator('.site-calendar')).toBeVisible();
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

async function inspect(page, lang, route, mobile) {
  const path = (lang === 'en' ? '' : lang + '/') + route;
  await page.goto(url + path);
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  assert.equal(await page.locator('html').evaluate((el) => el.classList.contains('dark')), mobile);
  await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  // The example applications load after the page; check them, not their loading state.
  if (route.startsWith('examples/')) {
    await expect(page.locator('.doc-tool')).toBeVisible();
    await expect(page.locator('.doc-tool .doc-loading, .doc-tool [aria-busy=true]')).toHaveCount(0);
    if (route.endsWith('journal/')) await expect(page.locator('[data-report=ready]')).toBeVisible();
  }
  if (route === 'docs/timeline/timeline/') {
    // ExampleCard loads on intersection. The read-only chart has no buttons,
    // so its measured scroll viewport must itself be reachable by keyboard.
    const preview = page.locator('#timeline-timeline-3 .doc-preview');
    await preview.scrollIntoViewIfNeeded();
    const viewport = preview.locator('.doc-sample [data-slot="scroll-area-viewport"]');
    await expect(viewport).toHaveAttribute('tabindex', '0');
    const start = await viewport.evaluate(el => el.scrollLeft);
    await viewport.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
    await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).not.toBe(start);
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow on /' + path);
  if (route === docs || route === 'docs/ui/button/') {
    await expect(page.locator('.scenario,.work-tools')).toHaveCount(0);
    await expect(page.locator('.doc-story[data-example]')).toHaveCount(route === docs ? 10 : 4);
    if (route === docs) await page.locator('.lab .controls-right [aria-expanded]').click();
    else await expect(page.locator('#ui-button-1 .doc-sample button').first()).toBeVisible();
  }
  if (route === 'docs/agents/') {
    const section = page.locator('#cli');
    const titles = { en: 'Set up the project skill', tr: 'Proje skill’ini kurun', ar: 'إعداد مهارة المشروع' };
    await expect(section.locator('h2')).toHaveText(titles[lang]);
    for (const term of ['@publikit/cli', 'dependencies', 'devDependencies']) {
      await expect(section.locator('p').first()).toContainText(term);
    }
    await expect(page.locator('.toc a[href="#cli"]')).toHaveText(titles[lang]);
  }
  if (route === 'docs/' || route === 'docs/agents/') {
    const agents = route === 'docs/agents/';
    const chooser = page.locator('.managers');
    await expect(chooser.getByRole('radio')).toHaveCount(3);
    await expect(chooser.getByRole('radio', { name: 'npm', exact: true })).toBeChecked();
    for (const [name, install, exact, cli] of [
      ['npm', 'npm install', '--save-exact', 'npm exec --offline --no -- publikit'],
      ['pnpm', 'pnpm add', '--save-exact', 'pnpm exec publikit'],
      ['Bun', 'bun add', '--exact', 'bun run publikit'],
    ]) {
      await chooser.getByRole('radio', { name, exact: true }).check();
      const code = chooser.locator('.commands:visible pre[dir="ltr"] code');
      await expect(code).toHaveCount(agents ? 4 : 1);
      const id = agents ? '@publikit/cli' : '@publikit/ui';
      const pkg = id + '@' + packages.get(id).version;
      await expect(code.first()).toHaveText(install + (agents ? ' -D ' : ' ') + exact + ' ' + pkg);
      if (agents) {
        await expect(code.nth(1)).toHaveText(cli + ' skill install\n' + cli + ' skill check --json');
        await expect(code.nth(2)).toHaveText(cli + ' skill update');
        await expect(code.nth(3)).toContainText(cli + ' verify filtered-list');
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' ' + name);
    }
  }
  if (route === docs) {
    await expect(page.locator('pre code').first()).toContainText('locale="' + lang + '"');
    await expect(page.locator('.source pre')).toHaveAttribute('dir', 'ltr');
  }
  const nav = page.locator('.mast #navigation a');
  const prefix = lang === 'en' ? '/' : '/' + lang + '/';
  await expect(nav).toHaveCount(2);
  await expect(nav.first()).toHaveAttribute('href', prefix);
  await expect(nav.last()).toHaveAttribute('href', prefix + 'docs/');
  await expect(page.locator('.mast #preview-options select')).toHaveCount(route ? 4 : 0);
  await expect(page.locator('main #preview-options, main .preview-controls')).toHaveCount(0);
  if (mobile) {
    await page.locator('.hamburger').click();
    await expect(page.locator('#mobile-navigation')).toBeVisible();
    if (route) await expect(page.locator('.site-drawer .side-menu')).toBeVisible();
    const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(el => el.id));
    assert.equal(ids.length, new Set(ids).size, path + ' duplicate ids with drawer open');
    await page.keyboard.press('Escape');
    await expect(page.locator('.hamburger')).toBeFocused();
  }
  if (route) {
    const side = page.locator('.site-side');
    if (mobile) await expect(side).toBeHidden();
    else {
      await expect(side.locator('[aria-current]')).toBeInViewport();
      const bounds = await side.boundingBox();
      const main = await page.locator('header.reading').boundingBox();
      assert.ok(lang === 'ar' ? main.x + main.width <= bounds.x : bounds.x + bounds.width <= main.x);
    }
  }
  await expect(page.locator('footer p')).toHaveText({
    en: 'Visits are measured with Cloudflare Web Analytics, without cookies.',
    tr: 'Ziyaretler, çerez kullanılmadan Cloudflare Web Analytics ile ölçülür.',
    ar: 'تُقاس الزيارات باستخدام Cloudflare Web Analytics دون ملفات تعريف الارتباط.',
  }[lang]);
  await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run();
    return violations.map(({ id, impact, nodes }) => [id, impact, nodes[0].target, nodes[0].failureSummary]);
  });
  assert.deepEqual(issues, [], path + ' ' + JSON.stringify(issues));
}

const checkedRoutes = [
  '', docs, 'docs/', 'docs/ui/input/', 'docs/recipes/list-detail/', 'docs/recipes/switch-layout/', 'docs/agents/', 'docs/generative-ui/',
  'docs/ui/button/', 'docs/ui/switch/', 'docs/timeline/timeline/', 'examples/agent/', 'examples/generate/', 'examples/field-journal/',
];

async function sidebarJourney(page, mobile) {
  await page.goto(url + 'docs/');
  const sidebar = page.locator(mobile ? '.site-drawer .side-menu' : '.site-side .side-menu');
  const show = async () => {
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    if (mobile) await page.locator('.hamburger').click();
    await expect(sidebar).toBeVisible();
  };
  await show();
  if (!mobile) {
    const toggle = page.locator('.toggle-side');
    await toggle.click();
    await expect(sidebar).toBeHidden();
    await toggle.click();
    await expect(sidebar).toBeVisible();
  }
  const groups = sidebar.locator('.side-disclosure');
  const actions = sidebar.locator('[data-group=actions] .side-disclosure');
  await sidebar.locator('.side-expand').click();
  await expect(groups.first()).toHaveAttribute('aria-expanded', 'true');
  await sidebar.locator('.side-expand').click();
  await expect(actions).toHaveAttribute('aria-expanded', 'false');
  await actions.click();
  const field = sidebar.locator('input');
  await field.fill('no-match-999');
  await expect(sidebar.getByRole('status')).toBeVisible();
  await sidebar.locator('.side-field button').click();
  await expect(field).toBeFocused();
  await expect(actions).toHaveAttribute('aria-expanded', 'true');
  await field.fill('ui/input');
  await field.press('Enter');
  await expect(page).toHaveURL(url + 'docs/ui/input/');
  await expect(page.locator('.doc-story')).toHaveCount(5);
  if (mobile) await page.locator('.toc-trigger').click();
  await page.locator('.toc a[href="#ui-input-2"]').click();
  await expect(page.locator('#ui-input-2 h2')).toBeInViewport();
  await expect(page.locator('.toc a[aria-current]')).toHaveAttribute('href', '#ui-input-2');
  await show();
  await expect(sidebar.locator('.side-leaves [aria-current]')).toBeInViewport();
  await expect(actions).toHaveAttribute('aria-expanded', 'true');
  await expect(sidebar.locator('.side-leaves [aria-current]')).toHaveText('Input');
}

async function catalogJourney(page) {
  await page.goto(url + 'docs/');
  await page.locator('#catalog > summary').click();
  const filter = page.locator('.filters input');
  await filter.fill('no-such-control-9');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.locator('.filters button').click();
  await filter.fill('ui/input');
  await page.locator('.catalog-grid a[href="/docs/ui/input/"]').click();
  await expect(page).toHaveURL(url + 'docs/ui/input/');
  await expect(page.locator('.scenario select')).toHaveCount(0);
  await page.goto(url + 'docs/ui/input/?example=ui-input-2');
  await expect(page.locator('#ui-input-2 h2')).toBeInViewport();
  const first = page.locator('#ui-input-1');
  const text = first.locator('.doc-sample input').first();
  await text.fill('Keep the preview');
  const sourceToggle = first.locator('.doc-actions button');
  await sourceToggle.click();
  await expect(first.locator('.source code')).toContainText('export default');
  await expect(page.locator('#ui-input-2 .source')).toHaveCount(0);
  await sourceToggle.click();
  await expect(text).toHaveValue('Keep the preview');
  await expect(page.locator('#ui-input-2 .doc-actions a')).toHaveAttribute('href', /frame\/.*story=States/);
  await page.locator('.find').click();
  const search = page.getByRole('dialog').getByRole('textbox');
  await search.fill('list-detail');
  await page.locator('.matches a[href*="docs/recipes/list-detail/"]').first().click();
  const recipe = page.locator('#list-detail');
  await expect(recipe.locator('.doc-sample')).toBeVisible();
  await recipe.locator('.doc-actions button').click();
  await recipe.locator('.source-tools select').selectOption('records.ts');
  await expect(page.locator('.source code')).toContainText('RecordItem');
  await page.locator('.source .copy-action').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('RecordItem');
  await page.goto(url + '#/generate');
  await expect(page).toHaveURL(url + 'examples/generate/');
  await page.goto(url + '#/journal');
  await expect(page).toHaveURL(url + 'examples/field-journal/');
  await page.goto(url + '#/agent');
  await expect(page).toHaveURL(url + 'examples/agent/');
  const runExample = page.getByRole('button', { name: 'Run example' });
  const outcome = page.getByRole('region', { name: 'Outcome' }).getByRole('status');
  await page.getByRole('button', { name: 'Move a card' }).click();
  await runExample.click();
  await expect(outcome).toHaveText('Applied');
  await page.getByRole('button', { name: 'Read-only board' }).click();
  await runExample.click();
  await expect(outcome).toHaveText('Denied');
  assert.equal((await page.request.get(url + 'docs/unknown/')).status(), 404);
  await page.goto(url + '404.html');
  await expect(page.locator('main h1')).toHaveText('404');
  await page.locator('a[href="/tr/docs/"]').click();
  await expect(page).toHaveURL(url + 'tr/docs/');
}

async function previewJourney(page, mobile) {
  await page.goto(url + 'docs/ui/button/');
  const controls = page.locator('.mast #preview-options');
  const open = async () => {
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    if (mobile) await page.locator('.preview-trigger').click();
    await expect(controls).toBeVisible();
  };
  await open();
  const selects = controls.locator('select');
  await selects.nth(0).selectOption('ar');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const sample = page.locator('#ui-button-1');
  const first = sample.locator('.doc-sample');
  await expect(first).toHaveAttribute('lang', 'ar');
  await expect(first).toHaveAttribute('dir', 'rtl');
  await expect(first.locator('button').first()).toHaveCSS('direction', 'rtl');
  await selects.nth(1).selectOption('ltr');
  await expect(first).toHaveAttribute('dir', 'ltr');
  await expect(sample.locator('iframe')).toHaveCount(0);
  await selects.nth(2).selectOption('mobile');
  await expect(sample.locator('iframe')).toHaveAttribute('src', /inset=34/);
  await expect(sample.locator('iframe')).toHaveCSS('width', '390px');
  await selects.nth(3).selectOption('direction');
  for (const id of ['#ui-button-1','#ui-button-2']) {
    await expect(page.locator(id + ' iframe')).toHaveCount(2);
    await expect(page.locator(id + ' iframe').last()).toHaveAttribute('src', /dir=rtl/);
  }
  await page.goto(url + 'docs/ui/input/');
  await open();
  await expect(selects.nth(3)).toHaveValue('direction');
  await expect(page.locator('#ui-input-1 iframe')).toHaveCount(2);
  await controls.locator('.preview-reset').click();
  await expect(page.locator('#ui-input-1 .doc-sample')).toBeVisible();
  await expect(page.locator('#ui-input-1 iframe')).toHaveCount(0);
  await selects.nth(3).selectOption('direction');
  await expect(page.locator('#ui-input-1 .doc-sample')).toBeVisible();
  await expect(page.locator('#ui-input-1 iframe')).toHaveCount(1);
  await expect(page.locator('#ui-input-1 iframe')).toHaveAttribute('src', /dir=rtl/);
  // Both sides reach the end of the comparison, whichever is taller.
  await expect.poll(() => page.locator('#ui-input-1 .preview-pane').evaluateAll(panes =>
    panes.map(pane => Math.round(pane.getBoundingClientRect().bottom - pane.lastElementChild.getBoundingClientRect().bottom)))).toEqual([0, 0]);
  await controls.locator('.preview-reset').click();
  // A full-height story fills a box on the page; it needs no frame.
  await page.goto(url + 'docs/views/list-view/');
  const rows = page.locator('#views-list-view-1');
  await expect(rows.locator('.doc-fill')).toHaveCSS('height', '520px');
  await expect(rows.locator('iframe')).toHaveCount(0);
  await open();
  if (mobile) {
    await page.keyboard.press('Escape');
    await expect(page.locator('.preview-trigger')).toBeFocused();
  }
}

async function checkColorPicker(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/colorpicker/color-picker/');
  const sample = async index => {
    const preview = page.locator('#colorpicker-color-picker-' + index + ' .doc-preview');
    await preview.scrollIntoViewIfNeeded();
    const example = preview.locator('.doc-sample');
    await expect(example).toBeVisible({ timeout: 15000 });
    return example;
  };
  const fields = await sample(5);
  await page.keyboard.press('Escape');
  const channels = fields.locator('[data-slot=color-picker-fields]').first();
  await expect(channels.getByRole('spinbutton')).toHaveCount(4);
  assert(await channels.locator('input').evaluateAll(inputs => inputs.every(el => el.scrollWidth <= el.clientWidth + 1)));
  await channels.getByRole('button').click();
  await expect(channels.getByRole('spinbutton', { name: 'Hue' })).toBeVisible();
  assert(await channels.locator('input').evaluateAll(inputs => inputs.every(el => el.scrollWidth <= el.clientWidth + 1)));

  const panel = await sample(3);
  await page.keyboard.press('Escape');
  const area = panel.locator('[data-slot=color-picker-area]');
  await area.scrollIntoViewIfNeeded();
  const canvas = area.locator('canvas');
  await expect(canvas).toBeVisible();
  assert.equal(await canvas.evaluate(el => getComputedStyle(el).scale.startsWith('-1')), mobile);
  const box = await area.boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.65, { steps: 8 });
  await page.mouse.up();
  const thumb = area.getByRole('slider');
  const saturation = Number(await thumb.getAttribute('aria-valuenow'));
  assert(Math.abs(saturation - (mobile ? 80 : 20)) < 2);
  const opacity = panel.getByRole('slider', { name: 'Opacity' });
  await opacity.press('Home');
  const safe = panel.getByRole('button', { name: 'Random accessible color' });
  await expect(safe).toBeDisabled();
  await expect(panel.locator('[data-slot=color-picker-contrast]')).toContainText('1.00 : 1');
  await opacity.press('End');
  await expect(safe).toBeEnabled();
  await safe.click();
  await expect(panel.locator('[data-slot=color-picker-contrast] [aria-live]')).toContainText('Passes AA');
}

async function checkNavigationRail(page, mobile) {
  const original = page.viewportSize();
  try {
    const width = mobile ? 820 : 1280;
    await page.setViewportSize({ width, height: 400 });
    await page.goto(url + (mobile ? 'ar/' : '') + 'docs/navigationrail/navigation-rail/');
    const rail = page.locator('#navigationrail-navigation-rail-1 [data-slot=navigation-rail]');
    const more = rail.getByRole('button', { name: mobile ? 'تطبيقات أخرى' : 'More apps' });
    const edit = rail.getByRole('button', { name: mobile ? 'تخصيص التنقل' : 'Customize navigation' });
    const dialog = page.getByRole('dialog');
    await edit.scrollIntoViewIfNeeded();
    await edit.press('Enter');
    const grip = dialog.getByRole('button', { name: mobile ? 'إعادة ترتيب Home' : 'Reorder Home' });
    await expect(grip).toBeVisible();
    await expect.poll(async () => {
      const panel = await dialog.boundingBox();
      const host = await rail.boundingBox();
      return panel && host && panel.y >= 0 && panel.y + panel.height <= 400 &&
        (mobile ? panel.x + panel.width <= host.x : panel.x >= host.x + host.width);
    }).toBe(true);
    const rows = dialog.getByRole('listitem');
    await grip.press('Space');
    await page.keyboard.press('ArrowDown');
    await expect(rows.first()).toHaveText('Inbox');
    await page.keyboard.press('Escape');
    await expect(rows.first()).toHaveText('Home');
    await expect(grip).toBeFocused();
    await grip.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(rail.getByRole('link').first()).toContainText('Inbox');
    await expect(grip).toBeFocused();
    const last = dialog.getByRole('switch').last();
    await last.focus();
    await expect(last).toBeInViewport({ ratio: 0.95 });
    await expect.poll(() => dialog.locator('[data-slot=scroll-area-viewport]').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await last.press('Space');
    await expect(last).toHaveAttribute('aria-checked', 'false');
    await dialog.getByRole('button', { name: mobile ? 'إعادة تعيين' : 'Reset' }).click();
    await expect(rows.first()).toHaveText('Home');
    await expect(last).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(edit).toBeFocused();
    await more.press('Enter');
    await expect(dialog.getByRole('link', { name: 'Files' })).toBeVisible();
    await page.setViewportSize({ width: 360, height: 560 });
    await expect(rail).toBeHidden();
    // A hidden anchor also hides the dialog before the resize observer has closed it.
    await expect(rail.locator('button[aria-expanded=true]')).toHaveCount(0);
    await expect(dialog).toBeHidden();
    await page.setViewportSize({ width, height: 500 });
    await expect(rail).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.press('Enter');
    await dialog.getByRole('link', { name: 'Files' }).click();
    await expect(more).toHaveAttribute('aria-current', 'true');
    await expect(dialog).toBeHidden();

    const shortRail = page.locator('#navigationrail-navigation-rail-2 [data-slot=navigation-rail]');
    const down = shortRail.getByLabel('Scroll down');
    await down.focus();
    for (let step = 0; step < 12 && await down.getAttribute('aria-disabled') !== 'true'; step++) {
      await down.press('Enter');
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await expect(down).toHaveAttribute('aria-disabled', 'true');
    await expect(down).toBeFocused();
    await expect(down).toHaveAttribute('aria-hidden', 'false');
    await page.keyboard.press('Shift+Tab');
    await expect(down).toHaveAttribute('aria-hidden', 'true');
  } finally {
    await page.setViewportSize(original);
  }
}

async function checkTimeline(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/timeline/timeline/');
  const sample = page.locator('#timeline-timeline-2 .doc-sample');
  await sample.scrollIntoViewIfNeeded();
  const first = sample.locator('[data-span-id="b1"]');
  const second = sample.locator('[data-span-id="b2"]');
  const forward = mobile ? 'ArrowLeft' : 'ArrowRight';
  const width = (bar) => bar.evaluate((el) => Math.round(el.getBoundingClientRect().width));
  await expect(first).toHaveAttribute('tabindex', '0');
  assert.ok(await sample.evaluate((el) => el.clientWidth <= innerWidth), 'Timeline should scroll inside the chart');
  const start = await first.evaluate((el) => el.style.insetInlineStart);
  await first.press(forward);
  await expect.poll(() => first.evaluate((el) => el.style.insetInlineStart)).not.toBe(start);
  await expect.poll(() => width(first)).toBe(84);
  await first.press('Shift+' + forward);
  await expect.poll(() => width(first)).toBe(112);
  await first.press('Control+Shift+' + forward);
  await expect.poll(() => width(first)).toBe(84);
  await first.press('Shift+ArrowDown');
  await expect(second).toBeFocused();
  await second.press('ArrowUp');
  await expect(sample.locator('[data-timeline-row="person-1"] [data-span-id="b2"]')).toBeVisible();
  await expect.poll(() => width(second)).toBe(56);
  const create = sample.getByRole('button', { name: 'New leave: Amara Okafor' });
  await create.press('Enter');
  await create.press(forward);
  await create.press('Enter');
  const added = sample.locator('[data-span-id="b3"]');
  await expect.poll(() => width(added)).toBe(56);
  await sample.getByRole('button', { name: 'Zoom out' }).click();
  await expect.poll(() => width(added)).toBe(24);
  await added.press('Shift+' + (mobile ? 'ArrowRight' : 'ArrowLeft'));
  await expect.poll(() => width(added)).toBe(12);
  await added.press(forward);
  await expect.poll(() => width(added)).toBe(12);
}

async function checkBottomNavigation(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/bottomnavigation/bottom-navigation/');
  // Constrain the example independently of the browser width and the documentation sidebar.
  await page.addStyleTag({ content: `
    :root { --safe-area-bottom: 34px; --safe-area-left: 20px; --safe-area-right: 12px; }
    .doc-card { max-width: 290px; }
  ` });
  const bar = async index => {
    const preview = page.locator('#bottomnavigation-bottom-navigation-' + index + ' .doc-preview');
    await preview.scrollIntoViewIfNeeded();
    const nav = preview.locator('[data-slot=bottom-navigation]');
    await expect(nav).toBeVisible({ timeout: 15000 });
    return nav;
  };
  const docked = await bar(2);
  const items = docked.locator('[data-slot=item]');
  await expect(items).toHaveCount(3);
  await expect(docked.getByRole('link', { name: 'Documents' })).toBeVisible();
  await expect(docked).toHaveCSS('padding-bottom', '34px');
  assert.equal((await docked.boundingBox()).height, 98);
  assert(await docked.locator('[data-slot=item], [data-slot=more-button]').evaluateAll(nodes =>
    nodes.every(node => node.offsetWidth >= 44 && node.offsetHeight >= 44)));
  const more = docked.getByRole('button', { name: /^More/ });
  await more.click();
  const grid = page.locator('[data-slot=more-grid]');
  await expect(grid).toHaveCSS('padding-bottom', '50px');
  await expect(grid).toHaveCSS('direction', mobile ? 'rtl' : 'ltr');
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await more.press('Enter');
  await grid.getByRole('link', { name: 'Settings' }).click();
  await expect(grid).not.toBeVisible();
  await expect(more).toHaveAttribute('aria-current', 'true');
  const floating = await bar(3);
  await expect(floating).toHaveCSS('bottom', '46px');
  assert.equal((await floating.boundingBox()).height, 64);
  const scroll = await bar(4);
  const strip = scroll.locator('[data-slot=scroll-area]');
  const last = scroll.getByRole('link', { name: 'Settings' });
  // Simulate an external route change without Playwright scrolling the destination into view.
  await last.evaluate(link => link.click());
  await expect(last).toHaveAttribute('aria-current', 'page');
  await expect.poll(async () => {
    const area = await strip.boundingBox();
    const item = await last.boundingBox();
    return item.x >= area.x - 1 && item.x + item.width <= area.x + area.width + 1;
  }).toBe(true);
  const reselect = await bar(6);
  await reselect.getByRole('link', { name: 'Home' }).press('Enter');
  await expect(page.getByText('Reselected 1 time', { exact: true })).toBeVisible();
}

async function checkActivity(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/activity/activity/');
  // The preview only mounts when its placeholder reaches the viewport.
  const preview = page.locator('#activity-activity-1 .doc-preview');
  await preview.scrollIntoViewIfNeeded();
  const thread = preview.locator('.doc-sample');
  const button = name => thread.getByRole('button', { name, exact: true });
  const field = thread.getByPlaceholder('Add a comment…');
  await expect(field).toBeVisible({ timeout: 15000 });
  const actions = thread.locator('[data-slot=message] [role=group]');
  assert(await actions.evaluateAll(groups => groups.length > 0 && groups.every(el => el.scrollWidth <= el.clientWidth + 1)));
  await button('1 reply').click();
  const toggle = button('Hide replies');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  assert(await toggle.evaluate(el => document.getElementById(el.getAttribute('aria-controls'))?.isConnected));
  await toggle.click();
  await button('Load older').click();
  await expect(button('Load older')).toHaveCount(0);
  await field.fill('@May');
  await expect(page.getByRole('option', { name: /Maya Keller/ })).toBeVisible();
  await field.press('Enter');
  await expect(field).toHaveValue(/@Maya Keller/);
  await field.fill('Test fail');
  await field.press('Enter');
  await button('Try again').click();
  const message = thread.locator('[data-slot=message]').filter({ hasText: 'Test fail' });
  await message.getByRole('button', { name: 'Edit', exact: true }).click();
  const edit = thread.locator('[data-slot=message] textarea:visible');
  await edit.fill('Updated comment');
  await edit.press('Enter');
  await expect(thread.getByText('Updated comment', { exact: true })).toBeVisible();
  await thread.locator('input[type=file]').setInputFiles({
    name: 'preview.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
  });
  await button('Remove preview.png').click();
  await expect(thread.getByText('preview.png')).toHaveCount(0);
}

async function checkGenerate(page) {
  await page.goto(url + 'examples/generate/');
  const tool = page.locator('.doc-tool');
  const preview = tool.getByRole('region', { name: 'Report preview' });
  const layout = tool.getByLabel('Generated layout');
  const scenario = async (name) => {
    await tool.getByLabel('Scenario', { exact: true }).click();
    await page.getByRole('option', { name, exact: true }).click();
  };
  await expect(preview.getByText('10 of 17')).toBeVisible();
  await expect(preview.getByText('Review launch copy')).toBeVisible();
  await scenario('Slow stream');
  await tool.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(preview).toHaveCount(0);
  await expect(tool.getByText('No data is visible.')).toBeVisible();
  await scenario('Complete response');
  await expect(preview).toBeVisible();
  await expect(tool.getByRole('button', { name: /^(JSON|OpenUI)$/ })).toHaveCount(0);
  expect(JSON.parse(await layout.inputValue()).type).toBe('Report');
  await expect(layout).toBeEditable();
  await layout.fill('{"type":"Report","sections":[{"type":"Metric","source":"overdueCount","value":999}]}');
  await tool.getByRole('button', { name: 'Replay', exact: true }).click();
  await expect(tool.getByText('You have 17 overdue tasks.')).toBeVisible();
  await expect(preview).toHaveCount(0);
  await scenario('Access revoked');
  await expect(tool.getByText('Access revoked. Report removed.')).toBeVisible();
  await expect(tool.getByText('You have 17 overdue tasks.')).toHaveCount(0);
  await expect(tool.locator('dl')).toHaveCount(0);
  await expect(layout).toHaveValue('');
  await expect(preview).toHaveCount(0);
}

async function checkLayoutSwitch(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/recipes/switch-layout/');
  const sample = page.locator('.doc-sample').first();
  const button = name => sample.getByRole('button', { name, exact: true });
  await button('Choose artwork').click();
  await button('List').click();
  await expect(button('Choose artwork')).toHaveAttribute('aria-pressed', 'true');
  await button('Table').click();
  await expect(sample.getByRole('grid')).toBeVisible();
  await button('Inbox').click();
  await expect(sample.getByText('Select the cover image.')).toBeVisible();
  await button('Summary').click();
  await expect(sample.getByText('Loaded')).toBeVisible();
  await button('Card').click();
  await expect(button('Choose artwork')).toHaveAttribute('aria-pressed', 'true');
}

async function checkMeasuredRows(page) {
  await page.goto(url + 'docs/ui/virtual-list/');
  const sample = page.locator('#ui-virtual-list-1 .doc-sample');
  const reports = sample.locator('article');
  const toggle = sample.getByRole('button', { name: 'Compact spacing' });
  await expect(reports.nth(2)).toBeVisible();
  const spacing = () => reports.evaluateAll(nodes => {
    const boxes = nodes.map(node => node.getBoundingClientRect());
    return [...new Set(boxes.slice(1).map((box, index) => Math.round(box.top - boxes[index].bottom)))];
  });
  await expect.poll(spacing).toEqual([16]);
  await toggle.click();
  await expect.poll(spacing).toEqual([0]);
  await toggle.click();
  await expect.poll(spacing).toEqual([16]);
  const viewport = sample.locator('[data-slot="scroll-area-viewport"]');
  await viewport.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(sample.getByRole('heading', { name: 'Field report 500' })).toBeVisible();
  assert.ok(await reports.count() < 50);
}

async function checkTableRows(page, mobile) {
  const open = async (route, id) => {
    await page.goto(url + (mobile ? 'ar/' : '') + 'docs/' + route + '/');
    const preview = page.locator('#' + id + ' .doc-preview');
    await preview.scrollIntoViewIfNeeded();
    const viewport = preview.locator('.doc-sample [data-slot="scroll-area-viewport"]');
    // Cards load within 480px of the window. One that loads above this card pushes it out of view.
    await expect(async () => {
      await viewport.scrollIntoViewIfNeeded();
      assert.ok(await viewport.evaluate(node => {
        const near = (el, margin) => {
          const { top, bottom } = el.getBoundingClientRect();
          return bottom > -margin && top < innerHeight + margin;
        };
        return near(node, 0) && [...document.querySelectorAll('.doc-preview')]
          .every(card => !near(card, 480) || !card.querySelector('.doc-loading'));
      }), 'Example cards near the table are still loading');
    }).toPass({ timeout: 15000 });
    return viewport;
  };

  const table = await open('ui/data-table', 'ui-data-table-2');
  const grid = table.getByRole('grid', { name: 'Assignments' });
  const assignment = number => grid.getByRole('gridcell', { name: 'Assignment ' + number, exact: true });
  // The tenth compact row reaches the bottom of the 398px viewport before any input.
  await expect(assignment(10)).toBeInViewport();
  await expect(assignment(69)).toHaveCount(0);
  await assignment(2).click();
  await expect(assignment(2)).toBeFocused();
  await expect(table).toHaveJSProperty('scrollTop', 0);
  await page.keyboard.press('ArrowDown');
  await expect(assignment(3)).toBeFocused();
  await expect(table).toHaveJSProperty('scrollTop', 0);
  await page.keyboard.press('PageDown');
  await expect(assignment(13)).toBeFocused();
  await expect(assignment(13)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Control+End');
  const last = grid.getByRole('row', { name: /Assignment 69/ }).getByRole('gridcell').last();
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();

  await table.evaluate(node => { node.scrollTop = 0; });
  await expect(assignment(1)).toBeInViewport();
  await page.locator('#ui-data-table-2 .doc-sample').getByRole('button', { name: 'Compact rows' }).click();
  await expect.poll(() => grid.evaluate(node => node.lastElementChild.offsetHeight)).toBe(69 * 48);
  await table.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(assignment(69)).toBeInViewport({ ratio: 1 });

  const pinned = await open('ui/data-table', 'ui-data-table-3');
  const cells = pinned.getByRole('row').nth(1).getByRole('gridcell');
  assert.ok(await pinned.evaluate(node => node.scrollWidth > node.clientWidth));
  const betweenPins = async cell => {
    await expect(cell).toBeFocused();
    await expect.poll(() => cell.evaluate(node => {
      const row = node.parentElement;
      const [left, right] = [row.firstElementChild, row.lastElementChild]
        .map(el => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      const box = node.getBoundingClientRect();
      return box.left >= left.right - 1 && box.right <= right.left + 1;
    })).toBe(true);
  };
  await cells.first().click();
  for (let i = 0; i < 5; i++) await page.keyboard.press(mobile ? 'ArrowLeft' : 'ArrowRight');
  await betweenPins(cells.nth(5));
  for (let i = 0; i < 4; i++) await page.keyboard.press(mobile ? 'ArrowRight' : 'ArrowLeft');
  await betweenPins(cells.nth(1));

  const grouped = await open('views/table-view', 'views-table-view-9');
  await expect(grouped.getByRole('grid')).toHaveCount(2);
  const recent = grouped.getByRole('button', { name: /^recent$/i });
  await recent.click();
  await expect(recent).toHaveAttribute('aria-expanded', 'false');
  await expect(grouped.getByRole('grid')).toHaveCount(1);
  await grouped.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(grouped.getByRole('gridcell', { name: /\(99\)$/ })).toBeInViewport();

  // Swap two equally tall groups in one render. The middle table moves without changing the scroll height.
  await grouped.evaluate(node => { node.scrollTop = 0; });
  await recent.click();
  await expect(grouped.getByRole('grid')).toHaveCount(2);
  const height = await grouped.evaluate(node => node.scrollHeight);
  await page.locator('#views-table-view-9 .doc-sample').getByRole('button', { name: 'Compare with archive' }).click();
  await expect(recent).toHaveAttribute('aria-expanded', 'false');
  await expect(grouped).toHaveJSProperty('scrollHeight', height);
  await grouped.evaluate(node => { node.scrollTop = 720; });
  await expect(grouped.getByRole('gridcell', { name: /\(53\)$/ })).toBeInViewport();
}

async function checkFileBrowser(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/filebrowser/file-browser/');
  const sample = page.locator('#filebrowser-file-browser-1 .doc-sample');
  const option = (name) => sample.getByRole('option', { name });
  await option('Brand assets').press('Enter');
  await expect(option('Logos')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const file = option(/Brand guidelines/);
  await expect(file).toBeFocused();
  await expect(file).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('Enter');
  await expect(file).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(sample.getByRole('button', { name: 'Importing…' })).toBeDisabled();
  await expect(sample).toContainText('Chosen: Brand guidelines.pdf');
  await sample.getByRole('button', { name: 'My files' }).click();
  await expect(option('Brand assets')).toBeFocused();
  await expect(sample.getByRole('button', { name: 'Choose' })).toBeDisabled();

  const longPath = page.locator('#filebrowser-file-browser-3 .doc-sample');
  await page.locator('#filebrowser-file-browser-3').scrollIntoViewIfNeeded();
  await longPath.getByRole('button', { name: 'Show full path' }).click();
  await expect(longPath.getByRole('button', { name: 'Reports' })).toBeFocused();
  await longPath.getByRole('button', { name: 'Reports' }).press('Enter');
  await expect(longPath.getByRole('option', { name: '2026' })).toBeFocused();
  const list = longPath.getByRole('listbox');
  assert(await list.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
}

async function checkImagePicker(page, mobile) {
  await page.goto(url + (mobile ? 'ar/' : '') + 'docs/imagepicker/image-picker/');
  const avatar = page.locator('#imagepicker-image-picker-1 .doc-sample');
  const trigger = avatar.getByRole('button').first();
  const dialog = page.getByRole('dialog');
  const apply = dialog.getByRole('button', { name: mobile ? 'تطبيق' : 'Apply' });
  const select = async (buffer) => {
    const tab = dialog.getByRole('tab').last();
    if (await tab.getAttribute('aria-selected') !== 'true') await tab.click();
    await dialog.locator('input[type=file]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer });
  };
  const pixels = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'red';
    ctx.fillRect(60, 0, 60, 120);
    return canvas.toDataURL().split(',')[1];
  });
  const png = Buffer.from(pixels, 'base64');
  await trigger.click();
  await select(png);
  await expect(apply).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await trigger.click();
  await select(Buffer.from('damaged'));
  await expect(dialog.getByRole('alert')).toBeVisible();
  await select(png);
  await apply.click();
  await expect(dialog).toBeHidden();
  const photo = trigger.locator('img');
  await expect(photo).toBeVisible();
  const output = await photo.evaluate(async img => {
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(img, 0, 0);
    return [img.naturalWidth, img.naturalHeight, ctx.getImageData(10, 60, 1, 1).data[0], ctx.getImageData(110, 60, 1, 1).data[3]];
  });
  assert.deepEqual(output, [120, 120, 255, 0]);
  await trigger.click();
  await dialog.getByRole('option').first().click();
  await expect(dialog.getByRole('status')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await trigger.click();
  await expect(dialog.getByRole('option').first()).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

async function checkMedia(page, mobile) {
  const docs = url + (mobile ? 'ar/' : '') + 'docs/media/';
  await page.goto(docs + 'video-player/');
  const full = page.locator('#media-video-player-2 .doc-sample');
  const clip = full.locator('video');
  await clip.scrollIntoViewIfNeeded();
  await expect(clip).toHaveAttribute('preload', 'none');
  await full.getByRole('button', { name: mobile ? 'تشغيل' : 'Play', exact: true }).click();
  await expect.poll(() => clip.evaluate(video => video.currentTime)).toBeGreaterThan(0);
  await full.getByRole('button', { name: mobile ? 'تفعيل الترجمة والشرح' : 'Enable captions' }).click();
  await expect.poll(() => clip.evaluate(video => video.textTracks[0]?.activeCues?.[0]?.text))
    .toBe('The sun rises over the water.');
  const frames = page.locator('#media-video-player-4 .doc-sample');
  await frames.scrollIntoViewIfNeeded();
  await expect(frames.locator('img[alt="First frame"]')).toHaveAttribute('src', /^data:image\/jpeg/);

  await page.goto(docs + 'media-stage/');
  const stage = page.locator('#media-media-stage-4 .doc-sample');
  const strip = stage.locator('[data-slot=media-stage-thumbnails] button');
  await strip.first().scrollIntoViewIfNeeded();
  await expect(stage.locator('video')).toHaveCount(0);
  await strip.nth(2).click();
  await expect(stage.locator('video')).toHaveCount(1);
  await expect(strip.nth(2)).toHaveAttribute('aria-current', 'true');
  await strip.first().click();
  await expect(stage.locator('video')).toHaveCount(0);

  await page.goto(docs + 'engines/');
  const files = page.locator('#media-engines-1 .doc-sample');
  await files.scrollIntoViewIfNeeded();
  await expect(files.locator('[data-slot=video-placeholder]')).toBeVisible();
  await expect(files.locator('iframe, video, audio')).toHaveCount(0);
}

async function exercise(page) {
  await page.evaluate(() => localStorage.setItem('publikit:theme', 'light'));
  await page.goto(url);
  await ready(page);
  await page.locator('.run').click();
  await expect(page.locator('.verification')).toHaveText('Week selected and verified');
  const week = '2026-09-13,2026-09-19';
  const param = (key) => new URL(page.url()).searchParams.get(key);
  assert.equal(param('dates'), week);
  await page.locator('.calls .primary').click();
  await ready(page);
  assert.equal(param('dates'), week);
  await expect(page.locator('output')).toContainText('2026-09-19');
  const lab = page.locator('.lab');
  await lab.locator('.controls-right [aria-expanded]').click();
  await lab.getByRole('button', { name: 'Next month' }).click();
  assert.equal(param('month'), '2026-10');
  await lab.getByRole('button', { name: 'Previous month' }).click();
  assert.equal(param('month'), '2026-09');
  const mode = page.locator('.modes button');
  for (const button of await mode.all()) {
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    examples.push(await page.locator('.source code').textContent());
  }
  await mode.first().click();
  const day = lab.getByRole('gridcell').filter({ hasText: /^15$/ });
  await day.press('Enter');
  assert.equal(param('dates'), '2026-09-15');
  assert.equal(new URL(page.url()).pathname, '/' + docs);
  assert.equal(param('example'), 'single');
  assert.equal(param('dates'), '2026-09-15');
  const share = page.url();
  await page.locator('.controls-right .copy-action').click();
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await expect.poll(clipboard).toBe(share);
  await page.locator('.source .copy-action').click();
  await expect.poll(clipboard).toContain('defaultValue={"2026-09-15"}');
  examples.push(await clipboard());
  const toggle = page.locator('.controls-right [aria-expanded]');
  await toggle.click();
  await expect(page.locator('.source')).toHaveCount(0);
  await toggle.click();
  await mode.nth(1).click();
  await page.goBack();
  await expect(page).toHaveURL(share);
  await page.reload();
  await ready(page);
  await expect(page.locator('output')).toHaveText('2026-09-15');
  // The calendar and header hydrate independently after a full reload.
  await expect(page.locator('.mast #preview-options select').first()).toBeEnabled();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('dialog').getByRole('textbox');
  await expect(search).toBeFocused();
  await search.fill('unmatched');
  await expect(page.locator('.matches [role=status]')).toContainText('No results');
  await page.keyboard.press('Escape');
  await expect(page.locator('.find')).toBeFocused();
  await page.locator('.find').click();
  await search.fill('multiple dates');
  await search.press('Enter');
  await expect(page).toHaveURL(url + docs + '?example=multiple');
  await ready(page);
  await page.locator('.tool:not(.hamburger)').click();
  for (const lang of ['tr', 'ar']) {
    await page.locator('.locale select').selectOption(lang);
    await expect(page).toHaveURL(url + lang + '/' + docs + '?example=multiple');
    await ready(page);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(mode.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.controls-right [aria-expanded]').click();
    examples.push(await page.locator('.source code').textContent());
  }
  await page.goto(url + docs + '?dates=2026-02-30');
  await ready(page);
  await expect(page.getByRole('alert')).toBeVisible();
  await page.locator('.invalid button').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  assert.equal(param('example'), 'range');
  await page.goto(url + docs + '?example=multiple&dates=');
  await ready(page);
  await expect(page.locator('output')).toHaveText('No dates selected');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.locator('.controls-right .copy-action').click();
  await expect(page.locator('.copy-warning input')).toHaveValue(page.url());
  await page.locator('.controls-right [aria-expanded]').click();
  await page.locator('.source .copy-action').click();
  await expect(page.locator('.source [role=alert]')).toBeVisible();
  await expect(page.locator('.source code')).toContainText('defaultValue={[]}');
}

async function checkLiveActivity(page, mobile) {
  const base = url + (mobile ? 'ar/' : '') + 'docs/live-activity/';
  const sample = async (name, index) => {
    const preview = page.locator(`#live-activity-${name}-${index} .doc-preview`);
    await preview.scrollIntoViewIfNeeded();
    const story = preview.locator('.doc-sample');
    await expect(story).toBeVisible({ timeout: 15000 });
    return story;
  };
  const provider = 'live-activity-provider';
  await page.goto(base + provider + '/');
  const bus = await sample(provider, 1);
  for (const id of ['upload', 'broadcast', 'call', 'countdown']) await bus.locator('#publish-' + id).click();
  await expect(bus.locator('li').first()).toContainText('Weekly planning');
  await expect(bus.getByText(/Design review/)).toBeVisible();
  await bus.getByText('Send a peek').click();
  await expect(bus.getByText('Dana Whitfield')).toBeVisible();
  await bus.locator('#presenter').click();
  const toast = page.locator('[data-slot="toast"]').filter({ hasText: 'Dana Whitfield' });
  await expect(toast).toBeVisible();
  assert(await toast.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  const upload = await sample(provider, 2);
  await upload.getByText('Advance upload').click();
  await expect(upload.locator('li').first()).toContainText('20%');
  const call = await sample(provider, 3);
  await expect(call.getByText('Incoming call — Ada')).toBeVisible();
  await call.getByText('Queue a peek').click();
  await expect(call.getByText('New message')).toHaveCount(0);
  await call.locator('#ringing').click();
  await expect(call.getByText('New message')).toBeVisible();
  const dismiss = call.getByRole('button', { name: 'Dismiss' });
  await dismiss.focus();
  await page.keyboard.press('Enter');
  await expect(dismiss).toHaveCount(0);
  await page.goto(base + 'peek-toast-card/');
  const card = await sample('peek-toast-card', 2);
  await card.getByRole('button', { name: /Dana Whitfield/ }).focus();
  await page.keyboard.press('Enter');
  await expect(card.getByText('opened, dismissed')).toBeVisible();
}

async function checkDynamicBar(page, mobile) {
  const original = page.viewportSize();
  try {
    await page.setViewportSize({ width: mobile ? 320 : 480, height: 410 });
    await page.goto(url + (mobile ? 'ar/' : '') + 'docs/dynamicbar/bar/');
    const story = page.locator('#dynamicbar-bar-1 .doc-preview');
    await story.scrollIntoViewIfNeeded();
    const bar = story.locator('[data-dynamicbar-capsule]');
    const trigger = bar.locator('[data-dynamicbar-trigger]');
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await expect(trigger).toContainText('Weekly planning');
    await trigger.press('Enter');
    const panel = page.locator('.dynamicbar-panel-popup');
    await expect(panel).toBeVisible();
    await expect.poll(() => panel.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
    })).toBe(true);
    const last = panel.getByRole('button', { name: 'Settings' });
    await last.focus();
    await expect(last).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await story.getByRole('button', { name: 'idle', exact: true }).click();
    await expect(trigger).toContainText('Home');
    await story.getByRole('button', { name: 'peek', exact: true }).click();
    await expect(trigger).toContainText('Dana Whitfield');
    await trigger.focus();
    await expect(story.getByText(/peek timer paused/)).toBeVisible();
    await expect.poll(() => trigger.evaluate(el => el.clientWidth)).toBeGreaterThan(150);
    assert(await trigger.evaluate(el => {
      const box = el.closest('[data-dynamicbar-capsule]').getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return rect.left >= box.left && rect.right <= box.right;
    }));
    await trigger.press('Enter');
    await expect(trigger).toContainText('Home');
    await story.getByRole('button', { name: 'incoming', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Accept' })).toBeVisible();
    await expect(panel.getByRole('textbox')).toHaveCount(0);
    await panel.getByRole('button', { name: 'Decline' }).click();
    await expect(panel).toHaveCount(0);
  } finally {
    await page.setViewportSize(original);
  }
}

async function checkBlockEditor(page, mobile) {
  const prefix = url + (mobile ? 'ar/' : '') + 'docs/block-editor/';
  await page.goto(prefix + 'block-editor/');
  const story = page.locator('#block-editor-block-editor-2 .doc-preview');
  await story.scrollIntoViewIfNeeded();
  const body = story.getByRole('textbox', { name: mobile ? 'محتوى المستند' : 'Document body' });
  await expect(body).toBeVisible({ timeout: 15000 });
  await expect(body).toHaveAttribute('contenteditable', 'true');
  await body.focus();
  await page.keyboard.type('/h2');
  await expect(page.getByRole('option', { name: mobile ? /عنوان 2/ : /Heading 2/ })).toHaveCount(1);
  await page.keyboard.press('Enter');
  await page.keyboard.type('Meeting');
  await expect(body.locator('h2')).toHaveText('Meeting');
  const locked = page.locator('#block-editor-block-editor-5 .doc-preview');
  await locked.scrollIntoViewIfNeeded();
  await expect(locked.locator('.ProseMirror')).toHaveAttribute('contenteditable', 'false');
  await page.goto(prefix + 'block-editor-preview/');
  const preview = page.locator('#block-editor-block-editor-preview-1 .doc-preview');
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('.ProseMirror')).toHaveAttribute('aria-readonly', 'true');
}

async function checkGlass(browser, fallback) {
  const page = await browser.newPage({
    viewport: { width: fallback ? 360 : 1280, height: 820 },
    reducedMotion: 'reduce',
  });
  try {
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript((disable) => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      window.glassContexts = new Set();
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (disable && kind === 'webgl2') return null;
        const context = getContext.call(this, kind, ...args);
        if (kind === 'webgl2' && context) window.glassContexts.add(context);
        return context;
      };
    }, fallback);
    await page.goto(url + (fallback ? 'ar/' : '') + 'docs/liquid-glass/glass-layer/');
    // ExampleCard mounts the sample only after its preview intersects the viewport.
    const preview = page.locator('#liquid-glass-glass-layer-1 .doc-preview');
    await preview.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    const materials = preview.locator('.doc-sample');
    const hosts = materials.locator('[data-glass-host]');
    // Cold software WebGL can block the renderer during the initial mount.
    await expect(hosts.locator('canvas[aria-hidden=true]')).toHaveCount(4, { timeout: 90_000 });
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    const graphics = await page.evaluate(() => window.glassContexts.size);
    if (fallback) assert.equal(graphics, 0);
    if (graphics) {
      assert.equal(graphics, 1, 'All materials should share a single WebGL2 context');
      await expect(materials.locator('[data-glass-ready]')).toHaveCount(4, { timeout: 20000 });
    } else {
      await expect(materials.locator('[data-glass-ready]')).toHaveCount(0);
      assert.ok(await hosts.evaluateAll((nodes) => nodes.every((node) =>
        getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)')));
    }
    const button = page.locator('#liquid-glass-glass-layer-2 .doc-sample button').first();
    await button.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(button).toBeFocused();
    await button.hover();
    await page.mouse.down();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.ok(await button.evaluate((el) => !el.style.scale && !el.style.translate));
    await page.mouse.up();
    if (graphics) {
      const lost = await page.evaluate(() => {
        const extension = [...window.glassContexts][0].getExtension('WEBGL_lose_context');
        extension?.loseContext();
        return !!extension;
      });
      if (lost) {
        await expect(page.locator('.doc-sample [data-glass-ready]')).toHaveCount(0);
        assert.notEqual(await button.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
      }
    }
  } finally {
    await page.close();
  }
}

try {
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const reader = await browser.newPage({ javaScriptEnabled: false });
  await reader.goto(url + docs);
  await expect(reader.locator('#calendar-basics tbody tr')).toHaveCount(7);
  await expect(reader.locator('#api-Calendar')).toContainText('dayClassName');
  await expect(reader.locator('.doc-story[data-example] h2')).toHaveCount(10);
  await expect(reader.locator('#ui-calendar-3 h2 a')).toHaveAttribute('href', '#ui-calendar-3');
  await reader.goto(url + 'docs/');
  await expect(reader.locator('#theme')).toContainText('@publikit/ui/styles.css');
  await reader.close();
  await checkGlass(browser, true);
  await checkGlass(browser, false);
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 960 },
      permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce',
    });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    if (mobile) await page.addInitScript(() => {
      if (!localStorage.getItem('publikit:theme')) localStorage.setItem('publikit:theme', 'dark');
    });
    for (const lang of ['en', 'tr', 'ar']) {
      for (const route of checkedRoutes) await inspect(page, lang, route, mobile);
    }
    await checkColorPicker(page, mobile);
    await checkFileBrowser(page, mobile);
    await checkImagePicker(page, mobile);
    await checkMedia(page, mobile);
    await checkNavigationRail(page, mobile);
    await checkTimeline(page, mobile);
    await checkBottomNavigation(page, mobile);
    await checkActivity(page, mobile);
    await checkLiveActivity(page, mobile);
    await checkDynamicBar(page, mobile);
    await checkBlockEditor(page, mobile);
    await checkGenerate(page);
    await checkLayoutSwitch(page, mobile);
    await checkMeasuredRows(page);
    await checkTableRows(page, mobile);
    await sidebarJourney(page, mobile);
    await catalogJourney(page);
    await previewJourney(page, mobile);
    await exercise(page);
    await page.close();
  }
  assert.deepEqual(errors, []);
  checkExamples(examples);
  console.log(checkedRoutes.length * 6, 'page checks passed, including axe, navigation, calendar actions and ' + examples.length + ' typed examples.');
} finally {
  await browser?.close();
  await server.close();
}
