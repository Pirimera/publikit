import { describe, expect, it } from 'bun:test';
import {
  CORE_SLASH_CATEGORIES,
  categoryText,
  commandText,
  filterSlashCommands,
  type CommandItem,
} from './slashCommandItems';

const item: CommandItem = {
  title: 'Heading 1',
  description: 'Large section heading',
  titleKey: 'chrome.slash.items.heading1.title',
  descriptionKey: 'chrome.slash.items.heading1.description',
  icon: null,
  category: 'basic',
  keywords: ['h1'],
  command: () => undefined,
};

const tr: Record<string, string> = {
  'chrome.slash.items.heading1.title': 'Başlık 1',
  'chrome.slash.items.heading1.description': 'Büyük bölüm başlığı',
  'chrome.slash.categories.basic': 'Temel',
};
const translate = (key: string) => tr[key] ?? key;

describe('commandText', () => {
  it('uses the translation when the host has one', () => {
    expect(commandText(item, translate)).toEqual({ title: 'Başlık 1', description: 'Büyük bölüm başlığı' });
  });

  it('falls back to the built-in text without a translator or entry', () => {
    expect(commandText(item)).toEqual({ title: 'Heading 1', description: 'Large section heading' });
    expect(commandText(item, (key) => key)).toEqual({ title: 'Heading 1', description: 'Large section heading' });
  });
});

describe('categoryText', () => {
  it('translates a category and falls back to its built-in label', () => {
    const [basic, lists] = CORE_SLASH_CATEGORIES;
    expect(categoryText(basic, translate)).toBe('Temel');
    expect(categoryText(lists, translate)).toBe('Lists');
  });
});

describe('filterSlashCommands', () => {
  const picker: CommandItem = { ...item, title: 'Image', requiresMediaPicker: true };
  const upload: CommandItem = { ...item, title: 'Upload image', requiresImageUpload: true };
  const items = [item, picker, upload];

  it('hides items whose host capability is missing', () => {
    const titles = (mediaPickerAvailable: boolean, imageUploadAvailable: boolean) =>
      filterSlashCommands(items, { mediaPickerAvailable, imageUploadAvailable }).map((i) => i.title);
    expect(titles(false, false)).toEqual(['Heading 1']);
    expect(titles(true, false)).toEqual(['Heading 1', 'Image']);
    expect(titles(false, true)).toEqual(['Heading 1', 'Upload image']);
  });
});
