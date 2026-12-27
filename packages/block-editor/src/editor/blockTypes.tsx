import type { Editor } from '@tiptap/core';
import {
  CheckSquare,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { selectBlock } from '../lib/blockOperations';

export type BlockTypeId =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'blockquote'
  | 'codeBlock';

export interface BlockTypeOption {
  id: BlockTypeId;
  /** Reuses the slash-menu title (`chrome.slash.items.*.title`). */
  labelKey: string;
  icon: LucideIcon;
}

export const BLOCK_TYPE_OPTIONS: readonly BlockTypeOption[] = [
  { id: 'paragraph', labelKey: 'chrome.slash.items.text.title', icon: Type },
  { id: 'heading1', labelKey: 'chrome.slash.items.heading1.title', icon: Heading1 },
  { id: 'heading2', labelKey: 'chrome.slash.items.heading2.title', icon: Heading2 },
  { id: 'heading3', labelKey: 'chrome.slash.items.heading3.title', icon: Heading3 },
  { id: 'bulletList', labelKey: 'chrome.slash.items.bulletList.title', icon: List },
  { id: 'orderedList', labelKey: 'chrome.slash.items.numberedList.title', icon: ListOrdered },
  { id: 'taskList', labelKey: 'chrome.slash.items.toDoList.title', icon: CheckSquare },
  { id: 'blockquote', labelKey: 'chrome.slash.items.quote.title', icon: Quote },
  { id: 'codeBlock', labelKey: 'chrome.slash.items.codeBlock.title', icon: Code },
];

/** The block type at the selection, innermost wrapper first (a quoted list reads as a list). */
export function activeBlockType(editor: Editor): BlockTypeId | null {
  if (editor.isActive('codeBlock')) return 'codeBlock';
  if (editor.isActive('taskList')) return 'taskList';
  if (editor.isActive('bulletList')) return 'bulletList';
  if (editor.isActive('orderedList')) return 'orderedList';
  if (editor.isActive('blockquote')) return 'blockquote';
  for (const level of [1, 2, 3] as const) {
    if (editor.isActive('heading', { level })) return `heading${level}`;
  }
  if (editor.isActive('paragraph')) return 'paragraph';
  return null;
}

/**
 * Turn the selected blocks into `type`: unwrap to plain paragraphs, then apply it. Choosing the
 * current type is a no-op, so the list toggles never unwrap.
 */
export function setBlockType(editor: Editor, type: BlockTypeId, blockPos?: number): boolean {
  if (blockPos != null && !selectBlock(editor, blockPos)) return false;
  if (activeBlockType(editor) === type) return true;
  const chain = editor.chain().focus().clearNodes();
  switch (type) {
    case 'paragraph':
      return chain.setParagraph().run();
    case 'heading1':
      return chain.setHeading({ level: 1 }).run();
    case 'heading2':
      return chain.setHeading({ level: 2 }).run();
    case 'heading3':
      return chain.setHeading({ level: 3 }).run();
    case 'bulletList':
      return chain.toggleBulletList().run();
    case 'orderedList':
      return chain.toggleOrderedList().run();
    case 'taskList':
      return chain.toggleTaskList().run();
    case 'blockquote':
      return chain.toggleBlockquote().run();
    case 'codeBlock':
      return chain.setCodeBlock().run();
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
}
