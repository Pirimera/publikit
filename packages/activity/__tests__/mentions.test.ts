import { describe, expect, it } from 'bun:test';
import { splitMentions } from '../src';

const ADA = { id: 'ada', name: 'Ada' };
const ADA_FULL = { id: 'ada-y', name: 'Ada Yılmaz' };
const AYSE = { id: 'ayse', name: 'Ayşe Çelik' };

describe('splitMentions', () => {
  it('matches multi-word names with non-ASCII letters', () => {
    expect(splitMentions('Bak @Ayşe Çelik, lütfen', [AYSE])).toEqual([
      { kind: 'text', text: 'Bak ' },
      { kind: 'mention', text: '@Ayşe Çelik', candidate: AYSE },
      { kind: 'text', text: ', lütfen' },
    ]);
  });

  it('prefers the longest name', () => {
    const segments = splitMentions('@Ada Yılmaz and @Ada', [ADA, ADA_FULL]);
    expect(segments).toEqual([
      { kind: 'mention', text: '@Ada Yılmaz', candidate: ADA_FULL },
      { kind: 'text', text: ' and ' },
      { kind: 'mention', text: '@Ada', candidate: ADA },
    ]);
  });

  it('ignores a name that runs on into a word or follows one', () => {
    expect(splitMentions('@Adam wrote to ada@Ada', [ADA])).toEqual([
      { kind: 'text', text: '@Adam wrote to ada@Ada' },
    ]);
  });

  it('leaves unknown names and bare text as plain runs', () => {
    expect(splitMentions('Hi @Grace', [ADA])).toEqual([{ kind: 'text', text: 'Hi @Grace' }]);
    expect(splitMentions('', [ADA])).toEqual([]);
  });
});

it('treats combining marks and supplementary letters as part of the surrounding word', () => {
  for (const text of ['@Ada\u0301', 'e\u0301@Ada', '𐐀@Ada', '@Ada𐐀']) {
    expect(splitMentions(text, [ADA])).toEqual([{ kind: 'text', text }]);
  }
  expect(splitMentions('😀@Ada', [ADA])[1]?.kind).toBe('mention');
});
