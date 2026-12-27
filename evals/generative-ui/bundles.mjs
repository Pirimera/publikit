import { build, normalizePath } from 'vite';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const root = resolve(import.meta.dirname, '../..');
const results = {};
for (const [method, entry] of Object.entries({
  json: 'packages/generative/src/schema.ts',
  lang: 'evals/generative-ui/openui.ts',
  render: 'evals/generative-ui/adapter.ts',
})) {
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      minify: true,
      target: 'esnext',
      rolldownOptions: {
        input: 'virtual:decoder',
        plugins: [
          {
            name: 'offline-entry',
            resolveId(id) {
              if (id === 'virtual:decoder') return '\0decoder';
            },
            load(id) {
              if (id === '\0decoder')
                return (
                  'export {readReport,validateLayout} from ' +
                  JSON.stringify(normalizePath(resolve(root, 'packages/generative/src/schema.ts'))) +
                  ';export * from ' +
                  JSON.stringify(normalizePath(resolve(root, entry))) +
                  ';'
                );
            },
          },
        ],
        preserveEntrySignatures: 'strict',
        output: { codeSplitting: false, format: 'esm' },
      },
    },
  });
  const chunk = result.output.find((item) => item.type === 'chunk' && item.isEntry);
  if (!chunk) throw Error('Missing benchmark bundle');
  if (method === 'json' && chunk.moduleIds.some((id) => id.includes('@openuidev')))
    throw Error('Optional language bundled');
  results[method] = gzipSync(chunk.code, { level: 9 }).byteLength;
}
console.table(results);
writeFileSync(
  resolve(root, 'test-results/publikit-generative/bundles.json'),
  JSON.stringify(results, null, 2),
);
