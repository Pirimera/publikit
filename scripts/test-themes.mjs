import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';
import { checkPublicDirectory } from './project.mjs';
import { packages, repo } from './workspace.mjs';

const root = join(repo, 'apps/web');
const checked = checkPublicDirectory(join(root, 'dist'), 'Publikit');
const palette = readFileSync(join(packages, 'ui/src/styles/palette.css'), 'utf8');
const server = await preview({
  root,
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'silent',
});
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const old = 'palette=pho&theme=light&dir=rtl&locale=ar';
  await page.goto(url + 'docs/');
  const example = await page.locator('pre code').filter({ hasText: '--primary-foreground:' }).textContent();
  assert(readFileSync(join(packages, 'ui/README.md'), 'utf8').replaceAll('\r\n', '\n').includes(example.trim()));
  await page.evaluate(() => localStorage.setItem('publikit:preview', JSON.stringify({ locale: 'ar', dir: 'rtl' })));
  await page.goto(url + '#/ui/button');
  await expect(page).toHaveURL(url + 'docs/ui/button/');
  await page.reload();
  const compare = page.locator('#preview-options select').last();
  const stored = () => page.evaluate(() => localStorage.getItem('publikit:theme'));
  const shell = page.locator('html');
  const frame = (i = 0) => page.frameLocator('#ui-button-1 iframe').nth(i);
  // The example on the page carries the same attributes as the document of a frame.
  const inline = page.locator('#ui-button-1');
  const verify = async (context, theme, dir, source = palette) => {
    const html = context.locator(context === inline ? '.doc-sample' : 'html');
    await expect(html).toHaveCSS('color-scheme', theme);
    await expect(html).toHaveAttribute('dir', dir);
    await expect(html).toHaveAttribute('lang', 'ar');
    const primary = await html.evaluate((el) => getComputedStyle(el).getPropertyValue('--primary').trim());
    const selector = theme === 'dark' ? '.dark {' : ':root {';
    assert.equal(primary, source.split(selector)[1].match(/--primary:\s*([^;]+)/)[1]);
    const button = context.getByRole('button', { name: 'default', exact: true }).first();
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS('direction', dir);
    const colour = await button.evaluate((el) => {
      const sample = document.createElement('span');
      sample.style.color = 'hsl(var(--primary))';
      el.append(sample);
      const value = getComputedStyle(sample).color;
      sample.remove();
      return value;
    });
    await expect(button).toHaveCSS('background-color', colour);
  };
  await verify(inline, 'light', 'rtl');
  await expect(shell).toHaveAttribute('dir', 'ltr');
  await expect(shell).toHaveAttribute('lang', 'en');
  await expect(page.locator('#preview-options select').first()).toHaveValue('ar');
  await expect(page.locator('.doc-preview iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /palette/i })).toHaveCount(0);
  await page.locator('.tool:not(.hamburger)').click();
  await expect(shell).toHaveCSS('color-scheme', 'dark');
  await verify(inline, 'dark', 'rtl');
  await expect.poll(stored).toBe('dark');
  await page.reload();
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await compare.selectOption('theme');
  await verify(frame(), 'light', 'rtl');
  await expect(page.locator('#ui-button-1 iframe')).toHaveCount(1);
  await expect(page.locator('#ui-button-1 iframe')).not.toHaveAttribute('src', /palette=/);
  await verify(inline, 'dark', 'rtl');
  await compare.selectOption('direction');
  await expect(page.locator('#ui-button-1 iframe')).toHaveCount(1);
  await verify(frame(), 'dark', 'ltr');
  await verify(inline, 'dark', 'rtl');
  await compare.selectOption('off');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.locator('.preview-trigger').click();
  await expect(compare).toBeVisible();
  await expect(page.getByText('Palette', { exact: true })).toHaveCount(0);
  await page.locator('.tool:not(.hamburger)').click();
  await page.keyboard.press('Escape');
  await verify(inline, 'light', 'rtl');
  assert(await shell.evaluate((el) => el.scrollWidth <= innerWidth));
  await page.goto(url + 'frame.html?demo=ui%2Fbutton#' + old);
  await verify(page, 'light', 'rtl');
  await page.addStyleTag({ content: example });
  await verify(page, 'light', 'rtl', example);
  await page.evaluate(() => {
    location.hash = 'theme=dark&dir=rtl&locale=ar';
  });
  await verify(page, 'dark', 'rtl', example);
  await page.goto(url + 'frame.html?demo=ui%2Fbubble#theme=light&dir=ltr&locale=en');
  const bubbles = page.locator('[data-slot="bubble"]');
  await expect(bubbles.first()).toBeVisible();
  const tones = () => bubbles.evaluateAll((nodes) => nodes.map((node) => {
    const style = getComputedStyle(node.querySelector('[data-slot="bubble-content"]'));
    return [node.dataset.variant, style.color, style.backgroundColor,
      ...['--bubble-muted', '--bubble-link', '--bubble-border', '--bubble-inset'].map((name) => style.getPropertyValue(name))];
  }));
  const light = await tones();
  await shell.evaluate((el) => el.classList.add('dark'));
  const dark = await tones();
  assert.notDeepEqual(dark, light);
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark');
    document.body.classList.add('dark');
  });
  assert.deepEqual(await tones(), dark, 'A dark subtree must use the same bubble colours as a dark document');
  assert.deepEqual(errors, []);
  console.log(
    'Checked',
    checked,
    'built files, legacy links and saved preview preferences, custom tokens, light/dark, LTR/RTL, Arabic and mobile controls.',
  );
} finally {
  await browser?.close();
  await server.close();
}
