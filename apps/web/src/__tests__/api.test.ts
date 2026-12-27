import { describe, expect, it } from 'bun:test';
import { entryFile, extractEntryApi } from '../../../../scripts/catalog/extract';
import { PACKAGE_ENTRIES } from 'publikit-catalog/entries';
import { LOADED_DEMOS } from './demos';

// One TypeScript program over every package: slow to build, so read it once.
const ui = extractEntryApi('@publikit/ui', PACKAGE_ENTRIES);

describe('API tables', () => {
  it('resolves every entry to its source file', () => {
    expect(entryFile('@publikit/ui/chart')).toMatch(/ui\/src\/parts\/chart\/index\.ts$/);
    expect(entryFile('@publikit/views')).toMatch(/views\/src\/index\.ts$/);
  });

  it('reads own props, defaults and descriptions, and groups the inherited ones', () => {
    const content = ui.DialogContent;
    const showOverlay = content.props.find((prop) => prop.name === 'showOverlay');
    expect(showOverlay).toMatchObject({ type: 'boolean', required: false, defaultValue: 'true' });
    expect(showOverlay?.description).toMatch(/backdrop/);
    expect(content.inherited.some((group) => group.from === '@ui-sdk/core' && group.names?.includes('initialFocus'))).toBe(true);
    expect(ui.Button.props.map((prop) => prop.name)).toEqual(expect.arrayContaining(['variant', 'size']));
  });

  it('reads cva defaultVariants as the default of a variant prop', () => {
    const defaultOf = (component: string, prop: string) =>
      ui[component].props.find((item) => item.name === prop)?.defaultValue;
    expect(defaultOf('Button', 'variant')).toBe('"default"');
    expect(defaultOf('Button', 'size')).toBe('"default"');
    expect(defaultOf('Badge', 'size')).toBe('"sm"');
  });

  it('marks required props and puts them first', () => {
    const required = Object.values(ui).flatMap((api) => {
      const firstOptional = api.props.findIndex((prop) => !prop.required);
      return firstOptional === -1 ? [] : api.props.slice(firstOptional).filter((prop) => prop.required);
    });
    expect(required).toEqual([]);
  });

  it('has a table for every ui component a demo covers', () => {
    const covered = LOADED_DEMOS.filter((item) => item.demo.entry === '@publikit/ui').flatMap((item) => item.demo.covers);
    // Constants (SCREAMING_CASE) are covered too, and take no props.
    const components = covered.filter((name) => /^[A-Z][a-z]/.test(name));
    expect(components.filter((name) => !ui[name])).toEqual([]);
  });

  it('lists a component that takes no props, with an empty table', () => {
    const editor = extractEntryApi('@publikit/block-editor', PACKAGE_ENTRIES);
    expect(editor.BlockEditorTitle).toEqual({ props: [], inherited: [] });
  });
});
