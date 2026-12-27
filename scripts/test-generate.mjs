import { preview } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { repo } from './workspace.mjs';

const server = await preview({
  root: join(repo, 'apps/web'),
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'silent',
});
const url = server.resolvedUrls.local[0];
const errors = [];
const external = [];
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  page.on('pageerror', (error) => errors.push(error.name));
  await page.route('**/*', (route) => {
    const target = route.request().url();
    if (target.startsWith(url)) return route.continue();
    external.push(new URL(target).origin);
    return route.abort();
  });
  await page.goto(url + 'examples/generate/');
  const f = page.locator('.doc-tool');
  const text = (name) => f.getByText(name, { exact: true }).first();
  const button = (name) => f.getByRole('button', { name, exact: true });
  const choose = async (label, item) => {
    await f.getByLabel(label, { exact: true }).first().click();
    await f.getByRole('option', { name: item, exact: true }).click();
  };
  const layout = f.getByLabel('Generated layout', { exact: true }).first();
  const summary = 'You have 17 overdue tasks.';
  await text('Verified').waitFor();
  await text('Review launch copy').waitFor();
  assert.equal(await f.getByText('10 of 17', { exact: true }).count(), 2);
  assert.equal(await button('OpenUI').count(), 0);
  assert.equal(JSON.parse(await layout.inputValue()).type, 'Report');
  await layout.fill('{"type":"Report","sections":[{"type":"Metric","source":"overdueCount","value":999}]}');
  await button('Replay').press('Enter');
  await text('Invalid layout. Showing the saved summary.').waitFor();
  await text(summary).waitFor();
  assert(!(await f.innerText()).includes('999'));
  await choose('Request', 'Group overdue tasks by priority.');
  await f.getByRole('table', { name: 'By priority' }).waitFor();
  await choose('Request', 'Show my overdue tasks and the total.');
  await choose('Scenario', 'Slow stream');
  await button('Stop').waitFor();
  assert.equal(await text('Review launch copy').count(), 0);
  await button('Stop').click();
  await text('No data is visible.').waitFor();
  await button('Replay').click();
  await button('Stop').waitFor();
  await text('Verified').waitFor();
  await text('Review launch copy').waitFor();
  assert.equal(await f.getByRole('region', { name: 'Report preview' }).count(), 1);
  for (const [scene, reason] of [
    ['Connection lost', 'The connection closed early.'],
    ['Unknown source', 'This source is unavailable.'],
    ['Version mismatch', 'The catalog version changed.'],
  ]) {
    await choose('Scenario', scene);
    await text(reason).waitFor();
    await text(summary).waitFor();
  }
  await choose('Scenario', 'No results');
  await text('No overdue tasks.').waitFor();
  await choose('Scenario', 'Access revoked');
  await text('Access revoked. Report removed.').waitFor();
  assert.equal(await layout.inputValue(), '');
  assert.equal(await text('Review launch copy').count(), 0);
  await page.setViewportSize({ width: 390, height: 770 });
  for (const [lang, dir, label, word] of [
    ['tr', 'ltr', 'Doğrulandı', 'Geciken görevler'],
    ['ar', 'rtl', 'تم التحقق', 'المهام المتأخرة'],
  ]) {
    await page.goto(url + 'frame/?demo=generate#locale=' + lang + '&dir=' + dir + '&theme=dark');
    await page.getByText(label, { exact: true }).waitFor();
    await page.getByText(word, { exact: true }).waitFor();
    assert.equal(await page.locator('html').getAttribute('dir'), dir);
    assert(
      await page
        .locator('main')
        .evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().width <= innerWidth),
      'mobile overflow',
    );
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(
    'Verified Generate replay, keyboard, invalid data, cancellation, fallback, revocation, TR/AR, mobile RTL and offline playback.',
  );
} finally {
  await browser?.close();
  await server.close();
}
