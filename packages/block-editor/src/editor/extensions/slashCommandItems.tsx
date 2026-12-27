import { type Editor, type Range } from '@tiptap/core';
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Minus,
  AlertCircle,
  Image,
  ImageUp,
  Link,
  ChevronRight,
  Library,
  LayoutGrid,
  Table,
} from 'lucide-react';
import type { EditorSlashCategory } from '../../types/extension-pack';

/** A slash-menu group id: a core one (`CORE_SLASH_CATEGORIES`) or one a pack declares. */
export type CommandCategory = string;

export interface CommandItem {
  /** Built-in text; shown when the host has no translation for `titleKey`. Also the item's stable id. */
  title: string;
  description: string;
  /**
   * Host i18n keys for the menu text, resolved through the editor's translator.
   * Pack items may use another namespace (`content:packs.slash.seo.title`).
   */
  titleKey?: string;
  descriptionKey?: string;
  icon: React.ReactNode;
  category: CommandCategory;
  keywords?: string[];
  /** Markdown shortcut that inserts the same block, shown as a hint (`#`, `-`, `>`). */
  markdownHint?: string;
  /** Hide unless the host provides a media picker (`components.MediaPicker`). */
  requiresMediaPicker?: boolean;
  /** Hide unless the host stores uploaded images (`services.assets`). */
  requiresImageUpload?: boolean;
  command: (props: { editor: Editor; range: Range }) => void;
}

/** Translator handed to the slash menu; returns the key itself when it has no entry. */
export type SlashTranslate = (key: string) => string;

function translated(key: string | undefined, fallback: string, translate?: SlashTranslate): string {
  if (!key || !translate) return fallback;
  const value = translate(key);
  return value && value !== key ? value : fallback;
}

/** Menu text for an item in the editor's language, falling back to its built-in text. */
export function commandText(
  item: CommandItem,
  translate?: SlashTranslate,
): { title: string; description: string } {
  return {
    title: translated(item.titleKey, item.title, translate),
    description: translated(item.descriptionKey, item.description, translate),
  };
}

/** Group label in the editor's language, falling back to the category's built-in label. */
export function categoryText(category: EditorSlashCategory, translate?: SlashTranslate): string {
  return translated(category.labelKey, category.label, translate);
}

export const CORE_SLASH_CATEGORIES: readonly EditorSlashCategory[] = [
  { id: 'basic', labelKey: 'chrome.slash.categories.basic', label: 'Basic', icon: <Type className="h-3.5 w-3.5" /> },
  { id: 'lists', labelKey: 'chrome.slash.categories.lists', label: 'Lists', icon: <List className="h-3.5 w-3.5" /> },
  { id: 'media', labelKey: 'chrome.slash.categories.media', label: 'Media', icon: <Image className="h-3.5 w-3.5" /> },
  {
    id: 'advanced',
    labelKey: 'chrome.slash.categories.advanced',
    label: 'Advanced',
    icon: <LayoutGrid className="h-3.5 w-3.5" />,
  },
];

export interface SlashCommandAvailability {
  mediaPickerAvailable: boolean;
  imageUploadAvailable: boolean;
}

/** Drop items whose host capability is missing (no media picker, no image storage). */
export function filterSlashCommands(
  items: readonly CommandItem[],
  { mediaPickerAvailable, imageUploadAvailable }: SlashCommandAvailability,
): CommandItem[] {
  return items.filter(
    (item) =>
      !(item.requiresMediaPicker && !mediaPickerAvailable) &&
      !(item.requiresImageUpload && !imageUploadAvailable),
  );
}

export const coreSlashCommands: CommandItem[] = [
  {
    title: 'Text',
    description: 'Just start writing with plain text',
    titleKey: 'chrome.slash.items.text.title',
    descriptionKey: 'chrome.slash.items.text.description',
    icon: <Type className="h-4 w-4" />,
    category: 'basic',
    keywords: ['paragraph', 'plain'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setParagraph().run();
    },
  },
  {
    title: 'Heading 1',
    description: 'Large section heading',
    titleKey: 'chrome.slash.items.heading1.title',
    descriptionKey: 'chrome.slash.items.heading1.description',
    icon: <Heading1 className="h-4 w-4" />,
    category: 'basic',
    keywords: ['h1', 'title', 'large'],
    markdownHint: '#',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run();
    },
  },
  {
    title: 'Heading 2',
    description: 'Medium section heading',
    titleKey: 'chrome.slash.items.heading2.title',
    descriptionKey: 'chrome.slash.items.heading2.description',
    icon: <Heading2 className="h-4 w-4" />,
    category: 'basic',
    keywords: ['h2', 'subtitle'],
    markdownHint: '##',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run();
    },
  },
  {
    title: 'Heading 3',
    description: 'Small section heading',
    titleKey: 'chrome.slash.items.heading3.title',
    descriptionKey: 'chrome.slash.items.heading3.description',
    icon: <Heading3 className="h-4 w-4" />,
    category: 'basic',
    keywords: ['h3', 'small heading'],
    markdownHint: '###',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run();
    },
  },
  {
    title: 'Quote',
    description: 'Capture a quote',
    titleKey: 'chrome.slash.items.quote.title',
    descriptionKey: 'chrome.slash.items.quote.description',
    icon: <Quote className="h-4 w-4" />,
    category: 'basic',
    keywords: ['blockquote', 'citation'],
    markdownHint: '>',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    title: 'Divider',
    description: 'Visually divide blocks',
    titleKey: 'chrome.slash.items.divider.title',
    descriptionKey: 'chrome.slash.items.divider.description',
    icon: <Minus className="h-4 w-4" />,
    category: 'basic',
    keywords: ['hr', 'line', 'separator'],
    markdownHint: '---',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
  {
    title: 'Bullet List',
    description: 'Create a simple bulleted list',
    titleKey: 'chrome.slash.items.bulletList.title',
    descriptionKey: 'chrome.slash.items.bulletList.description',
    icon: <List className="h-4 w-4" />,
    category: 'lists',
    keywords: ['unordered', 'ul'],
    markdownHint: '-',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: 'Numbered List',
    description: 'Create a numbered list',
    titleKey: 'chrome.slash.items.numberedList.title',
    descriptionKey: 'chrome.slash.items.numberedList.description',
    icon: <ListOrdered className="h-4 w-4" />,
    category: 'lists',
    keywords: ['ordered', 'ol'],
    markdownHint: '1.',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: 'To-do List',
    description: 'Track tasks with a to-do list',
    titleKey: 'chrome.slash.items.toDoList.title',
    descriptionKey: 'chrome.slash.items.toDoList.description',
    icon: <CheckSquare className="h-4 w-4" />,
    category: 'lists',
    keywords: ['task', 'checkbox', 'checklist'],
    markdownHint: '[]',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleTaskList().run();
    },
  },
  {
    title: 'Image',
    description: 'Insert an image from media library',
    titleKey: 'chrome.slash.items.image.title',
    descriptionKey: 'chrome.slash.items.image.description',
    requiresMediaPicker: true,
    icon: <Image className="h-4 w-4" />,
    category: 'media',
    keywords: ['photo', 'picture', 'upload'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      editor.commands.openMediaPicker('image');
    },
  },
  {
    title: 'Upload image',
    description: 'Upload an image from your device',
    titleKey: 'chrome.slash.items.uploadImage.title',
    descriptionKey: 'chrome.slash.items.uploadImage.description',
    requiresImageUpload: true,
    icon: <ImageUp className="h-4 w-4" />,
    category: 'media',
    keywords: ['photo', 'picture', 'upload', 'file'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      editor.commands.openImageUpload();
    },
  },
  {
    title: 'Media Library',
    description: 'Browse all media assets',
    titleKey: 'chrome.slash.items.mediaLibrary.title',
    descriptionKey: 'chrome.slash.items.mediaLibrary.description',
    requiresMediaPicker: true,
    icon: <Library className="h-4 w-4" />,
    category: 'media',
    keywords: ['library', 'browse', 'assets', 'files'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      editor.commands.openMediaPicker('all');
    },
  },
  {
    title: 'Embed',
    description: 'Embed external content',
    titleKey: 'chrome.slash.items.embed.title',
    descriptionKey: 'chrome.slash.items.embed.description',
    icon: <Link className="h-4 w-4" />,
    category: 'media',
    keywords: ['link', 'url', 'youtube'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      editor.commands.requestEmbedUrl();
    },
  },
  {
    title: 'Code Block',
    description: 'Capture a code snippet',
    titleKey: 'chrome.slash.items.codeBlock.title',
    descriptionKey: 'chrome.slash.items.codeBlock.description',
    icon: <Code className="h-4 w-4" />,
    category: 'advanced',
    keywords: ['syntax', 'programming', 'pre'],
    markdownHint: '```',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  {
    title: 'Table',
    description: 'Organize content in rows and columns',
    titleKey: 'chrome.slash.items.table.title',
    descriptionKey: 'chrome.slash.items.table.description',
    icon: <Table className="h-4 w-4" />,
    category: 'advanced',
    keywords: ['grid', 'rows', 'columns', 'spreadsheet'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
    },
  },
  {
    title: 'Callout',
    description: 'Make writing stand out',
    titleKey: 'chrome.slash.items.callout.title',
    descriptionKey: 'chrome.slash.items.callout.description',
    icon: <AlertCircle className="h-4 w-4" />,
    category: 'advanced',
    keywords: ['note', 'warning', 'info', 'alert'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCallout({ type: 'info' }).run();
    },
  },
  {
    title: 'Toggle',
    description: 'Toggle can hide and show content',
    titleKey: 'chrome.slash.items.toggle.title',
    descriptionKey: 'chrome.slash.items.toggle.description',
    icon: <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />,
    category: 'advanced',
    keywords: ['collapse', 'expand', 'accordion', 'details'],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setDetails().run();
    },
  },
];
