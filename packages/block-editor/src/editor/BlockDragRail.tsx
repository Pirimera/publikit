import { useMemo, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import DragHandle from '@tiptap/extension-drag-handle-react';
import { GripVertical, Plus } from 'lucide-react';
import { useEditorI18n } from '../i18n/useEditorI18n';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@publikit/ui';
import {
  createDragHandleGutterVirtualElement,
  dragHandlePlacement,
} from '../lib/dragHandleGutterAnchor';
import { openInsertBlockMenu } from '../lib/openInsertBlockMenu';
import { BlockActionMenu } from './BlockActionMenu';

interface BlockDragRailProps {
  editor: Editor;
}

export function BlockDragRail({ editor }: BlockDragRailProps) {
  const { t, i18n } = useEditorI18n();
  const dir = i18n.dir();
  const hoveredBlockPosRef = useRef<number | null>(null);
  // Stable per direction — DragHandle re-registers its plugin when this object changes.
  const positionConfig = useMemo(
    () => ({ placement: dragHandlePlacement(dir), strategy: 'absolute' as const }),
    [dir],
  );

  return (
    <DragHandle
      editor={editor}
      nested
      className="drag-handle"
      computePositionConfig={positionConfig}
      onNodeChange={({ node, pos }) => {
        hoveredBlockPosRef.current = node ? pos : null;
      }}
      getReferencedVirtualElement={() =>
        createDragHandleGutterVirtualElement(editor, hoveredBlockPosRef.current, dir)
      }
    >
      <div className="drag-handle-rail" contentEditable={false}>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className="drag-handle-add"
                aria-label={t('chrome.insertBlock')}
                draggable={false}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  openInsertBlockMenu(editor, hoveredBlockPosRef.current);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            }
          />
          <TooltipContent side="top">{t('chrome.insertBlock')}</TooltipContent>
        </Tooltip>
        <BlockActionMenu
          editor={editor}
          getBlockPos={() => hoveredBlockPosRef.current}
          trigger={
            <button type="button" className="drag-handle-grip" aria-label={t('chrome.blockMenu.label')}>
              <GripVertical className="h-4 w-4" aria-hidden />
            </button>
          }
        />
      </div>
    </DragHandle>
  );
}
