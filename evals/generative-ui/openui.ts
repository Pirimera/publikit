import { createLibrary, createParser, createStreamingParser, defineComponent } from '@openuidev/lang-core';
import { z } from 'zod';
import {
  catalog,
  catalogVersion,
  definitions,
  limits,
  UnavailableSourceError,
  type Decoder,
  type Source,
} from '@publikit/generative/schema';

const maxStatements = 16;
const rootLine = /^root\s*=\s*Report\(\s*\[\s*([A-Za-z]\w*(?:\s*,\s*[A-Za-z]\w*){0,2})\s*\]\s*\)$/;
const childLine = /^([A-Za-z]\w*)\s*=\s*(Metric|RecordList|Breakdown)\(\s*"([\p{L}_][\p{L}\p{N}_-]{0,63})"\s*\)$/u;

// Lang Core can resolve a partial tree and discard unsupported statements.
// Restrict the wire format before giving the parser any model output.
function inspect(text: string, complete: boolean) {
  if (text.length > limits.bytes) return null;
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim());
  if (lines.length > maxStatements) return null;
  const match = rootLine.exec(lines[0]);
  if (!match) return null;
  const refs = match[1].split(/\s*,\s*/);
  if (
    new Set(refs).size !== refs.length ||
    refs.some((ref) => ['root', 'constructor', 'prototype', 'toString', 'true', 'false', 'null'].includes(ref))
  )
    return null;
  const parts = new Map<string, { type: string; source: string }>();
  for (const line of lines.slice(1)) {
    const child = childLine.exec(line);
    if (!child || parts.has(child[1]) || !refs.includes(child[1])) return null;
    parts.set(child[1], { type: child[2], source: child[3] });
  }
  if (complete && parts.size !== refs.length) return null;
  return { refs, parts };
}

const node = z.object({
  type: z.literal('element'),
  typeName: z.string(),
  statementId: z.string(),
  partial: z.literal(false),
  props: z.strictObject({ source: z.string() }),
});

export function createOpenUI(sources: readonly Source[]) {
  const byKey = new Map(sources.map(({ key, type }) => [key, type]));
  const children = definitions(sources).map(({ type, description, props }) =>
    defineComponent({
      name: type,
      description,
      props,
      component: null,
    }),
  );
  if (!children.length) throw new Error('Empty report catalog');
  const refs = children.map((child) => child.ref);
  const root = defineComponent({
    name: 'Report',
    description: catalog.Report.description,
    component: null,
    props: z.strictObject({
      sections: z
        .array(refs.length === 1 ? refs[0] : z.union(refs))
        .min(1)
        .max(limits.sections),
    }),
  });
  const library = createLibrary({ root: 'Report', components: [root, ...children] });
  const schema = library.toJSONSchema();
  // A constrained prompt avoids the full language's tools, state and expression examples.
  const instructions = [
    'Publikit report v' + catalogVersion + '. Output OpenUI Lang only. Use one statement per line.',
    'First line: root = Report([a, b]). Use 1 to 3 different references. Then define each once.',
    'Each remaining line: a = ComponentName("sourceKey"). Only use a component and source below.',
    'No other statements, expressions, prose, or data. Use each source at most once.',
    ...children.map((child) => child.name + '(source) — ' + child.description),
    JSON.stringify(schema),
  ].join('\n');
  function decoder(): Decoder {
    const stream = createStreamingParser(schema, 'Report');
    let scanned = 0,
      lines = 0;
    return {
      update(text) {
        // Only closed lines can be complete statements. Avoid reparsing each byte.
        if (lines >= maxStatements) return;
        const start = scanned;
        scanned = text.length;
        if (!text.includes('\n', start)) return;
        const prefix = text.slice(0, text.lastIndexOf('\n') + 1);
        lines = prefix.split('\n').length - 1;
        if (inspect(prefix, false)) stream.set(prefix, false);
      },
      finish(text) {
        const checked = inspect(text, true);
        if (!checked) return null;
        const { refs, parts } = checked;
        for (const section of parts.values()) {
          if (byKey.get(section.source) !== section.type) throw new UnavailableSourceError();
        }
        const final = stream.set(text, true);
        const { root, meta } = createParser(schema, 'Report').parse(text);
        for (const result of [final.meta, meta]) {
          if (
            result.incomplete ||
            result.errors.length ||
            result.unresolved.length ||
            result.orphaned.length ||
            result.statementCount !== refs.length + 1
          )
            return null;
        }
        if (
          !root ||
          root.partial ||
          root.statementId !== 'root' ||
          root.typeName !== 'Report' ||
          !final.root ||
          final.root.partial
        )
          return null;
        const parsed = z.strictObject({ sections: z.array(node) }).safeParse(root.props);
        if (!parsed.success || parsed.data.sections.length !== refs.length) return null;
        const sections = [];
        for (const [i, item] of parsed.data.sections.entries()) {
          const expected = parts.get(refs[i]);
          if (
            !expected ||
            item.statementId !== refs[i] ||
            item.typeName !== expected.type ||
            item.props.source !== expected.source
          )
            return null;
          sections.push({ type: item.typeName, source: item.props.source });
        }
        return { type: 'Report', sections };
      },
    };
  }
  return { schema, instructions, decoder };
}
