const BLOCK_PATTERNS = [
  /^#{1,6}\s+\S/, // heading
  /^\s*[-*+]\s+(\[[ xX]\]\s+)?\S/, // bullet or task item
  /^\s*\d+[.)]\s+\S/, // ordered item
  /^>\s?/, // quote
  /^(```|~~~)/, // code fence
  /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/, // table separator row
  /^(-{3,}|\*{3,}|_{3,})\s*$/, // rule
];

const INLINE_PATTERNS = [
  /\*\*[^*\n]+\*\*/, // bold
  /(^|[^\w*])_[^_\n]+_(?=$|[^\w])/, // italic (underscore)
  /\[[^\]\n]+\]\((https?:\/\/|mailto:|\/|#)[^)\s]*\)/, // link
  /`[^`\n]+`/, // inline code
];

/**
 * Whether pasted plain text is meant as Markdown. Block syntax counts only on multi-line text,
 * so a single line such as "- 5 °C" or "1. place" pastes as typed.
 */
export function looksLikeMarkdown(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const lines = trimmed.split(/\r?\n/);
  if (lines.length > 1 && lines.some((line) => BLOCK_PATTERNS.some((pattern) => pattern.test(line)))) {
    return true;
  }
  return INLINE_PATTERNS.some((pattern) => pattern.test(trimmed));
}
