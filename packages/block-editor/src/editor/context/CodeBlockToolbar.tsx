import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  ToolbarButton,
  ToolbarSeparator,
} from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { CODE_LANGUAGES } from '../extensions/codeLanguages';
import { closestAtSelection } from './closestAtSelection';
import { ContextToolbar, ContextToolbarAction } from './ContextToolbar';

const PLAIN_TEXT = 'plaintext';
const COPIED_MS = 1500;

const isInCodeBlock = (editor: Editor) => editor.isActive('codeBlock');
const findCodeBlock = (editor: Editor) => closestAtSelection(editor, 'pre');

/** Language and copy controls while the caret is in a code block. */
export function CodeBlockToolbar({ editor }: { editor: Editor }) {
  const { t } = useEditorI18n();
  const [copied, setCopied] = useState(false);
  const language = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed || ed.isDestroyed || !ed.isActive('codeBlock')) return null;
      const value = ed.getAttributes('codeBlock').language;
      return typeof value === 'string' && value ? value : null;
    },
  });

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const languageLabel =
    CODE_LANGUAGES.find((option) => option.id === language)?.label ?? language ?? t('chrome.code.plainText');

  const copyCode = () => {
    const { $from } = editor.state.selection;
    const text = $from.parent.type.name === 'codeBlock' ? $from.parent.textContent : '';
    void navigator.clipboard.writeText(text).then(() => setCopied(true));
  };

  return (
    <ContextToolbar
      editor={editor}
      pluginKey="codeBlockToolbar"
      label={t('chrome.code.label')}
      isActive={isInCodeBlock}
      findAnchor={findCodeBlock}
      placement="top-end"
    >
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <ToolbarButton aria-label={t('chrome.code.language')} className="gap-1 px-2 text-foreground">
              <span className="text-xs font-medium [direction:ltr]">{languageLabel}</span>
              <ChevronDown aria-hidden className="size-3" />
            </ToolbarButton>
          }
        />
        <DropdownMenuContent align="end" className="max-h-72 w-44">
          <DropdownMenuRadioGroup
            value={language ?? PLAIN_TEXT}
            onValueChange={(value) =>
              editor
                .chain()
                .focus()
                .updateAttributes('codeBlock', { language: value === PLAIN_TEXT ? null : value })
                .run()
            }
          >
            <DropdownMenuRadioItem value={PLAIN_TEXT}>{t('chrome.code.plainText')}</DropdownMenuRadioItem>
            <DropdownMenuSeparator />
            {CODE_LANGUAGES.map((option) => (
              <DropdownMenuRadioItem key={option.id} value={option.id}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ToolbarSeparator />
      <ContextToolbarAction
        icon={copied ? Check : Copy}
        label={copied ? t('chrome.code.copied') : t('chrome.code.copy')}
        onAction={copyCode}
      />
    </ContextToolbar>
  );
}
