import { describe, expect, it } from 'bun:test';
import { looksLikeMarkdown } from './looksLikeMarkdown';

describe('looksLikeMarkdown', () => {
  it.each([
    '# Title\n\nBody',
    '- one\n- two',
    '- [ ] task\n- [x] done',
    '1. first\n2. second',
    '> quoted\n> text',
    '```ts\nconst a = 1\n```',
    '| a | b |\n| --- | --- |\n| 1 | 2 |',
    'Some **bold** words',
    'See [the docs](https://example.com)',
    'Run `bun run test` first',
  ])('detects %j', (text) => {
    expect(looksLikeMarkdown(text)).toBe(true);
  });

  it.each([
    '',
    'Plain sentence.',
    '- 5 °C tonight',
    '1. place',
    'Two lines\nof prose',
    'snake_case_name and 2 * 3 * 4',
    'price: $5 [approx]',
  ])('leaves %j as text', (text) => {
    expect(looksLikeMarkdown(text)).toBe(false);
  });
});
