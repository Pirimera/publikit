export type DiffTokenType = 'same' | 'added' | 'removed';

export interface DiffToken {
  type: DiffTokenType;
  text: string;
}

const WORD_SPLIT = /(\s+)/;

export function splitTextTokens(text: string): string[] {
  return text.split(WORD_SPLIT).filter((part) => part.length > 0);
}

function longestCommonSubsequence(a: string[], b: string[]): number[][] {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      if (a[i - 1] === b[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1] + 1;
      } else {
        matrix[i][j] = Math.max(matrix[i - 1][j], matrix[i][j - 1]);
      }
    }
  }

  return matrix;
}

export function diffWords(original: string, proposed: string): {
  originalTokens: DiffToken[];
  proposedTokens: DiffToken[];
} {
  const originalParts = splitTextTokens(original);
  const proposedParts = splitTextTokens(proposed);
  const matrix = longestCommonSubsequence(originalParts, proposedParts);

  const originalTokens: DiffToken[] = [];
  const proposedTokens: DiffToken[] = [];

  let i = originalParts.length;
  let j = proposedParts.length;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && originalParts[i - 1] === proposedParts[j - 1]) {
      originalTokens.unshift({ type: 'same', text: originalParts[i - 1] });
      proposedTokens.unshift({ type: 'same', text: proposedParts[j - 1] });
      i -= 1;
      j -= 1;
    } else if (j > 0 && (i === 0 || matrix[i][j - 1] >= matrix[i - 1][j])) {
      proposedTokens.unshift({ type: 'added', text: proposedParts[j - 1] });
      j -= 1;
    } else if (i > 0) {
      originalTokens.unshift({ type: 'removed', text: originalParts[i - 1] });
      i -= 1;
    }
  }

  return { originalTokens, proposedTokens };
}

export const AI_LONG_TEXT_THRESHOLD = 3000;

export function isLongTextInput(text: string): boolean {
  return text.trim().length > AI_LONG_TEXT_THRESHOLD;
}
