import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

export interface OutlineHeading {
  /** Document position of the heading node; stable only until the next edit. */
  pos: number;
  level: number;
  text: string;
}

/** Non-empty headings in document order (including those nested in callouts or details). */
export function getDocumentOutline(doc: ProseMirrorNode): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading') return true;
    const text = node.textContent.trim();
    const level = Number(node.attrs.level);
    if (text) headings.push({ pos, level: Number.isFinite(level) ? level : 1, text });
    return false;
  });
  return headings;
}
