import { describe, expect, it } from 'bun:test';
import { diffWords, isLongTextInput, splitTextTokens } from './aiTextDiff';

describe('aiTextDiff', () => {
  it('splitTextTokens preserves whitespace chunks', () => {
    expect(splitTextTokens('hello world')).toEqual(['hello', ' ', 'world']);
  });

  it('diffWords marks added and removed tokens', () => {
    const { originalTokens, proposedTokens } = diffWords('hello world', 'hello there');

    expect(originalTokens.some((token) => token.type === 'removed' && token.text === 'world')).toBe(
      true,
    );
    expect(proposedTokens.some((token) => token.type === 'added' && token.text === 'there')).toBe(
      true,
    );
  });

  it('diffWords keeps unchanged tokens as same', () => {
    const { originalTokens, proposedTokens } = diffWords('same text', 'same text');

    expect(originalTokens.every((token) => token.type === 'same')).toBe(true);
    expect(proposedTokens.every((token) => token.type === 'same')).toBe(true);
  });

  it('isLongTextInput respects threshold', () => {
    expect(isLongTextInput('a'.repeat(3001))).toBe(true);
    expect(isLongTextInput('short')).toBe(false);
  });
});
