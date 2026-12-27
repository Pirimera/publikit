import type { Editor } from '@tiptap/core';

/** Markdown for the whole document, or null when the editor has no markdown extension. */
export function getDocumentMarkdown(editor: Editor, title?: string): string | null {
  if (!editor.markdown) return null;
  const body = editor.getMarkdown().trim();
  const heading = title?.trim();
  return heading ? `# ${heading}\n\n${body}\n` : `${body}\n`;
}

const UNSAFE_FILE_NAME_CHARS = '\\/:*?"<>|';

/** File name for a markdown download: the title with path-unsafe characters removed. */
export function markdownFileName(title: string, fallback: string): string {
  const safe = Array.from(title, (char) =>
    char.charCodeAt(0) < 32 || UNSAFE_FILE_NAME_CHARS.includes(char) ? ' ' : char,
  ).join('');
  const base = safe.replace(/\s+/g, ' ').trim().slice(0, 120);
  return `${base || fallback}.md`;
}
