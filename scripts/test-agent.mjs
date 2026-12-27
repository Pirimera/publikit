import { preview } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { repo } from './workspace.mjs';
import { probeBoundary } from './baseline/probe.mjs';

const server = await preview({
  root: join(repo, 'apps/web'),
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'silent',
});
const url = server.resolvedUrls.local[0];
const errors = [];
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  page.on('pageerror', () => errors.push('page error'));
  page.on('console', (msg) => {
    if (msg.text().includes('sample-private-code')) errors.push('secret logged');
  });
  await page.route('**/*', (route) => {
    if (route.request().url().startsWith(url)) return route.continue();
    errors.push('external request');
    return route.abort();
  });
  await page.goto(url + 'examples/agent/');
  const f = page.locator('.doc-tool');
  const button = (name) => f.getByRole('button', { name, exact: true });
  const action = button('Run example');
  const panel = f.getByRole('complementary', { name: 'Agent view' });
  const outcome = async (name) => panel.getByRole('status').filter({ hasText: name }).waitFor();
  const focused = async (locator) => assert(await locator.evaluate((el) => el === document.activeElement));
  await panel.getByText('3 results', { exact: true }).waitFor();
  await action.press('Enter');
  await outcome('Applied');
  await focused(action);
  assert.equal(await f.getByRole('textbox', { name: 'Search tasks' }).inputValue(), 'Review');
  assert.equal(await panel.getByText('2 results', { exact: true }).count(), 2);
  await action.click();
  await outcome('Unchanged');
  await button('Move a card').click();
  const card = button('Review launch copy');
  await card.press('Shift+ArrowDown');
  await focused(card);
  await card.press('Shift+ArrowUp');
  await focused(card);
  await card.press('Shift+ArrowRight');
  await panel.getByText('Done', { exact: true }).nth(1).waitFor();
  await focused(card);
  await button('Reset').click();
  await panel.getByText('move', { exact: true }).waitFor();
  await action.click();
  await outcome('Applied');
  await focused(action);
  assert.equal(await panel.getByText('Done', { exact: true }).count(), 5);
  await button('Read-only board').click();
  await panel.getByText('Read only', { exact: true }).waitFor();
  assert.equal(await panel.getByText('move', { exact: true }).count(), 0);
  assert.doesNotMatch((await card.getAttribute('aria-keyshortcuts')) ?? '', /Shift/i);
  await action.click();
  await outcome('Denied');
  await button('Navigate').click();
  const link = (name) => f.getByRole('link', { name, exact: true });
  const tasks = link('Tasks');
  await tasks.press('Enter');
  await focused(tasks);
  assert.equal(await tasks.getAttribute('aria-current'), 'page');
  await link('Inbox').press('Enter');
  await action.click();
  await outcome('Applied');
  assert.equal(await tasks.getAttribute('aria-current'), 'page');
  await button('Fill a draft').click();
  await action.click();
  await outcome('Applied');
  assert.equal(await f.getByRole('textbox', { name: 'Display name' }).inputValue(), 'Deniz');
  assert(!/sample-private-code|Private code/.test(await panel.innerText()));
  await button('Denied action').click();
  await action.click();
  await outcome('Denied');
  assert.equal(await f.getByRole('textbox', { name: 'Display name' }).inputValue(), '');
  assert.equal(await page.evaluate(() => 'agent' in window || 'client' in window), false);

  await page.setViewportSize({ width: 390, height: 770 });
  for (const [lang, dir, label, search, word, status] of [
    ['tr', 'ltr', 'Örneği çalıştır', 'Görevlerde ara', 'İncele', 'Uygulandı'],
    ['ar', 'rtl', 'تشغيل المثال', 'البحث في المهام', 'مراجعة', 'تم التطبيق'],
  ]) {
    await page.goto(url + 'frame/?demo=agent#locale=' + lang + '&dir=' + dir + '&theme=dark');
    const run = page.getByRole('button', { name: label, exact: true });
    await run.press('Enter');
    await page.getByRole('status').filter({ hasText: status }).waitFor();
    assert.equal(await page.getByRole('textbox', { name: search }).inputValue(), word);
    assert.equal(await page.locator('html').getAttribute('dir'), dir);
    assert(
      await page
        .locator('main')
        .evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth),
    );
  }
  assert.deepEqual(errors, []);
  await probeBoundary(browser);
  console.log(
    'Verified six agent scenarios, focus, navigation, mobile TR/AR, scope, selection, cancellation and stale sessions.',
  );
} finally {
  await browser?.close();
  await server.close();
}
