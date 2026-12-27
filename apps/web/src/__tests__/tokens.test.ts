import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'bun:test';

const styles = path.resolve(import.meta.dirname, '../../../../packages/ui/src/styles');
const theme = readFileSync(path.join(styles, 'theme.css'), 'utf8');
const palette = readFileSync(path.join(styles, 'palette.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = [...theme.matchAll(/hsl\(var\((--[\w-]+)\)\)/g)].map((match) => match[1]);

describe('Publikit theme contract', () => {
  it('exposes the semantic colours and shared radius used by UI', () => {
    expect(tokens).toEqual(expect.arrayContaining(['--primary', '--primary-foreground', '--ring', '--background', '--foreground']));
    expect(palette).toMatch(/:root\s*\{[^}]*--radius:\s*[\d.]+rem;/);
  });

  it.each([':root', '.dark'])('provides HSL components for every colour in %s', (selector) => {
    const block = palette.split(selector)[1]?.split('}')[0] ?? '';
    const values = new Map([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
    for (const name of tokens) {
      expect(values.get(name), name).toMatch(/^[\d.]+\s+[\d.]+%\s+[\d.]+%$/);
    }
  });
});
