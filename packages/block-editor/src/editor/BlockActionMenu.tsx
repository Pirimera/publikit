import { useState, type ReactElement } from 'react';
import type { Editor } from '@tiptap/core';
import { ArrowDown, ArrowUp, Copy, MessageSquareWarning, Repeat2, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@publikit/ui';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { deleteBlock, duplicateBlock, moveBlock, selectBlock } from '../lib/blockOperations';
import { BLOCK_TYPE_OPTIONS, activeBlockType, setBlockType, type BlockTypeId } from './blockTypes';
import { CALLOUT_TYPES, isCalloutType } from './extensions/CalloutExtension';

/** Blocks "Turn into" can rewrite; pack nodes and atoms keep their own shape. */
const CONVERTIBLE_TYPES = new Set([
  'paragraph',
  'heading',
  'bulletList',
  'orderedList',
  'taskList',
  'listItem',
  'taskItem',
  'blockquote',
  'codeBlock',
]);

export interface BlockActionMenuProps {
  editor: Editor;
  /** Start of the block the menu acts on, read when the menu opens. */
  getBlockPos: () => number | null;
  /** The trigger, usually the drag grip. */
  trigger: ReactElement;
}

interface MenuTarget {
  pos: number;
  typeName: string;
  calloutType: string | null;
  blockType: BlockTypeId | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

/** Reads the block at `pos`; a convertible block also takes the selection, so "Turn into" targets it. */
function readTarget(editor: Editor, pos: number | null): MenuTarget | null {
  if (pos == null) return null;
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return null;
  const $pos = editor.state.doc.resolve(pos);
  const index = $pos.index();
  const convertible = CONVERTIBLE_TYPES.has(node.type.name) && selectBlock(editor, pos);
  return {
    pos,
    typeName: node.type.name,
    calloutType: node.type.name === 'callout' ? String(node.attrs.type) : null,
    blockType: convertible ? activeBlockType(editor) : null,
    canMoveUp: index > 0,
    canMoveDown: index < $pos.parent.childCount - 1,
  };
}

/** Block options behind the drag grip: turn into, callout tone, duplicate, move, delete. */
export function BlockActionMenu({ editor, getBlockPos, trigger }: BlockActionMenuProps) {
  const { t } = useEditorI18n();
  const [target, setTarget] = useState<MenuTarget | null>(null);

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTarget(readTarget(editor, getBlockPos()));
      editor.commands.lockDragHandle();
    } else {
      editor.commands.unlockDragHandle();
    }
  };

  const convertible = target ? CONVERTIBLE_TYPES.has(target.typeName) : false;

  return (
    <DropdownMenu modal={false} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align="start" side="bottom" className="w-56">
        {target ? (
          <>
            {convertible ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Repeat2 aria-hidden />
                  {t('chrome.toolbar.turnInto')}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-48">
                  <DropdownMenuRadioGroup
                    value={target.blockType ?? ''}
                    onValueChange={(value) => setBlockType(editor, value as BlockTypeId, target.pos)}
                  >
                    {BLOCK_TYPE_OPTIONS.map((option) => (
                      <DropdownMenuRadioItem key={option.id} value={option.id}>
                        <option.icon aria-hidden />
                        {t(option.labelKey)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            {target.calloutType != null ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <MessageSquareWarning aria-hidden />
                  {t('chrome.blockMenu.calloutType')}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-44">
                  <DropdownMenuRadioGroup
                    value={target.calloutType}
                    onValueChange={(value) => {
                      if (!isCalloutType(value)) return;
                      const node = editor.state.doc.nodeAt(target.pos);
                      if (!node) return;
                      editor.view.dispatch(
                        editor.state.tr.setNodeMarkup(target.pos, undefined, { ...node.attrs, type: value }),
                      );
                    }}
                  >
                    {CALLOUT_TYPES.map((type) => (
                      <DropdownMenuRadioItem key={type} value={type}>
                        {t(`chrome.callout.types.${type}`)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            {convertible || target.calloutType != null ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem onSelect={() => duplicateBlock(editor, target.pos)}>
              <Copy aria-hidden />
              {t('chrome.blockMenu.duplicate')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!target.canMoveUp}
              shortcut="mod+shift+arrowup"
              onSelect={() => moveBlock(editor, target.pos, 'up')}
            >
              <ArrowUp aria-hidden />
              {t('chrome.blockMenu.moveUp')}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!target.canMoveDown}
              shortcut="mod+shift+arrowdown"
              onSelect={() => moveBlock(editor, target.pos, 'down')}
            >
              <ArrowDown aria-hidden />
              {t('chrome.blockMenu.moveDown')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => deleteBlock(editor, target.pos)}>
              <Trash2 aria-hidden />
              {t('chrome.blockMenu.delete')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
