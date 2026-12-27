import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { catalogVersion, readReport } from '@publikit/generative/schema';
import { createOpenUI } from './openui';
import { comparisonDecoder } from './adapter';
import { fixtures, locales } from './fixtures';

const samples = fixtures();
const output = resolve(import.meta.dirname, '../../test-results/publikit-generative');
mkdirSync(output, { recursive: true });
const encoder = new TextEncoder();
const methods = ['json', 'lang', 'render'] as const;
const versions = Object.fromEntries(
  ['zod', '@openuidev/lang-core', '@json-render/core'].map((pkg) => [
    pkg,
    JSON.parse(readFileSync(resolve(import.meta.dirname, '../../node_modules', pkg, 'package.json'), 'utf8')).version,
  ]),
);
const date = new Date().toISOString();
const rows = [];
for (const method of methods) {
  const results: {
    id: string;
    locale: string;
    denied: boolean;
    trial: number;
    time: number;
    accepted: boolean;
    correct: boolean;
  }[] = [];
  for (const sample of samples) {
    const scope = { scopeId: 'offline', requestId: sample.id, version: catalogVersion, revision: '1' };
    const lang = method === 'lang' ? createOpenUI(sample.sources) : null;
    const response = encoder.encode(sample.responses[method]);
    for (let trial = 0; trial < 3; trial++) {
      const controller = new AbortController();
      const start = performance.now();
      const decoder = method === 'render' ? comparisonDecoder() : lang?.decoder();
      async function* stream() {
        const step = [response.length, 13, 5][trial];
        for (let k = 0; k < response.length; k += step) yield response.slice(k, k + step);
      }
      const result = await readReport(
        { scope, sources: sample.sources, decoder, signal: controller.signal, current: () => scope },
        stream(),
      );
      const time = performance.now() - start;
      const accepted = result.status === 'ready';
      const correct = sample.expected
        ? accepted && JSON.stringify(result.layout.sections.map((s) => s.source)) === JSON.stringify(sample.expected)
        : result.status === 'fallback' && result.reason === 'source';
      results.push({ id: sample.id, locale: sample.locale, denied: !sample.expected, trial, time, accepted, correct });
    }
  }
  const times = results
    .filter((r) => r.accepted)
    .map((r) => r.time)
    .sort((a, b) => a - b);
  const failures = results.filter((r) => !r.correct).map((r) => r.id + '#' + r.trial);
  const row = {
    method,
    samples: results.length,
    valid: times.length,
    correct: results.length - failures.length,
    fallback: results.filter((r) => !r.accepted).length,
    safeRejections: results.filter((r) => r.denied && r.correct).length,
    perLocale: locales.map((locale) => results.filter((r) => r.locale === locale && r.correct).length),
    medianMs: times[Math.ceil(times.length / 2) - 1],
    p95Ms: times[Math.ceil(times.length * 0.95) - 1],
    failures,
  };
  rows.push(row);
  writeFileSync(resolve(output, method + '.json'), JSON.stringify({ date, method, results }, null, 2));
}
process.stdout.write(JSON.stringify(rows, null, 2) + '\n');
writeFileSync(
  resolve(output, 'offline.json'),
  JSON.stringify(
    { date, model: null, versions, catalogVersion, promptVersion: 'offline-1', tokens: null, locales, rows },
    null,
    2,
  ),
);
if (rows.some((row) => row.failures.length || row.samples !== 270 || row.safeRejections !== 45)) process.exitCode = 1;
