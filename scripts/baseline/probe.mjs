import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import tailwind from '@tailwindcss/vite';
import { build, normalizePath } from 'vite';
import { packages, repo } from '../workspace.mjs';
import { boundaryEntry, checkBoundary } from './agent-checks.mjs';
import { installConsumer } from './consumer.mjs';
import { uiEntry } from './ui-entry.mjs';

const reportEntry = `
  import React from 'react';
  import {createRoot} from 'react-dom/client';
  import {ReportView,readReport,sourcesFor,catalogVersion} from '@publikit/generative';
  const data=[{type:'Metric',key:'total',label:'Total',description:'Total count',value:17}];
  const scope={scopeId:'sample',requestId:'one',revision:'v1',version:catalogVersion};
  const stream=async function*(){
    yield new TextEncoder().encode('{"type":"Report","sections":[{"type":"Metric","source":"total"}]}');
  };
  const result=await readReport({scope,current:()=>scope,signal:new AbortController().signal,sources:sourcesFor(data)},stream());
  createRoot(document.querySelector('#root')).render(<ReportView result={result} current={scope}
    data={data} labels={{title:'Snapshot'}} locale="en" fallback="Fallback" />);
`;

const agentEntry = `
  import React from 'react';
  import { createRoot } from 'react-dom/client';
  import { createPublikitAgent } from '@publikit/ui/agent';
  import { createAgent } from '@ui-sdk/react/agent';
  import list from '../../catalog/demos/recipes/filtered-list.demo.tsx';
  import board from '../../catalog/demos/views/kanban-board-view.demo.tsx';
  import report from '../../catalog/demos/generative/report-view.demo.tsx';
  const story = location.hash.slice(1);
  const {render: Story} = [...list.stories, ...board.stories, ...report.stories].find(s => s.name === decodeURIComponent(story));
  const host = createPublikitAgent({root:()=>document.querySelector('#root'),locale:'en'});
  window.client = host.client;
  window.agent = createAgent({ allow: step => !step.confirm && ['setValue','setPressed','move'].includes(step.action) });
  createRoot(document.querySelector('#root')).render(<Story agent={host}/>);
`;

// Resolve the virtual entry from the same workspace as the components, even with Bun's isolated linker.
async function bundle(root, source, cssFile, minify = true) {
  const entry = normalizePath(join(root, 'baseline.jsx'));
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'baseline',
        resolveId(id) {
          if (id === 'virtual:baseline') return entry;
        },
        load(id) {
          if (id === entry) return 'import ' + JSON.stringify(normalizePath(cssFile)) + ';\n' + source;
        },
      },
      tailwind(),
    ],
    build: {
      write: false,
      minify,
      cssMinify: minify,
      target: 'esnext',
      cssCodeSplit: false,
      rolldownOptions: { input: 'virtual:baseline', output: { codeSplitting: false } },
    },
  });
  const output = result.output;
  const script = output.find((item) => item.type === 'chunk' && item.facadeModuleId === entry);
  const sheet = output.find((item) => item.fileName.endsWith('.css'));
  assert(script && sheet, 'Expected a JS entry and the compiled CSS');
  assert(
    !script.moduleIds.some((id) => id.includes('@openuidev/') || id.includes('/generative/src/openui.')),
    'OpenUI must not be loaded by the base bundles',
  );
  if (source !== agentEntry && source !== boundaryEntry) {
    assert(
      !script.moduleIds.some((id) => /\/(ui\/(src|dist)\/agent|page\/agent)\//.test(normalizePath(id))),
      'The agent bridge must be opt-in',
    );
  }
  return { js: script.code, css: sheet.source };
}

async function pageFor(browser, assets, story = '') {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url === 'http://localhost/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="en"><link rel="stylesheet" href="/app.css"><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>',
      });
    if (url === 'http://localhost/app.css') return route.fulfill({ contentType: 'text/css', body: assets.css });
    if (url === 'http://localhost/app.js') return route.fulfill({ contentType: 'text/javascript', body: assets.js });
    return route.abort();
  });
  await page.goto('http://localhost/#' + encodeURIComponent(story));
  await page.locator('#root > *').first().waitFor({ state: 'attached' });
  return page;
}

async function filterResult(browser, assets) {
  const page = await pageFor(browser, assets, 'Desk list');
  const title = 'Budget vote delayed until spring';
  const other = 'Budget airlines cut winter routes';
  await page.getByText(other, { exact: true }).waitFor();
  for (const step of [
    { ref: 'Title', action: 'setValue', args: ['Budget'] },
    { ref: 'Published', action: 'setPressed', args: [true] },
  ]) {
    const result = await page.evaluate((input) => window.agent.act({ steps: [input] }), step);
    assert.equal(result.ok, true, result.error?.message);
    if (step.action === 'setValue') {
      await page.getByText('Why the river turned green').waitFor({ state: 'detached' });
      await page.getByText(other, { exact: true }).waitFor();
    }
  }
  await page.getByText(other, { exact: true }).waitFor({ state: 'detached' });
  await page.getByText(title, { exact: true }).waitFor();
  const visible = await page.evaluate(async (text) => {
    const [list] = window.client.query({ text, kind: 'list' });
    return (
      list?.items?.[0]?.label === text &&
      list.items.length === 1 &&
      list.total === 1 &&
      list.page === 1 &&
      !list.hasMore
    );
  }, title);
  await page.close();
  return visible;
}

async function moveCard(browser, assets, story) {
  const page = await pageFor(browser, assets, story);
  const outcome = await page.evaluate(async () => {
    const board = () => window.agent.snapshot().find((item) => item.component === 'kanban-board');
    const { ref, actions, value } = board();
    const card = value.draft[0];
    const found = board().items?.find((item) => item.value === card);
    if (!found?.label || found.label === card) throw Error('Card title missing');
    const result = await window.agent.act({ steps: [{ ref, action: 'move', args: [card, 'review', 0] }] });
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const after = board().value;
    return {
      offered: actions.includes('move'),
      ok: result.ok,
      changed: after.review[0] === card,
      unchanged: JSON.stringify(after) === JSON.stringify(value),
    };
  });
  await page.close();
  return outcome;
}

async function measurements(browser, assets, host) {
  const page = await pageFor(browser, assets);
  try {
    await page.locator('#hook', { hasText: 'ready' }).waitFor();
    const button = page.locator('#compact');
    const restingShadow = await button.evaluate((el) => getComputedStyle(el).boxShadow);
    const icon = await button.locator('svg').evaluate((el) => el.getBoundingClientRect().width);
    await page.keyboard.press('Tab');
    const result = await button.evaluate(async (el, shadow) => {
      const root = document.documentElement;
      const buttonStyle = getComputedStyle(el);
      const color = buttonStyle.backgroundColor;
      await Promise.all(el.getAnimations().map((a) => a.finished));
      const focus =
        document.activeElement === el &&
        el.matches(':focus-visible') &&
        buttonStyle.boxShadow !== 'none' &&
        buttonStyle.boxShadow !== shadow;
      const viewport = document.querySelector('[data-slot="scroll-area-viewport"]');
      const probe = document.createElement('div');
      probe.className = 'hidden md:flex';
      probe.id = 'responsive';
      probe.style.animation = 'dynamicbar-orbit 2s infinite';
      document.body.append(probe);
      const animated = probe.getAnimations().some((a) => a.animationName === 'dynamicbar-orbit');
      root.classList.add('dark');
      root.dir = 'rtl';
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await Promise.all(el.getAnimations().map((a) => a.finished));
      const dark = buttonStyle.backgroundColor;
      root.style.setProperty('--primary', '120 100% 50%');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await Promise.all(el.getAnimations().map((a) => a.finished));
      return {
        root: getComputedStyle(root).fontSize,
        height: el.offsetHeight,
        color,
        dark,
        override: buttonStyle.backgroundColor,
        rtl: buttonStyle.direction,
        focus,
        fade: viewport && getComputedStyle(viewport).maskImage.includes('gradient'),
        desktop: getComputedStyle(probe).display,
        animated,
        bar: getComputedStyle(root).getPropertyValue('--bottom-navigation-height').trim(),
      };
    }, restingShadow);
    assert.equal(result.root, '16px');
    assert.equal(result.height, 24);
    assert(result.focus, 'No keyboard focus ring');
    assert(result.fade, 'Missing scroll fade');
    assert(result.animated, 'Missing Dynamic Bar animation');
    assert.equal(result.bar, '4rem');
    assert.equal(result.rtl, 'rtl');
    assert.equal(result.desktop, 'flex');
    if (host !== 'workspace') assert.notEqual(result.color, result.dark);
    assert.equal(result.override, 'rgb(0, 255, 0)');
    await page.getByRole('button', { name: 'Open' }).click();
    const panel = page.locator('#panel');
    const dialog = await panel.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished));
      const { x, y, width, height } = el.getBoundingClientRect();
      return { width, centerX: x + width / 2, centerY: y + height / 2 };
    });
    assert.equal(dialog.centerX, 512);
    assert.equal(dialog.centerY, 384);
    await page.setViewportSize({ width: 375, height: 667 });
    const mobile = await panel.boundingBox();
    assert(
      mobile && mobile.x >= 0 && mobile.x + mobile.width <= 375 && mobile.y >= 0 && mobile.y + mobile.height <= 667,
      'Dialog overflow',
    );
    assert.equal(await page.locator('#responsive').evaluate((el) => getComputedStyle(el).display), 'none');
    return { icon, dialog: dialog.width, ...result, mobileWidth: mobile.width };
  } finally {
    await page.close();
  }
}

export async function probe(scratch, archives, minimumAge, consumer) {
  const web = join(repo, 'apps/web');
  const webCss = join(web, 'src/styles/frame.css');
  const browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const matrix = [];
  let hooksVersion;
  try {
    for (const host of [...(consumer ? ['workspace'] : []), 'web', 'bun', 'npm']) {
      console.log('Testing', host);
      const app =
        host === 'workspace'
          ? consumer
          : host === 'web'
            ? { dir: web, css: webCss }
            : installConsumer(scratch, archives, host, minimumAge);
      if (app.hooksVersion) hooksVersion = app.hooksVersion;
      if (host === 'npm') await probeBoundary(browser, app.dir, app.css);
      if (app.uiOnly) {
        const reportPage = await pageFor(browser, await bundle(app.dir, reportEntry, app.css));
        await reportPage.getByRole('region', { name: 'Snapshot' }).getByText('17', { exact: true }).waitFor();
        await reportPage.close();
        const minimal = await bundle(app.dir, uiEntry, app.uiOnly);
        const page = await pageFor(browser, minimal);
        assert.equal(await page.locator('#compact svg').evaluate((el) => el.getBoundingClientRect().width), 12);
        await page.getByRole('button', { name: 'Open' }).click();
        assert.equal(await page.locator('#panel').evaluate((el) => el.offsetWidth), 512);
        await page.close();
      }
      for (const minify of [false, true]) {
        const assets = await bundle(app.dir, uiEntry, app.css, minify);
        const result = await measurements(browser, assets, host);
        assert.equal(result.icon, 12);
        assert.equal(result.dialog, 512);
        matrix.push({ host, minify, ...result });
      }
    }
    const results = await probeAgent(browser);
    return {
      ...results,
      browser: browser.version(),
      hooksVersion,
      workspace: matrix[0],
      packed: matrix.at(-1),
      matrix,
    };
  } finally {
    await browser.close();
  }
}

export async function probeAgent(browser) {
  const webCss = join(repo, 'apps/web/src/styles/frame.css');
  const agents = await bundle(join(packages, 'ui'), agentEntry, webCss);
  const summary = await pageFor(browser, agents, 'Summary');
  await summary.getByRole('table', { name: 'By priority' }).waitFor();
  const reportActions = await summary.evaluate(() => window.agent.snapshot().flatMap((entry) => entry.actions));
  assert.deepEqual(reportActions, [], 'Report should be read-only');
  await summary.close();
  const filterVisible = await filterResult(browser, agents);
  const writable = await moveCard(browser, agents, 'Board');
  assert.deepEqual(writable, { offered: true, ok: true, changed: true, unchanged: false });
  const readOnly = await moveCard(browser, agents, 'Read-only');
  assert(readOnly.unchanged, 'A read-only card actually moved');
  return { reportActions, filterVisible, writable, readOnly };
}

export async function probeBoundary(
  browser,
  root = join(repo, 'apps/web'),
  css = join(root, 'src/styles/frame.css'),
) {
  const page = await pageFor(browser, await bundle(root, boundaryEntry, css));
  const errors = [];
  page.on('console', (message) => {
    if (message.text().includes('forbidden')) errors.push('protected value logged');
  });
  page.on('pageerror', () => errors.push('unexpected page error'));
  try {
    await checkBoundary(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
