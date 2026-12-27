import assert from 'node:assert/strict';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { checkConsumer } from '../candidate/consumer.mjs';
import { checkJournal } from '../journal/check.mjs';
import { buildExample, source } from '../journal/consumer.mjs';
import { json, repo, run } from '../workspace.mjs';
import { mediaEntries } from './plan.mjs';

async function journal(dir) {
  for (const file of ['src', 'index.html', 'vite.config.ts', 'tsconfig.json', 'publikit.css']) {
    cpSync(join(source, file), join(dir, file), { recursive: true });
  }
  run(dir, process.execPath, join(dir, 'node_modules/typescript/bin/tsc6'), '--noEmit');
  const outDir = join(dir, 'journal-dist');
  buildExample(dir, outDir);
  const server = await preview({
    root: dir, configFile: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
  });
  try {
    const browser = await chromium.launch({ channel: process.env.PUBLIKIT_BROWSER || undefined });
    try {
      return await checkJournal(browser, server.resolvedUrls.local[0], 'wave-A');
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

export async function waveConsumer(dir, rows, wave, peers) {
  const { entries, css } = checkConsumer(dir, rows, peers.includes('recharts'), mediaEntries(peers));
  run(dir, process.execPath, join(repo, 'scripts/candidate/browser.mjs'), JSON.stringify(entries));
  const browser = json(join(dir, 'browser.json'));
  assert.equal(Object.keys(browser.exports).length, entries.length);
  return { entries, css, browser, ...(wave === 'A' ? { journal: await journal(dir) } : {}) };
}
