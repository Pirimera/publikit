import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { buildExample, web, prepareConsumer, source } from './journal/consumer.mjs';
import { checkJournal } from './journal/check.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'publikit-journal-'));
let browser;
try {
  const consumer = prepareConsumer(scratch, process.argv.slice(2));
  const targets = [
    ['workspace', source, join(scratch, 'workspace-dist')],
    ['web', web, join(web, 'dist')],
    ['installed', consumer, join(scratch, 'consumer-dist')],
  ];
  for (const [name, dir, dist] of targets) if (name !== 'web') buildExample(dir, dist);
  browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
  // Each frame has a fresh document, SDK and browser context.
  async function compare([name, dir, dist]) {
    const server = await preview({
      root: dir,
      configFile: false,
      publicDir: false,
      build: { outDir: dist },
      preview: { host: '127.0.0.1', port: 0 },
      logLevel: 'silent',
    });
    try {
      return await checkJournal(browser, server.resolvedUrls.local[0], name);
    } finally {
      await server.close();
    }
  }
  const outcomes = await Promise.allSettled(targets.map(compare));
  for (const outcome of outcomes) if (outcome.status === 'rejected') throw outcome.reason;
  const [linked, embedded, installed] = outcomes.map((result) => result.value);
  assert.deepEqual(embedded, linked, 'Website differs from the source build');
  assert.deepEqual(installed, linked, 'Installed packages differ from the source build');
  console.log(
    'Journal passed on three targets. Counts 6 → 2 → 1 → 6, report order, stale reply, seven fallbacks, session change and keyboard checks. No serious or critical axe findings.',
  );
} finally {
  await browser?.close();
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
}
