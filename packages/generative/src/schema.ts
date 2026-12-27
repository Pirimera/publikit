import { z } from 'zod';

export const catalogVersion = '1';
export const limits = { bytes: 16384, depth: 4, sections: 3, rows: 10, milliseconds: 15000 } as const;
export const catalog = {
  Report: { fields: ['sections'], description: 'A read-only report with one to three distinct sections.' },
  Metric: { fields: ['source'], description: 'Display one number from the selected source.' },
  RecordList: { fields: ['source'], description: 'Display the available rows and the total count.' },
  Breakdown: { fields: ['source'], description: 'Display category counts in a table.' },
} as const;
export type SectionType = Exclude<keyof typeof catalog, 'Report'>;
export type Source = { type: SectionType; key: string; description: string };
export type Layout = { type: 'Report'; sections: { type: SectionType; source: string }[] };
export type Scope = { requestId: string; revision: string; scopeId: string; version: string };
export type Reason = 'invalid' | 'source' | 'version' | 'limit' | 'timeout' | 'interrupted' | 'empty';
export type Status =
  | { status: 'loading' }
  | { status: 'hidden' }
  | { status: 'fallback'; reason: Reason }
  | { status: 'ready'; layout: Layout };
export type ReportResult = { scope: Scope } & Status;
export type Decoder = { update?: (text: string) => void; finish: (text: string) => unknown };
export class UnavailableSourceError extends Error {}

export function sameScope(a: Scope, b: Scope) {
  return (['requestId', 'revision', 'scopeId', 'version'] as const).every(
    (key) => typeof a?.[key] === 'string' && a[key].trim().length > 0 && a[key] === b?.[key],
  );
}

const sectionTypes = ['Metric', 'RecordList', 'Breakdown'] as const;
const validKey = /^[\p{L}_][\p{L}\p{N}_-]{0,63}$/u;

export function definitions(sources: readonly Source[]) {
  const ids = new Set<string>();
  for (const { key, type, description } of sources) {
    if (
      typeof key !== 'string' ||
      typeof description !== 'string' ||
      !validKey.test(key) ||
      ids.has(key) ||
      !sectionTypes.includes(type) ||
      ['constructor', 'prototype', '__proto__'].includes(key)
    )
      throw Error('Invalid catalog');
    ids.add(key);
  }
  return sectionTypes.flatMap((type) => {
    const allowed = sources.filter((s) => s.type === type);
    if (!allowed.length) return [];
    return [
      {
        type,
        description: catalog[type].description,
        props: z.strictObject({
          source: z
            .enum(allowed.map((s) => s.key))
            .describe(allowed.map((s) => s.key + ' — ' + s.description).join('\n')),
        }),
      },
    ];
  });
}

export function reportSchema(sources: readonly Source[]) {
  const members = definitions(sources).map(({ type, props }) => props.extend({ type: z.literal(type) }));
  const [first, ...rest] = members;
  const section = first ? z.discriminatedUnion('type', [first, ...rest]) : z.never();
  const sections = z
    .array(section)
    .min(1)
    .max(limits.sections)
    .refine((items) => new Set(items.map((item) => item.source)).size === items.length)
    .meta({ uniqueItems: true });
  return z.strictObject({ type: z.literal('Report'), sections });
}

type Schema = ReturnType<typeof reportSchema>;

function prepare(sources: readonly Source[]): Schema | Reason {
  try {
    return sources.length ? reportSchema(sources) : 'empty';
  } catch {
    return 'invalid';
  }
}

export function validateLayout(input: unknown, sources: readonly Source[]): Status {
  return validate(input, prepare(sources));
}

function validate(input: unknown, schema: Schema | Reason): Status {
  if (typeof schema === 'string') return { status: 'fallback', reason: schema };
  const result = schema.safeParse(input);
  if (!result.success) {
    const unknown = result.error.issues.some(
      (issue) => issue.code === 'invalid_value' && issue.path.includes('source'),
    );
    return { status: 'fallback', reason: unknown ? 'source' : 'invalid' };
  }
  return { status: 'ready', layout: result.data };
}

export function jsonDecoder(): Decoder {
  return {
    finish(text) {
      // Only keys and identifiers are strings in this protocol. Reject escapes and duplicate keys.
      let depth = 0;
      const tokens = text.replace(/"[\p{L}\p{N}_-]+"/gu, '');
      if (/[^\s,:[\]{}]/.test(tokens)) return null;
      for (const token of tokens) {
        if (token === '{' || token === '[') depth++;
        if (token === '}' || token === ']') depth--;
        if (depth < 0 || depth > limits.depth) return null;
      }
      const value: unknown = JSON.parse(text);
      if (JSON.stringify(value).split(':').length !== text.split(':').length) return null;
      return value;
    },
  };
}

export interface ReportRequest {
  scope: Scope;
  sources: readonly Source[];
  signal: AbortSignal;
  /** Return null immediately after permission loss. */
  current: () => Scope | null;
  decoder?: Decoder;
}

export async function readReport(request: ReportRequest, stream: AsyncIterable<Uint8Array>): Promise<ReportResult> {
  const { signal, current, sources } = request;
  const scope = { ...request.scope };
  const decoder = request.decoder ?? jsonDecoder();
  const allowed = () => {
    try {
      const now = current();
      return !signal.aborted && !!now && sameScope(scope, now);
    } catch {
      return false;
    }
  };
  const hidden = { scope, status: 'hidden' } as const;
  const fail = (reason: Reason) => ({ status: 'fallback', reason }) as const;
  if (!allowed()) return hidden;
  if (scope.version !== catalogVersion) return { scope, ...fail('version') };
  // Compile once, before the transport can mutate the host's source list.
  const schema = prepare(sources);
  if (typeof schema === 'string') return { scope, ...fail(schema) };

  let iterator: AsyncIterator<Uint8Array> | undefined;
  let stopped = false;
  let stop!: () => void;
  const ended = new Promise<Status>((resolve) => {
    stop = () => {
      stopped = true;
      resolve(fail('timeout'));
    };
  });
  const deadline = Date.now() + limits.milliseconds;
  const timer = setTimeout(stop, limits.milliseconds);
  signal.addEventListener('abort', stop, { once: true });

  async function consume(): Promise<Status> {
    const utf8 = new TextDecoder('utf-8', { fatal: true });
    let text = '',
      bytes = 0;
    iterator = stream[Symbol.asyncIterator]();
    for (let chunks = 0; ; chunks++) {
      // Let cancellation run even for an immediately resolved iterator of empty chunks.
      if (chunks && chunks % 256 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      if (stopped || Date.now() >= deadline) return fail('timeout');
      const part = await iterator.next();
      if (stopped || !allowed()) return hidden;
      if (Date.now() >= deadline) return fail('timeout');
      if (part.done) {
        iterator = undefined;
        break;
      }
      bytes += part.value.byteLength;
      if (bytes > limits.bytes) return fail('limit');
      const decoded = utf8.decode(part.value, { stream: true });
      if (!decoded) continue;
      text += decoded;
      decoder.update?.(text);
      if (stopped || signal.aborted) return hidden;
    }
    text += utf8.decode();
    if (!text.trim()) return fail('empty');
    try {
      return validate(decoder.finish(text), schema);
    } catch (error) {
      return fail(error instanceof UnavailableSourceError ? 'source' : 'invalid');
    }
  }

  let state: Status;
  try {
    // Race once. A blocked read must not retain a promise handler per chunk.
    state = await Promise.race([consume(), ended]);
  } catch {
    state = fail('interrupted');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
    if (iterator) {
      const pending = iterator;
      void Promise.resolve()
        .then(() => pending.return?.())
        .catch(() => undefined);
    }
  }
  if (!allowed() || state.status === 'hidden') return hidden;
  return { scope, ...(Date.now() >= deadline ? fail('timeout') : state) };
}
