export interface ActivityMentionable {
  id: string;
  name: string;
}

export type ActivityMentionSegment<T extends ActivityMentionable = ActivityMentionable> =
  | { kind: 'text'; text: string }
  | { kind: 'mention'; text: string; candidate: T };

const WORD_CHAR = /[\p{L}\p{M}\p{N}_]/u;

function isWordChar(text: string, index: number): boolean {
  // String indices address UTF-16 code units. A preceding letter may end in a low surrogate.
  const unit = text.charCodeAt(index);
  const start = unit >= 0xdc00 && unit <= 0xdfff ? index - 1 : index;
  const point = text.codePointAt(start);
  return point !== undefined && WORD_CHAR.test(String.fromCodePoint(point));
}

/**
 * Splits comment text into plain runs and mentions as `ActivityComposer` writes them: `@` and a
 * candidate's exact name, not inside a word on either side. The longest name wins, so
 * `@Ada Yılmaz` is one mention even when `Ada` is also a candidate.
 */
export function splitMentions<T extends ActivityMentionable>(
  text: string,
  candidates: readonly T[],
): ActivityMentionSegment<T>[] {
  const byLength = candidates
    .filter((candidate) => candidate.name.length > 0)
    .sort((a, b) => b.name.length - a.name.length);
  const segments: ActivityMentionSegment<T>[] = [];
  let plainStart = 0;
  let at = text.indexOf('@');

  while (at !== -1) {
    const nameStart = at + 1;
    const candidate = isWordChar(text, at - 1)
      ? undefined
      : byLength.find(
          (c) => text.startsWith(c.name, nameStart) && !isWordChar(text, nameStart + c.name.length),
        );
    if (!candidate) {
      at = text.indexOf('@', nameStart);
      continue;
    }
    if (at > plainStart) segments.push({ kind: 'text', text: text.slice(plainStart, at) });
    const end = nameStart + candidate.name.length;
    segments.push({ kind: 'mention', text: text.slice(at, end), candidate });
    plainStart = end;
    at = text.indexOf('@', end);
  }

  if (plainStart < text.length) segments.push({ kind: 'text', text: text.slice(plainStart) });
  return segments;
}
