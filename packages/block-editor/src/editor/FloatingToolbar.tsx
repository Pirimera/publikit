import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code,
  Highlighter,
  Italic,
  Link,
  Strikethrough,
  Underline,
  type LucideIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Toggle,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
  createToolbarController,
} from '@publikit/ui';
import { useEditorI18n } from '../i18n/useEditorI18n';
import { useEditorFeature } from '../host/BlockEditorRootContext';
import { useBlockEditorAi } from '../ai/BlockEditorAiContext';
import { sanitizeEditorUrl } from '../lib/safeUrl';
import { replaceTextPreservingMarks } from '../lib/replaceTextPreservingMarks';
import { BlockEditorAiTextActionsMenu } from '../ai/ui/BlockEditorAiTextActionsMenu';
import { TextInputDialog } from './dialogs/TextInputDialog';
import type { BlockEditorAiTextActionMode } from '../ai/aiTextActions';
import { BLOCK_TYPE_OPTIONS, activeBlockType, setBlockType, type BlockTypeId } from './blockTypes';
import { TEXT_ALIGNMENTS, type TextAlignment } from './buildEditorExtensions';

const BUBBLE_OPTIONS = { placement: 'top', strategy: 'fixed', offset: 8, flip: true, shift: true } as const;

interface FloatingToolbarProps {
  editor: Editor;
}

type MarkName = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'highlight';

interface MarkTool {
  mark: MarkName;
  icon: LucideIcon;
  labelKey: string;
  /** TipTap's default binding for the mark, shown in the tooltip. */
  shortcut: string;
  toggle: (editor: Editor) => boolean;
}

const MARK_TOOLS: readonly MarkTool[] = [
  { mark: 'bold', icon: Bold, labelKey: 'chrome.toolbar.bold', shortcut: 'mod+b', toggle: (e) => e.chain().focus().toggleBold().run() },
  { mark: 'italic', icon: Italic, labelKey: 'chrome.toolbar.italic', shortcut: 'mod+i', toggle: (e) => e.chain().focus().toggleItalic().run() },
  { mark: 'underline', icon: Underline, labelKey: 'chrome.toolbar.underline', shortcut: 'mod+u', toggle: (e) => e.chain().focus().toggleUnderline().run() },
  { mark: 'strike', icon: Strikethrough, labelKey: 'chrome.toolbar.strikethrough', shortcut: 'mod+shift+s', toggle: (e) => e.chain().focus().toggleStrike().run() },
  { mark: 'code', icon: Code, labelKey: 'chrome.toolbar.code', shortcut: 'mod+e', toggle: (e) => e.chain().focus().toggleCode().run() },
  { mark: 'highlight', icon: Highlighter, labelKey: 'chrome.toolbar.highlight', shortcut: 'mod+shift+h', toggle: (e) => e.chain().focus().toggleHighlight().run() },
];

/** Physical icon for a logical alignment: `start` points left in LTR, right in RTL. */
function AlignIcon({ align, rtl }: { align: TextAlignment; rtl: boolean }) {
  switch (align) {
    case 'start':
      return rtl ? <AlignRight aria-hidden /> : <AlignLeft aria-hidden />;
    case 'center':
      return <AlignCenter aria-hidden />;
    case 'end':
      return rtl ? <AlignLeft aria-hidden /> : <AlignRight aria-hidden />;
    default: {
      const exhaustive: never = align;
      return exhaustive;
    }
  }
}

function activeAlignment(editor: Editor): TextAlignment | null {
  if (!editor.isActive('paragraph') && !editor.isActive('heading')) return null;
  return TEXT_ALIGNMENTS.find((align) => align !== 'start' && editor.isActive({ textAlign: align })) ?? 'start';
}

const EMPTY_STATE = {
  marks: {} as Partial<Record<MarkName, boolean>>,
  link: false,
  blockType: null as BlockTypeId | null,
  align: null as TextAlignment | null,
};

/** Alt+F10 is the common "focus the editor toolbar" key (Docs, Word, TinyMCE). */
function useToolbarFocusKey(editor: Editor, focusToolbar: () => void) {
  useEffect(() => {
    if (editor.isDestroyed) return;
    const key = new PluginKey('floatingToolbarFocus');
    editor.registerPlugin(
      new Plugin({
        key,
        props: {
          handleKeyDown: (view, event) => {
            if (!event.altKey || event.key !== 'F10' || view.state.selection.empty) return false;
            focusToolbar();
            return true;
          },
        },
      }),
    );
    return () => {
      if (!editor.isDestroyed) editor.unregisterPlugin(key);
    };
  }, [editor, focusToolbar]);
}

export function FloatingToolbar({ editor }: FloatingToolbarProps) {
  const { t, i18n } = useEditorI18n();
  const rtl = i18n.dir() === 'rtl';
  const openMenusRef = useRef(0);
  const selectionSnapshotRef = useRef<{ from: number; to: number; text: string } | null>(null);
  const [toolbarController] = useState(createToolbarController);
  const enableHighlight = useEditorFeature('enableHighlight');
  const { fetchTextAction, fetchSummarize, openTextPreview, isPending, aiTextEnabled } =
    useBlockEditorAi();
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);

  const state = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed || ed.isDestroyed || !ed.view) return EMPTY_STATE;
      return {
        marks: Object.fromEntries(MARK_TOOLS.map(({ mark }) => [mark, ed.isActive(mark)])),
        link: ed.isActive('link'),
        blockType: activeBlockType(ed),
        align: activeAlignment(ed),
      };
    },
  });

  useToolbarFocusKey(
    editor,
    useCallback(() => toolbarController.focus(), [toolbarController]),
  );

  const snapshotSelection = useCallback(() => {
    const { from, to } = editor.state.selection;
    selectionSnapshotRef.current = {
      from,
      to,
      text: editor.state.doc.textBetween(from, to, ' '),
    };
  }, [editor]);

  // A menu's popup leaves the bubble; keep the toolbar shown while any is open.
  const trackMenu = useCallback((open: boolean) => {
    openMenusRef.current = Math.max(0, openMenusRef.current + (open ? 1 : -1));
  }, []);

  const handleAiMenuOpenChange = useCallback(
    (open: boolean) => {
      trackMenu(open);
      if (open) {
        snapshotSelection();
      } else {
        selectionSnapshotRef.current = null;
      }
    },
    [snapshotSelection, trackMenu],
  );

  const resolveSelection = useCallback(() => {
    const snap = selectionSnapshotRef.current;
    if (snap) {
      return snap;
    }
    const { from, to } = editor.state.selection;
    return {
      from,
      to,
      text: editor.state.doc.textBetween(from, to, ' '),
    };
  }, [editor]);

  const handleTextAction = useCallback(
    async (mode: BlockEditorAiTextActionMode, targetLocale?: string) => {
      const { from, to, text: selectedText } = resolveSelection();
      const result = await fetchTextAction(mode, selectedText, { targetLocale });
      if (!result) {
        return;
      }

      openTextPreview({
        mode,
        original: selectedText.trim(),
        proposed: result.output,
        durationMs: result.durationMs,
        inferenceMs: result.inferenceMs,
        source: result.source,
        onAccept: () => {
          replaceTextPreservingMarks(editor, from, to, result.output);
        },
      });
    },
    [editor, fetchTextAction, openTextPreview, resolveSelection],
  );

  const handleSummarize = useCallback(async () => {
    const { to, text: selectedText } = resolveSelection();
    const summary = await fetchSummarize(selectedText);
    if (!summary) {
      return;
    }

    openTextPreview({
      mode: 'summarize',
      original: selectedText.trim(),
      proposed: summary.output,
      durationMs: summary.durationMs,
      inferenceMs: summary.inferenceMs,
      source: summary.source,
      onAccept: () => {
        editor.chain().focus().insertContentAt(to, `\n\n${summary.output}`).run();
      },
    });
  }, [editor, fetchSummarize, openTextPreview, resolveSelection]);

  // BubbleMenu re-dispatches its options whenever `shouldShow` changes identity; keep it stable.
  const shouldShow = useCallback(({ editor: ed, state: editorState }: { editor: Editor; state: EditorState }) => {
    if (openMenusRef.current > 0) return true;
    if (ed.isActive('image')) return false;
    const { empty, from, to } = editorState.selection;
    return !empty && from !== to;
  }, []);

  const returnToText = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    editor.view.focus();
  };

  const previousLinkUrl = editor.getAttributes('link').href as string | undefined;
  const markTools = MARK_TOOLS.filter(({ mark }) => mark !== 'highlight' || enableHighlight);
  const blockType = BLOCK_TYPE_OPTIONS.find((option) => option.id === state.blockType);

  return (
    <>
      <BubbleMenu
        editor={editor}
        options={BUBBLE_OPTIONS}
        shouldShow={shouldShow}
      >
        <Toolbar
          controller={toolbarController}
          aria-label={t('chrome.toolbar.label')}
          className="rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
          onMouseDownCapture={(event) => event.preventDefault()}
          onKeyDown={returnToText}
        >
          <DropdownMenu modal={false} onOpenChange={trackMenu}>
            <DropdownMenuTrigger
              render={
                <ToolbarButton aria-label={t('chrome.toolbar.turnInto')} className="gap-1 px-2 text-foreground">
                  {blockType ? <blockType.icon aria-hidden /> : null}
                  <span className="max-w-24 truncate text-xs font-medium">
                    {blockType ? t(blockType.labelKey) : t('chrome.toolbar.turnInto')}
                  </span>
                  <ChevronDown aria-hidden className="size-3" />
                </ToolbarButton>
              }
            />
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuRadioGroup
                value={state.blockType ?? ''}
                onValueChange={(value) => setBlockType(editor, value as BlockTypeId)}
              >
                {BLOCK_TYPE_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option.id} value={option.id}>
                    <option.icon aria-hidden />
                    {t(option.labelKey)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {state.align ? (
            <DropdownMenu modal={false} onOpenChange={trackMenu}>
              <DropdownMenuTrigger
                render={
                  <ToolbarButton aria-label={t('chrome.toolbar.align.label')}>
                    <AlignIcon align={state.align} rtl={rtl} />
                  </ToolbarButton>
                }
              />
              <DropdownMenuContent align="start" className="w-40">
                <DropdownMenuRadioGroup
                  value={state.align}
                  onValueChange={(value) => {
                    const align = TEXT_ALIGNMENTS.find((option) => option === value);
                    if (!align) return;
                    const chain = editor.chain().focus();
                    (align === 'start' ? chain.unsetTextAlign() : chain.setTextAlign(align)).run();
                  }}
                >
                  {TEXT_ALIGNMENTS.map((align) => (
                    <DropdownMenuRadioItem key={align} value={align}>
                      <AlignIcon align={align} rtl={rtl} />
                      {t(`chrome.toolbar.align.${align}`)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          <ToolbarSeparator />

          {markTools.map((tool) => (
            <Tooltip key={tool.mark} shortcut={tool.shortcut}>
              <TooltipTrigger
                render={
                  <Toggle
                    size="sm"
                    className="text-muted-foreground data-[pressed]:bg-accent data-[pressed]:text-accent-foreground"
                    pressed={Boolean(state.marks[tool.mark])}
                    onPressedChange={() => tool.toggle(editor)}
                  >
                    <tool.icon aria-hidden />
                  </Toggle>
                }
              />
              <TooltipContent>
                {t(tool.labelKey)}
                <TooltipShortcut />
              </TooltipContent>
            </Tooltip>
          ))}

          <Tooltip>
            <TooltipTrigger
              render={
                <Toggle
                  size="sm"
                  className="text-muted-foreground data-[pressed]:bg-accent data-[pressed]:text-accent-foreground"
                  pressed={state.link}
                  onPressedChange={() => setLinkDialogOpen(true)}
                >
                  <Link aria-hidden />
                </Toggle>
              }
            />
            <TooltipContent>{t('chrome.toolbar.link')}</TooltipContent>
          </Tooltip>

          {aiTextEnabled && (
            <>
              <ToolbarSeparator />
              <BlockEditorAiTextActionsMenu
                variant="compact"
                isPending={isPending}
                onOpenChange={handleAiMenuOpenChange}
                onAction={(mode, targetLocale) => void handleTextAction(mode, targetLocale)}
                onSummarize={() => void handleSummarize()}
              />
            </>
          )}
        </Toolbar>
      </BubbleMenu>

      <TextInputDialog
        open={linkDialogOpen}
        title={t('chrome.linkDialogTitle')}
        description={t('chrome.linkDialogDescription')}
        inputLabel={t('chrome.linkDialogUrlLabel')}
        inputType="url"
        initialValue={previousLinkUrl ?? ''}
        allowEmptyRemove
        onCancel={() => setLinkDialogOpen(false)}
        onRemove={() => {
          editor.chain().focus().extendMarkRange('link').unsetLink().run();
          setLinkDialogOpen(false);
        }}
        onApply={(raw) => {
          const url = sanitizeEditorUrl(raw);
          if (!url) {
            setLinkDialogOpen(false);
            return;
          }
          editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
          setLinkDialogOpen(false);
        }}
      />
    </>
  );
}
