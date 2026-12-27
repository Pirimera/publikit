import { describe, expect, it } from 'bun:test';
import { noopEditorI18n } from './noopEditorI18n';

describe('noopEditorI18n', () => {
  const { t } = noopEditorI18n.useTranslation();

  it('resolves keys from the English catalog with interpolation', () => {
    expect(t('chrome.recovery.restore')).toBe('Restore');
    expect(t('chrome.headingPlaceholder', { level: 2 })).toBe('Heading 2');
  });

  it('falls back to defaultValue, then the key', () => {
    expect(t('chrome.missing', { defaultValue: 'Fallback' })).toBe('Fallback');
    expect(t('chrome.missing')).toBe('chrome.missing');
  });

  it('returns a stable t', () => {
    expect(noopEditorI18n.useTranslation().t).toBe(t);
  });
});
