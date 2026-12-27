export function extractPlainTextFromEditorJson(
  editorJson: Record<string, unknown> | null,
): string {
  if (!editorJson) {
    return '';
  }

  const extractText = (node: Record<string, unknown>): string => {
    if (node.type === 'text' && typeof node.text === 'string') {
      return node.text;
    }
    if (Array.isArray(node.content)) {
      return node.content
        .map((child: Record<string, unknown>) => extractText(child))
        .join(' ');
    }
    return '';
  };

  return extractText(editorJson).replace(/\s+/g, ' ').trim();
}
