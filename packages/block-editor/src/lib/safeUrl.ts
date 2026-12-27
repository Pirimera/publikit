/** Protocols allowed for user-entered editor links and media hrefs. */
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Returns a safe absolute/relative URL, or `null` when the protocol is banned
 * (`javascript:`, `data:`, …) or the value cannot be normalized.
 */
export function sanitizeEditorUrl(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Protocol-relative and absolute URLs
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
      return parsed.toString();
    } catch {
      return null;
    }
  }

  // Root- or path-relative — keep as-is when free of scheme smuggling
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return null;
    return trimmed;
  }

  // Bare host / path — treat as https
  try {
    const parsed = new URL(`https://${trimmed}`);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isAllowedEditorUrl(raw: string | null | undefined): boolean {
  return sanitizeEditorUrl(raw) != null;
}
