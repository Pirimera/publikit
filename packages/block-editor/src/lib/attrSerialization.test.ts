import { generateHTML, generateJSON, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { expect, it } from 'bun:test';
import { withDataAttributeSerialization } from './attrSerialization';

it('reads and re-exports attributes in previously saved HTML', () => {
  const cue = Node.create({
    name: 'cue',
    group: 'block',
    atom: true,
    addAttributes: () =>
      withDataAttributeSerialization({
        cueType: { default: 'camera' },
        priority: { default: 'normal' },
      }),
    parseHTML: () => [{ tag: 'div[data-type="live-cue"]' }],
    renderHTML: ({ HTMLAttributes }) => ['div', { 'data-type': 'live-cue', ...HTMLAttributes }],
  });
  const extensions = [StarterKit, cue];
  const saved = '<div data-type="live-cue" data-pho-cue-type="audio" data-pho-priority="critical"></div>';
  const doc = generateJSON(saved, extensions);
  expect(doc.content?.[0]).toMatchObject({ type: 'cue', attrs: { cueType: 'audio', priority: 'critical' } });
  const html = generateHTML(doc, extensions);
  expect(html).toContain('data-pho-cue-type="audio"');
  expect(html).toContain('data-pho-priority="critical"');
});
