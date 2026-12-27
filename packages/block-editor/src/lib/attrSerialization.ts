/**
 * TipTap attribute helpers: structured values survive HTML export via namespaced
 * data attributes containing JSON or scalar strings. Mark JSON-only attrs with `rendered: false`.
 */

export type AttrKind = 'string' | 'number' | 'boolean' | 'json';

export interface DataAttrSpec {
  default: unknown;
  /** When false, attribute is TipTap-JSON-only (never written to HTML). */
  rendered?: boolean;
  kind?: AttrKind;
}

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
}

function dataKey(attrName: string): string {
  return `data-pho-${kebabCase(attrName)}`;
}

function inferKind(value: unknown, explicit?: AttrKind): AttrKind {
  if (explicit) return explicit;
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (Array.isArray(value) || (value !== null && typeof value === 'object')) return 'json';
  return 'string';
}

function parseValue(raw: string | null, kind: AttrKind, fallback: unknown): unknown {
  if (raw == null) return fallback;
  switch (kind) {
    case 'boolean':
      return raw === 'true';
    case 'number': {
      const n = Number(raw);
      return Number.isFinite(n) ? n : fallback;
    }
    case 'json':
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        return fallback;
      }
    case 'string':
    default:
      return raw;
  }
}

function serializeValue(value: unknown, kind: AttrKind): string | null {
  if (value == null) return null;
  switch (kind) {
    case 'boolean':
      return value ? 'true' : 'false';
    case 'number':
      return Number.isFinite(value as number) ? String(value) : null;
    case 'json':
      try {
        return JSON.stringify(value);
      } catch {
        return null;
      }
    case 'string':
    default: {
      const s = String(value);
      return s.length === 0 ? null : s;
    }
  }
}

/**
 * Build TipTap `addAttributes()` entries with explicit HTML parse/render.
 */
export function withDataAttributeSerialization(
  specs: Record<string, DataAttrSpec>,
): Record<string, Record<string, unknown>> {
  const result: Record<string, Record<string, unknown>> = {};

  for (const [name, spec] of Object.entries(specs)) {
    const kind = inferKind(spec.default, spec.kind);
    const rendered = spec.rendered !== false;
    const key = dataKey(name);

    if (!rendered) {
      result[name] = {
        default: spec.default,
        rendered: false,
      };
      continue;
    }

    result[name] = {
      default: spec.default,
      parseHTML: (element: HTMLElement) =>
        parseValue(element.getAttribute(key), kind, spec.default),
      renderHTML: (attributes: Record<string, unknown>) => {
        const serialized = serializeValue(attributes[name], kind);
        if (serialized == null) return {};
        return { [key]: serialized };
      },
    };
  }

  return result;
}
