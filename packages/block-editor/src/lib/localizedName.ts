import { getLocalizedText } from '@publikit/utils';

/**
 * A display name as a plain string or a `{ lang: text }` locale map. Adapters
 * pass maps through unchanged; the editor resolves them at render with its own
 * UI language, so a language switch needs no refetch.
 */
export type LocalizedName = string | Record<string, string>;

/** Resolved display text, or `undefined` when the name is missing or blank. */
export function resolveLocalizedName(
  value: LocalizedName | null | undefined,
  language: string,
): string | undefined {
  return getLocalizedText(value, language) || undefined;
}
