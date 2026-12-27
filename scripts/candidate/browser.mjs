import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

async function inspect(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 500));
  });
  try {
    await page.goto(url, { waitUntil: 'commit' });
    await page.locator('#compact svg').waitFor({ timeout: 90000 });
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await page.locator('#panel').waitFor();
    const result = await page.evaluate(() => ({
      exports: JSON.parse(document.body.dataset.exports),
      icon: document.querySelector('#compact svg').getBoundingClientRect().width,
      dialog: document.querySelector('#panel').offsetWidth,
      hook: document.querySelector('#hook').textContent,
      host: getComputedStyle(document.body).minWidth,
      excluded: [...document.styleSheets].some((sheet) =>
        [...sheet.cssRules].some((rule) => /9271[34]px/.test(rule.cssText)),
      ),
    }));
    assert.equal(result.icon, 12);
    assert.equal(result.dialog, 512);
    assert.equal(result.hook, 'ready');
    assert.equal(result.host, '31px');
    assert.equal(result.excluded, false);
    return result;
  } finally {
    await page.close();
    assert.deepEqual(errors, []);
  }
}

async function compareVite(dir, entries) {
  // Resolve both build tools from the isolated consumer, with no workspace Vite config or aliases.
  const loader = join(dir, 'tools.mjs');
  writeFileSync(
    loader,
    "export {build,createServer,preview} from 'vite'; export {default as tailwind} from '@tailwindcss/vite';",
  );
  const { build, createServer, preview, tailwind } = await import(pathToFileURL(loader));
  const browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  const config = {
    root: dir,
    configFile: false,
    envDir: false,
    publicDir: false,
    optimizeDeps: { entries: ['index.html'] },
    logLevel: 'error',
    build: { chunkSizeWarningLimit: 6000 },
  };
  const address = { host: '127.0.0.1', port: 0 };
  try {
    let dev;
    const server = await createServer({ ...config, server: { ...address, watch: null }, plugins: [tailwind()] });
    try {
      await server.listen();
      dev = await inspect(browser, server.resolvedUrls.local[0]);
    } finally {
      await server.close();
    }
    await build({ ...config, plugins: [tailwind()] });
    const production = await preview({ ...config, preview: address });
    try {
      const prod = await inspect(browser, production.resolvedUrls.local[0]);
      assert.deepEqual(prod, dev, 'Development and production disagree');
      assert.equal(prod.exports.length, entries.length);
      return {
        icon: prod.icon,
        dialog: prod.dialog,
        host: prod.host,
        excluded: prod.excluded,
        exports: Object.fromEntries(entries.map((key, i) => [key, prod.exports[i].length])),
      };
    } finally {
      await production.close();
    }
  } finally {
    await browser.close();
  }
}

// One process per consumer releases native Vite and Tailwind binaries before cleanup.
if (import.meta.main) {
  const result = await compareVite(process.cwd(), JSON.parse(process.argv[2]));
  writeFileSync('browser.json', JSON.stringify(result));
}
