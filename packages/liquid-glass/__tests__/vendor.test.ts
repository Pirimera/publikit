import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'bun:test';

// bilalgursen/liquid-glass v4.0.5, 2107a389cc0afecacc98e94c3ebb935123eea4d9.
// Take these digests from the upstream checkout, never from the local copy.
const files = {
  'dom-snapshot.ts': 'a9d00276d5080f2565e9c35f3ebd2b1f457df642fc4b8c120b45f7953476807a',
  'engine.ts': 'be9cc882649371717ba430a4cc2f82d81e7bfd633382be2483e9f7180d541ea5',
  'glass-adapt.ts': '5aa75231396e131ece8e565b25dc4db3a5c2c50a58abfa182795c1b4d48517c3',
  'glass-layer.tsx': '945412c1742536800c93055a272a143d1cfb2ba0d2a29c7139133ecc9795924f',
  'glass-surface.tsx': '42f5d19f47fca7072c5a8fb3f1ae89a888f51178609a18ca018256538b058ae6',
  LICENSE: 'd2efc5797d974d50e4a7e6270bd6564be163ce3406d58398c5ddbc886e08d669',
};

const vendor = join(import.meta.dir, '../src/vendor');

it('keeps the vendor inventory explicit', () => {
  expect(readdirSync(vendor).sort()).toEqual(Object.keys(files).sort());
});

for (const [name, digest] of Object.entries(files)) {
  it(`matches upstream ${name}`, () => {
    const source = readFileSync(join(vendor, name), 'utf8');
    // Git may check the extensionless licence out with Windows line endings.
    const content = name === 'LICENSE' ? source.replaceAll('\r\n', '\n') : source;
    expect(createHash('sha256').update(content).digest('hex')).toBe(digest);
  });
}
