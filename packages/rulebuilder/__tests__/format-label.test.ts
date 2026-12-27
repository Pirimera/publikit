import { describe, expect, it } from 'bun:test';
import { formatLabel } from '../src/lib/format-label';
import {
  isRuleComplete,
  isRuleStarted,
  shouldHighlightIncompleteRule,
} from '../src/lib/evaluate';

describe('formatLabel', () => {
  it('replaces known placeholders and leaves unknown ones', () => {
    expect(formatLabel('{group} · {count} {conditions}', { group: 'Grup', count: 2, conditions: 'koşul' })).toBe(
      'Grup · 2 koşul'
    );
    expect(formatLabel('Remove {name}', { name: 'Title' })).toBe('Remove Title');
    expect(formatLabel('Keep {missing}', {})).toBe('Keep {missing}');
  });
});

describe('incomplete rule helpers', () => {
  it('treats blank seed rows as incomplete but not highlighted', () => {
    const blank = { id: 'r', field: '', condition: '', value: '' };
    expect(isRuleComplete(blank)).toBe(false);
    expect(isRuleStarted(blank)).toBe(false);
    expect(shouldHighlightIncompleteRule(blank)).toBe(false);
  });

  it('highlights started rules that still need a value', () => {
    const started = { id: 'r', field: 'title', condition: 'contains', value: '' };
    expect(isRuleStarted(started)).toBe(true);
    expect(isRuleComplete(started)).toBe(false);
    expect(shouldHighlightIncompleteRule(started)).toBe(true);
  });

  it('treats is_empty as complete without a value', () => {
    const emptyCheck = { id: 'r', field: 'title', condition: 'is_empty', value: '' };
    expect(isRuleComplete(emptyCheck)).toBe(true);
    expect(shouldHighlightIncompleteRule(emptyCheck)).toBe(false);
  });
});
