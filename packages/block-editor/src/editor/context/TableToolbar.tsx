import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import {
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Columns3,
  Heading,
  Rows3,
  Trash2,
} from 'lucide-react';
import { Toggle, ToolbarSeparator, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { closestAtSelection } from './closestAtSelection';
import { ContextToolbar, ContextToolbarAction } from './ContextToolbar';

const isInTable = (editor: Editor) => editor.isActive('table');
const findTable = (editor: Editor) => closestAtSelection(editor, '.tableWrapper, table');

/** Whether the table at the selection starts with a header row. */
function hasHeaderRow(editor: Editor): boolean {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    if (node.type.name === 'table') return node.firstChild?.firstChild?.type.name === 'tableHeader';
  }
  return false;
}

/** Row, column and header controls while the caret is in a table. */
export function TableToolbar({ editor }: { editor: Editor }) {
  const { t, i18n } = useEditorI18n();
  const rtl = i18n.dir() === 'rtl';
  const headerRow = useEditorState({
    editor,
    selector: ({ editor: ed }) => Boolean(ed && !ed.isDestroyed && hasHeaderRow(ed)),
  });
  const chain = () => editor.chain().focus();

  return (
    <ContextToolbar
      editor={editor}
      pluginKey="tableToolbar"
      label={t('chrome.table.label')}
      isActive={isInTable}
      findAnchor={findTable}
      placement="bottom"
    >
      <ContextToolbarAction
        icon={ArrowUpToLine}
        label={t('chrome.table.addRowBefore')}
        onAction={() => chain().addRowBefore().run()}
      />
      <ContextToolbarAction
        icon={ArrowDownToLine}
        label={t('chrome.table.addRowAfter')}
        onAction={() => chain().addRowAfter().run()}
      />
      <ContextToolbarAction
        icon={rtl ? ArrowRightToLine : ArrowLeftToLine}
        label={t('chrome.table.addColumnBefore')}
        onAction={() => chain().addColumnBefore().run()}
      />
      <ContextToolbarAction
        icon={rtl ? ArrowLeftToLine : ArrowRightToLine}
        label={t('chrome.table.addColumnAfter')}
        onAction={() => chain().addColumnAfter().run()}
      />
      <ToolbarSeparator />
      <Tooltip>
        <TooltipTrigger
          render={
            <Toggle
              size="sm"
              className="text-muted-foreground data-[pressed]:bg-accent data-[pressed]:text-accent-foreground"
              pressed={headerRow}
              onPressedChange={() => chain().toggleHeaderRow().run()}
            >
              <Heading aria-hidden />
            </Toggle>
          }
        />
        <TooltipContent>{t('chrome.table.toggleHeaderRow')}</TooltipContent>
      </Tooltip>
      <ToolbarSeparator />
      <ContextToolbarAction
        icon={Rows3}
        label={t('chrome.table.deleteRow')}
        onAction={() => chain().deleteRow().run()}
        destructive
      />
      <ContextToolbarAction
        icon={Columns3}
        label={t('chrome.table.deleteColumn')}
        onAction={() => chain().deleteColumn().run()}
        destructive
      />
      <ContextToolbarAction
        icon={Trash2}
        label={t('chrome.table.deleteTable')}
        onAction={() => chain().deleteTable().run()}
        destructive
      />
    </ContextToolbar>
  );
}
