import { describe, expect, it } from 'bun:test';
import { variantKeyMap } from '../../../../scripts/catalog/extract';
import { PACKAGE_ENTRIES } from 'publikit-catalog/entries';
import { LOADED_DEMOS } from './demos';

const sources = import.meta.glob<string>('../../../../catalog/demos/*/*.demo.tsx', { query: '?raw', import: 'default' });
const VARIANTS = variantKeyMap('@publikit/ui', PACKAGE_ENTRIES);

function mentions(source: string, key: string): boolean {
  return source.includes(`'${key}'`) || source.includes(`"${key}"`) || source.includes(`\`${key}\``);
}

describe('variant stories', () => {
  it('reads Button variants as a closed set', () => {
    expect([...VARIANTS.Button].sort()).toEqual(
      ['default', 'destructive', 'ghost', 'glow', 'link', 'outline', 'panel', 'secondary', 'toolbar'],
    );
  });

  // A recipe shows one composition. The component's own demo is what has to show every variant.
  const demos = LOADED_DEMOS.filter((item) => item.demo.entry === '@publikit/ui' && item.demo.kind !== 'recipe');

  it.each(demos.map((item) => [item.id, item] as const))('%s mentions every variant it covers', async (_id, item) => {
    const source = await sources[`../../../../catalog/demos/${item.id}.demo.tsx`]();
    const missing = item.demo.covers.flatMap((name) => {
      const keys = VARIANTS[name];
      if (!keys) {
        return [];
      }
      const absent = keys.filter((key) => !mentions(source, key));
      return absent.length > 0 ? [`${name}: ${absent.join(', ')}`] : [];
    });
    expect(missing, 'name each variant in the demo that covers the component').toEqual([]);
  });
});
