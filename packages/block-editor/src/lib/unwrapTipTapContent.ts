import { parseTipTapDocumentJson } from './contentSchema';

/**
 * Normalize host-passed TipTap payloads (raw doc, i18n map, or string).
 */

export function unwrapTipTapContent(
  content: Record<string, unknown> | string | null | undefined,
): Record<string, unknown> | string | null | undefined {
  if (content == null) return content;
  if (typeof content === 'string') {
    if (!content.trimStart().startsWith('{')) return content;
    const parsed = parseTipTapDocumentJson(content);
    return parsed.ok ? parsed.doc : content;
  }

  if (content.type === 'doc') {
    return content;
  }

  const preferredLocales = ['en', 'tr', 'ar'] as const;
  for (const locale of preferredLocales) {
    const value = content[locale];
    if (isTipTapDoc(value)) {
      return value;
    }
  }

  for (const value of Object.values(content)) {
    if (isTipTapDoc(value)) {
      return value;
    }
  }

  return content;
}

function isTipTapDoc(value: unknown): value is Record<string, unknown> {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (value as { type?: unknown }).type === 'doc'
  );
}
