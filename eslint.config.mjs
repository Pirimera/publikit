import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

const withoutHost = { group: ['@/**'], message: 'Inject application data through the public API.' };
const ui = 'packages/ui/src';
const unitEntry = { regex: '(^|/)(parts|components)/[^/]+/.+', message: 'Import the public unit entry.' };
const siblingEntry = { regex: '^\\.\\./[^./][^/]*/.+', message: 'Import the sibling unit entry.' };
const parts = { regex: '(^|/)components(/|$)', message: 'Parts cannot depend on composed components.' };
const internal = { regex: '(^|/)internal(/|$)', message: 'Keep internal helpers out of public entries.' };
function boundary(paths, ...rules) {
  return {
    files: paths.map(path => ui + '/' + path),
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [withoutHost, unitEntry, ...rules] }],
    },
  };
}

export default defineConfig(
  // The pinned upstream files are verified by liquid-glass/__tests__/vendor.test.ts.
  globalIgnores(['packages/liquid-glass/src/vendor/**', '**/dist/**', '**/coverage/**', 'test-results/**', 'apps/web/.astro/**', 'apps/web/.catalog/**']),
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.nodeBuiltin, ...globals.browser } },
    rules: { 'no-restricted-imports': ['error', { patterns: [withoutHost] }] },
  },
  { files: ['scripts/check-site.mjs'], languageOptions: { globals: { HTMLRewriter: 'readonly' } } },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...ts.configs.recommended, hooks.configs.flat.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_',
      }],
      '@typescript-eslint/no-empty-function': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-restricted-imports': ['error', { patterns: [withoutHost] }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-template-curly-in-string': 'error',
      'no-throw-literal': 'error',
      'require-await': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
  boundary(['**/*.{ts,tsx}']),
  boundary(['internal/**/*.{ts,tsx}'], {
    regex: '(^|/)(parts|components|labels)(/|$)', message: 'Internal helpers cannot import UI units or labels.',
  }),
  boundary(['labels/**/*.{ts,tsx}'], { ...parts, allowTypeImports: true, message: 'Labels may import component types only.' }),
  boundary(['components/**/*.{ts,tsx}'], siblingEntry),
  boundary(['parts/**/*.{ts,tsx}'], siblingEntry, parts),
  boundary(['index.ts', 'labels/index.ts'], internal),
  boundary(['components/*/index.ts'], siblingEntry, internal),
  boundary(['parts/*/index.ts'], siblingEntry, parts, internal),
);
