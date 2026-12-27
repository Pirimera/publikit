import { describe, expect, it } from 'bun:test';
import { createExampleReader } from '../../../../scripts/catalog/examples';
import { LOADED_DEMOS } from './demos';

describe('standalone source', () => {
  const read = createExampleReader();
  it.each(LOADED_DEMOS)('$id exports every named story without catalog imports', ({ id, demo }) => {
    const rows = read(id);
    expect(rows.map((row) => row.story)).toEqual(demo.stories.map((item) => item.name));
    for (const row of rows) {
      expect(Object.keys(row.files)).not.toContain('env.ts');
      expect(row.dependencies).not.toContain('publikit-catalog');
      expect(row.files['Example.tsx']).toMatch(/export default \w+;/);
      expect(Object.values(row.files).join('\n')).not.toMatch(/usePreviewEnv|defineDemo\(|from ['"]\.\.\//);
    }
  });
  it('ships supporting modules as separate files', () => {
    const [example] = read('recipes/list-detail');
    expect(example.files['Example.tsx']).toContain("from './records'");
    expect(example.files['records.ts']).toContain('RecordItem');
    expect(example.dependencies).toContain('@publikit/views');
  });
});
