import { afterEach, describe, expect, it, vi } from 'bun:test';
import { z } from 'zod';
import {
  catalog,
  catalogVersion,
  limits,
  readReport,
  reportSchema,
  validateLayout,
  type Source,
  type Scope,
} from '../src/schema';

const sources: Source[] = [
  { type: 'Metric', key: 'overdueCount', description: 'Number of overdue tasks' },
  { type: 'RecordList', key: 'overdueItems', description: 'Permitted task rows' },
  { type: 'Breakdown', key: 'öncelik', description: 'Priority totals' },
];
const scope: Scope = { scopeId: 'workspace-a', requestId: 'one', revision: 'a', version: catalogVersion };
const layout = { type: 'Report' as const, sections: sources.map((s) => ({ type: s.type, source: s.key })) };
const valid = JSON.stringify(layout);
const encode = (text: string) => new TextEncoder().encode(text);

async function* split(text: string, at: number) {
  const bytes = encode(text);
  yield bytes.slice(0, at);
  yield bytes.slice(at);
}
function options() {
  return { scope, sources, signal: new AbortController().signal, current: () => scope };
}
const json = (text: string, at = 3) => readReport(options(), split(text, at));

describe('report protocol', () => {
  it('freezes v1 field order, narrows the catalog and excludes host values', () => {
    expect(catalogVersion).toBe('1');
    expect(Object.fromEntries(Object.entries(catalog).map(([key, item]) => [key, item.fields]))).toEqual({
      Report: ['sections'],
      Metric: ['source'],
      RecordList: ['source'],
      Breakdown: ['source'],
    });
    const schema = JSON.stringify(z.toJSONSchema(reportSchema(sources.slice(0, 2))));
    expect(schema).not.toContain('Breakdown');
    expect(schema).not.toContain(scope.scopeId);
    expect(() => reportSchema([...sources, sources[0]])).toThrow();
  });

  it('is invariant under every byte boundary, including a split UTF-8 character', async () => {
    for (let at = 0; at <= encode(valid).length; at++) {
      expect(await json(valid, at)).toEqual({ scope, status: 'ready', layout });
    }
  });

  it.each([
    '{}',
    '[]',
    'null',
    '{"type":"Report","sections":[]}',
    JSON.stringify({ ...layout, style: 'color:red' }),
    JSON.stringify({ ...layout, sections: [...layout.sections, layout.sections[1]] }),
    JSON.stringify({ ...layout, sections: [{ type: 'Metric', source: 'overdueCount', value: 999 }] }),
    JSON.stringify({ ...layout, sections: [{ type: 'RecordList', source: 'overdueItems', items: ['fake'] }] }),
    JSON.stringify({ ...layout, sections: [{ type: 'RecordList', source: 'overdueItems', action: 'move' }] }),
    JSON.stringify({ ...layout, sections: [{ type: 'Breakdown', source: 'unknown' }] }),
    JSON.stringify(layout).replace('"type":', '"type":"Report","type":'),
    JSON.stringify(layout) + '[]',
    JSON.stringify(layout).replace('"source":', '"__proto__":"bad","source":'),
    JSON.stringify(layout).replace('"source":', '"source":"bad","source":'),
    '['.repeat(500) + ']'.repeat(500),
  ])('rejects extra data, properties and ambiguous JSON %#', async (text) =>
    expect((await json(text)).status).toBe('fallback'),
  );

  it('distinguishes unsupported fields from unknown sources', async () => {
    const section = layout.sections[0];
    const check = (entry: object) => json(JSON.stringify({ type: 'Report', sections: [entry] }));
    expect(await check({ ...section, style: 'red' })).toMatchObject({ reason: 'invalid' });
    expect(await check({ ...section, source: 'privateCount' })).toMatchObject({ reason: 'source' });
  });

  it('caps bytes, rejects malformed UTF-8, and does not expose raw input', async () => {
    const invalid = await json('秘密'.repeat(3000));
    expect(invalid).toEqual({ scope, status: 'fallback', reason: 'limit' });
    expect(
      (
        await readReport(
          options(),
          (async function* () {
            yield Uint8Array.of(255);
          })(),
        )
      ).status,
    ).toBe('fallback');
    expect((await json('')).status).toBe('fallback');
    expect(validateLayout(layout, [])).toMatchObject({ status: 'fallback', reason: 'empty' });
    expect(
      await readReport(
        { ...options(), scope: { ...scope, version: '2' }, current: () => ({ ...scope, version: '2' }) },
        split(valid, 6),
      ),
    ).toMatchObject({ reason: 'version' });
  });

  it.each([null, { ...scope, requestId: 'next' }, { ...scope, revision: 'b' }, { ...scope, scopeId: 'workspace-b' }])(
    'drops stale or revoked results %#',
    async (next) => {
      let current: Scope | null = scope;
      async function* stream() {
        yield encode(valid);
        current = next;
      }
      const result = await readReport({ ...options(), current: () => current }, stream());
      expect(result).toEqual({ scope, status: 'hidden' });
    },
  );
  it('enforces distinct sections in both the exported schema and its JSON Schema', () => {
    const schema = reportSchema(sources);
    expect(schema.safeParse({ ...layout, sections: [layout.sections[0], layout.sections[0]] }).success).toBe(false);
    expect(z.toJSONSchema(schema)).toMatchObject({ properties: { sections: { uniqueItems: true } } });
  });

  it('rejects invalid catalogs before opening the stream', async () => {
    const stream = {
      [Symbol.asyncIterator]: () => {
        throw Error('must not open');
      },
    };
    for (const entry of [
      sources[0],
      { ...sources[0], type: 'Report', key: 'other' },
      { ...sources[0], key: undefined },
    ]) {
      const invalid = [...sources, entry] as Source[];
      expect(() => reportSchema(invalid)).toThrow();
      expect(validateLayout(layout, invalid)).toEqual({ status: 'fallback', reason: 'invalid' });
      expect(await readReport({ ...options(), sources: invalid }, stream)).toEqual({
        scope,
        status: 'fallback',
        reason: 'invalid',
      });
    }
  });

  it('keeps the initial source keys even when a host edits the catalog in place', async () => {
    const allowed = sources.map((entry) => ({ ...entry }));
    async function* change() {
      allowed[0].key = 'other';
      yield encode(JSON.stringify(layout).replace('overdueCount', 'other'));
    }
    expect(await readReport({ ...options(), sources: allowed }, change())).toEqual({
      scope,
      status: 'fallback',
      reason: 'source',
    });
  });

  it('does not resume decoding a blocked read after cancellation', async () => {
    const controller = new AbortController();
    let release!: () => void;
    let updates = 0;
    async function* blocked() {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      yield encode(valid);
    }
    const decoder = {
      update: () => {
        updates++;
      },
      finish: () => layout,
    };
    const reading = readReport({ ...options(), decoder, signal: controller.signal }, blocked());
    controller.abort();
    expect(await reading).toEqual({ scope, status: 'hidden' });
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toBe(0);
  });

  it('hides incomplete scopes and failures to determine the current permissions', async () => {
    const blank = { ...scope, revision: ' ' };
    expect(await readReport({ ...options(), scope: blank, current: () => blank }, split(valid, 1))).toEqual({
      scope: blank,
      status: 'hidden',
    });
    expect(
      await readReport(
        {
          ...options(),
          current: () => {
            throw Error('offline');
          },
        },
        split(valid, 1),
      ),
    ).toEqual({ scope, status: 'hidden' });
  });

  it('handles stream setup failure and does not let cleanup override cancellation or a limit', async () => {
    const broken = {
      [Symbol.asyncIterator]: () => {
        throw Error('offline');
      },
    };
    expect(await readReport(options(), broken)).toEqual({ scope, status: 'fallback', reason: 'interrupted' });
    for (const cancel of [true, false]) {
      const controller = new AbortController();
      let closed = 0;
      const stream = {
        [Symbol.asyncIterator]() {
          return {
            next() {
              if (cancel) controller.abort();
              return Promise.resolve({ done: false as const, value: new Uint8Array(limits.bytes + 1) });
            },
            return(): never {
              closed++;
              throw Error('close');
            },
          };
        },
      };
      expect(await readReport({ ...options(), signal: controller.signal }, stream)).toEqual(
        cancel ? { scope, status: 'hidden' } : { scope, status: 'fallback', reason: 'limit' },
      );
      expect(closed).toBe(1);
    }
  });

  it('does not close an already exhausted iterator or parse empty chunks', async () => {
    let closes = 0,
      updates = 0;
    const stream = split(JSON.stringify(layout), 0);
    const close = stream.return.bind(stream);
    stream.return = (value) => {
      closes++;
      return close(value);
    };
    const decoder = {
      update: () => {
        updates++;
      },
      finish: JSON.parse,
    };
    expect(await readReport({ ...options(), decoder }, stream)).toEqual({ scope, status: 'ready', layout });
    expect({ closes, updates }).toEqual({ closes: 0, updates: 1 });
  });

  it('includes final decoding in the time budget', async () => {
    vi.useFakeTimers();
    const decoder = {
      finish() {
        vi.advanceTimersByTime(limits.milliseconds);
        return layout;
      },
    };
    expect(await readReport({ ...options(), decoder }, split('x', 1))).toEqual({
      scope,
      status: 'fallback',
      reason: 'timeout',
    });
  });

  afterEach(() => vi.useRealTimers());
  it('settles without waiting for a blocked iterator on abort and timeout', async () => {
    vi.useFakeTimers();
    const abort = new AbortController();
    const hung = async function* () {
      yield encode(valid);
      await new Promise(() => undefined);
    };
    const stopped = readReport({ ...options(), signal: abort.signal }, hung());
    abort.abort();
    expect(await stopped).toEqual({ scope, status: 'hidden' });
    const late = readReport(options(), hung());
    await vi.advanceTimersByTimeAsync(limits.milliseconds);
    expect(await late).toEqual({ scope, status: 'fallback', reason: 'timeout' });
    expect(vi.getTimerCount()).toBe(0);
  });
});
