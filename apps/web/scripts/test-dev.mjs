import assert from 'node:assert/strict';
import { dev } from 'astro';
import { chromium, expect } from '@playwright/test';

// Development mode injects the React refresh runtime. The static site has no
// refresh script, so opening an actual development frame needs its own check.
const server = await dev({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const local = 'http://127.0.0.1:' + server.address.port;
  await page.goto(local + '/tr/docs/ui/button/?example=ui-button-2', { timeout: 60000 });
  await expect(page.locator('#ui-button-2 .doc-sample')).toBeVisible({ timeout: 45000 });
  await page.locator('#preview-options select').nth(2).selectOption('mobile');
  await expect(page.frameLocator('#ui-button-2 iframe').locator('button').first()).toBeVisible({ timeout: 45000 });
  await page.locator('#ui-button-2 .doc-actions button').click();
  await expect(page.locator('.source code')).toContainText('export default');
  const licenses = page.getByRole('link', { name: 'Lisanslar', exact: true });
  await expect(licenses).toHaveAttribute('href', '/third-party-notices.txt');
  const response = await page.request.get(local + '/third-party-notices.txt');
  assert.equal(response.status(), 200);
  assert.match(await response.text(), /SIL Open Font License/);
  await page.goto(local + '/tr/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0, { timeout: 30000 });
  await page.locator('.run').click();
  await expect(page.locator('.verification')).toHaveText('Hafta seçildi ve doğrulandı');
  assert.deepEqual(errors, []);
  console.log('Development server passed the localized frame, copied source and agent checks.');
} finally {
  await browser?.close();
  await server.stop();
}
