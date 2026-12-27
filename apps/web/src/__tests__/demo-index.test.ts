import { describe, expect, it } from 'bun:test';
import { buildDemoIndex, summarizeDemo } from '../../../../scripts/catalog/demo-index';
import { LOADED_DEMOS } from './demos';

describe('demo index', () => {
  it('reads the title, description, covers and story names from a defineDemo call', () => {
    const source = [
      "import { defineDemo } from '../../kit';",
      'function Basic() {',
      '  return null;',
      '}',
      'export default defineDemo({',
      "  entry: '@publikit/ui',",
      "  title: 'Dialog',",
      '  description: `A modal window.`,',
      "  covers: ['Dialog', 'DialogTitle'],",
      "  stories: [{ name: 'Basic', render: Basic }, { name: \"Editor's pick\", description: 'x', render: Basic }],",
      '});',
    ].join('\n');
    expect(summarizeDemo(source)).toEqual({
      title: 'Dialog',
      description: 'A modal window.',
      covers: ['Dialog', 'DialogTitle'],
      stories: ['Basic', "Editor's pick"],
    });
    expect(summarizeDemo('export default {};')).toBeUndefined();
  });

  // Search reads the index instead of the demo modules: what it says must be what the modules say.
  it('matches every demo module', () => {
    const fromModules = Object.fromEntries(
      LOADED_DEMOS.map(({ id, demo }) => [
        id,
        { title: demo.title, description: demo.description, covers: [...demo.covers], stories: demo.stories.map((story) => story.name) },
      ]),
    );
    expect(buildDemoIndex()).toEqual(fromModules);
  });
});
