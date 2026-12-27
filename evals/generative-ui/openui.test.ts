import { describe, expect, it } from 'bun:test';
import { catalog, catalogVersion, readReport, type Source, type Scope } from '@publikit/generative/schema';
import { createOpenUI } from './openui';

const sources: Source[] = [
  { type: 'Metric', key: 'overdueCount', description: 'Number of overdue tasks' },
  { type: 'RecordList', key: 'overdueItems', description: 'Permitted task rows' },
  { type: 'Breakdown', key: 'öncelik', description: 'Priority totals' },
];
const scope: Scope = { scopeId: 'workspace-a', requestId: 'one', revision: 'a', version: catalogVersion };
const lang = createOpenUI(sources);
const valid =
  'root = Report([count, details, groups])\ncount = Metric("overdueCount")\ndetails = RecordList("overdueItems")\ngroups = Breakdown("öncelik")';
const layout = { type: 'Report' as const, sections: sources.map((s) => ({ type: s.type, source: s.key })) };
const encode = (text: string) => new TextEncoder().encode(text);

async function* split(text: string, at: number) {
  const bytes = encode(text);
  yield bytes.slice(0, at);
  yield bytes.slice(at);
}
function options() {
  return { scope, sources, signal: new AbortController().signal, current: () => scope };
}
const decode = (text: string, at = 3) => readReport({ ...options(), decoder: lang.decoder() }, split(text, at));

describe('evaluation-only OpenUI decoder', () => {
  it('restricts the instructions to authorized sources', () => {
    const { schema, instructions } = createOpenUI(sources.slice(0, 2));
    const definitions = JSON.parse(JSON.stringify(schema)).$defs;
    expect(Object.keys(definitions)).toEqual(['Report', 'Metric', 'RecordList']);
    for (const key of Object.keys(definitions))
      expect(Object.keys(definitions[key].properties)).toEqual([...catalog[key as keyof typeof catalog].fields]);
    expect(instructions).not.toContain('Breakdown');
    expect(instructions).not.toContain(scope.scopeId);
    expect(() => createOpenUI([])).toThrow();
  });

  it('accepts every byte split', async () => {
    for (let at = 0; at <= encode(valid).length; at++) {
      expect(await decode(valid, at)).toEqual({ scope, status: 'ready', layout });
    }
  });

  it('retains section order with forward references and arbitrarily small chunks', async () => {
    async function* oneByte() {
      for (const byte of encode(valid.replace('[count, details, groups]', '[groups, count, details]')))
        yield Uint8Array.of(byte);
    }
    const result = await readReport({ ...options(), decoder: lang.decoder() }, oneByte());
    expect(result).toMatchObject({
      status: 'ready',
      layout: { sections: [layout.sections[2], layout.sections[0], layout.sections[1]] },
    });
  });

  it.each([
    'root = Report([])',
    'root = Report([a])',
    'root = Metric("overdueCount")',
    'root = Report([a,b,c,d])\na = Metric("overdueCount")',
    'root = Report([a,a])\na = Metric("overdueCount")',
    'root = Report([x,y])\nx = Metric("overdueCount")\ny = Metric("overdueCount")',
    'root = Report([a])\na = Metric("overdueCount", 999)',
    'root = Report([a])\na = Metric("overdueCount")\na = Metric("overdueCount")',
    'root = Report([a])\na = Metric("overdueItems")',
    'root = Report([a])\na = RecordList("other")',
    'root = Report([a])\na = Query("tasks")',
    'root = Report([a])\na = Unknown("overdueCount")',
    'root = Report([a])\na = Metric("https://example.invalid")',
    'root = Report([a])\na = Metric("<img>")',
    'root = Report([a])\na = Metric(overdueCount)',
    'root = Report([a])\na = Report([a])',
    'root = Report([a])\na = Metric("overdueCount"',
    'root = Report([a])\na = Metric("overdueCount") trailing',
    valid + '\nroot = Report([count])',
    valid + '\nextra = Metric("overdueCount")',
    valid + '\n$x = 1',
    valid + '\nexec = Mutation("write")',
    valid + '\n// trailing',
    Array(17).fill('root = Report([a])').join('\n'),
  ])('rejects out-of-contract Lang %#', async (text) => expect((await decode(text)).status).toBe('fallback'));

  it('keeps the OpenUI decoder bound to the catalog used for the prompt', async () => {
    const entries = sources.map((entry) => ({ ...entry }));
    const library = createOpenUI(entries);
    entries[0].key = 'changed';
    const request = { ...options(), decoder: library.decoder() };
    expect(await readReport(request, split(valid, 15))).toEqual({ scope, status: 'ready', layout });
  });
});
