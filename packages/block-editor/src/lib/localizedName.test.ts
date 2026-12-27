import { describe, expect, it } from 'bun:test';
import { documentToEditorEntity } from '../session/mapEntityDocument';
import { resolveLocalizedName } from './localizedName';

describe('resolveLocalizedName', () => {
  it('reads the UI language from a locale map, then en', () => {
    expect(resolveLocalizedName({ en: 'Ada Lovelace', tr: 'Ada Lovelace (TR)' }, 'tr-TR')).toBe('Ada Lovelace (TR)');
    expect(resolveLocalizedName({ en: 'Ada Lovelace' }, 'ar')).toBe('Ada Lovelace');
  });

  it('passes plain strings through and maps blanks to undefined', () => {
    expect(resolveLocalizedName('Ada', 'tr')).toBe('Ada');
    expect(resolveLocalizedName('', 'tr')).toBeUndefined();
    expect(resolveLocalizedName({}, 'tr')).toBeUndefined();
    expect(resolveLocalizedName(undefined, 'tr')).toBeUndefined();
  });
});

describe('documentToEditorEntity names', () => {
  it('keeps locale maps so the editor can resolve them per language', () => {
    const author = { en: 'Ada', tr: 'Ada (TR)' };
    const stage = { en: 'Review', tr: 'İnceleme' };
    const entity = documentToEditorEntity({
      id: 'doc-1',
      title: 'Title',
      content: null,
      status: 'draft',
      authorName: author,
      lockedByName: author,
      metadata: { workflowStageName: stage, channelName: 'Politics' },
    } as Parameters<typeof documentToEditorEntity>[0]);

    expect(entity.authorName).toEqual(author);
    expect(entity.lockedByName).toEqual(author);
    expect(entity.workflowStageName).toEqual(stage);
    expect(entity.channelName).toBe('Politics');
  });
});
