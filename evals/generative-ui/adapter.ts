import { validateSpec } from '@json-render/core';
import { z } from 'zod';
import { limits, type Decoder } from '@publikit/generative/schema';

const element = z.strictObject({
  type: z.enum(['Metric', 'RecordList', 'Breakdown']),
  props: z.strictObject({ source: z.string() }),
});
const root = z.strictObject({
  type: z.literal('Report'),
  props: z.strictObject({}),
  children: z.array(z.string()).min(1).max(limits.sections),
});
const spec = z.strictObject({ root: z.literal('root'), elements: z.record(z.string(), z.union([root, element])) });

export function comparisonDecoder(): Decoder {
  return {
    finish(text) {
      const parsed = spec.safeParse(JSON.parse(text));
      if (!parsed.success || !validateSpec(parsed.data).valid) return null;
      const { elements } = parsed.data;
      const report = elements.root;
      if (
        report?.type !== 'Report' ||
        new Set(report.children).size !== report.children.length ||
        Object.keys(elements).length !== report.children.length + 1
      )
        return null;
      const sections = report.children.map((key) => {
        const child = elements[key];
        return child && child.type !== 'Report' ? { type: child.type, source: child.props.source } : null;
      });
      return { type: 'Report', sections };
    },
  };
}
