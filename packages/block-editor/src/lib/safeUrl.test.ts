import { describe, expect, it } from 'bun:test';
import { isAllowedEditorUrl, sanitizeEditorUrl } from './safeUrl';

describe('safeUrl', () => {
  it('allows http(s) and mailto', () => {
    expect(sanitizeEditorUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(sanitizeEditorUrl('http://example.com')).toMatch(/^http:\/\//);
    expect(sanitizeEditorUrl('mailto:editor@example.com')).toBe('mailto:editor@example.com');
  });

  it('rejects javascript and data URLs', () => {
    expect(sanitizeEditorUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeEditorUrl('data:text/html;base64,aaaa')).toBeNull();
    expect(isAllowedEditorUrl('javascript:void(0)')).toBe(false);
  });

  it('keeps root-relative paths', () => {
    expect(sanitizeEditorUrl('/media/asset.png')).toBe('/media/asset.png');
  });
});
