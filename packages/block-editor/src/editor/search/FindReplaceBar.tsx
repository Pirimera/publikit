import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { CaseSensitive, ChevronDown, ChevronUp, Replace, ReplaceAll, X, type LucideIcon } from 'lucide-react';
import { Button, Input, Toggle, Tooltip, TooltipContent, TooltipTrigger } from '@publikit/ui';
import { useEditorI18n } from '../../i18n/useEditorI18n';
import { getSearchState } from '../extensions/SearchReplace';

function BarButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={label} disabled={disabled} onClick={onClick}>
            <Icon aria-hidden />
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Find (and, when editable, replace) bar driven by the `searchReplace` extension; opens on Mod-F. */
export function FindReplaceBar({ editor, canReplace }: { editor: Editor; canReplace: boolean }) {
  const { t } = useEditorI18n();
  const findRef = useRef<HTMLInputElement>(null);
  const [replacement, setReplacement] = useState('');
  const search = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      const state = getSearchState(ed.state);
      return {
        open: state.open,
        query: state.query,
        caseSensitive: state.caseSensitive,
        total: state.matches.length,
        current: state.current,
        focusRequest: state.focusRequest,
      };
    },
  });

  useEffect(() => {
    if (!search.open) return;
    findRef.current?.focus();
    findRef.current?.select();
  }, [search.open, search.focusRequest]);

  if (!search.open) return null;

  const hasMatches = search.total > 0;
  const close = () => editor.chain().closeSearch().focus().run();
  const setQuery = (query: string, caseSensitive = search.caseSensitive) =>
    editor.commands.setSearchQuery(query, { caseSensitive });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, onEnter: (shift: boolean) => void) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onEnter(event.shiftKey);
    }
  };

  const status = !search.query
    ? ''
    : hasMatches
      ? t('chrome.search.count', { current: search.current + 1, total: search.total })
      : t('chrome.search.noResults');

  return (
    <div className="pointer-events-none sticky top-2 z-30 flex h-0 justify-end px-3">
      <div
        role="search"
        aria-label={t('chrome.search.label')}
        className="pointer-events-auto flex w-full max-w-md flex-col gap-1.5 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
      >
        <div className="flex items-center gap-1">
          <Input
            ref={findRef}
            value={search.query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) =>
              onKeyDown(event, (shift) => (shift ? editor.commands.findPrevious() : editor.commands.findNext()))
            }
            placeholder={t('chrome.search.find')}
            aria-label={t('chrome.search.find')}
            className="h-8 flex-1"
          />
          <span aria-live="polite" className="min-w-14 text-center text-xs tabular-nums text-muted-foreground">
            {status}
          </span>
          <Tooltip>
            <TooltipTrigger
              render={
                <Toggle
                  size="sm"
                  aria-label={t('chrome.search.matchCase')}
                  pressed={search.caseSensitive}
                  onPressedChange={(pressed) => setQuery(search.query, pressed)}
                >
                  <CaseSensitive aria-hidden />
                </Toggle>
              }
            />
            <TooltipContent>{t('chrome.search.matchCase')}</TooltipContent>
          </Tooltip>
          <BarButton
            icon={ChevronUp}
            label={t('chrome.search.previous')}
            onClick={() => editor.commands.findPrevious()}
            disabled={!hasMatches}
          />
          <BarButton
            icon={ChevronDown}
            label={t('chrome.search.next')}
            onClick={() => editor.commands.findNext()}
            disabled={!hasMatches}
          />
          <BarButton icon={X} label={t('chrome.search.close')} onClick={close} />
        </div>
        {canReplace ? (
          <div className="flex items-center gap-1">
            <Input
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              onKeyDown={(event) => onKeyDown(event, () => editor.commands.replaceCurrent(replacement))}
              placeholder={t('chrome.search.replace')}
              aria-label={t('chrome.search.replace')}
              className="h-8 flex-1"
            />
            <BarButton
              icon={Replace}
              label={t('chrome.search.replaceOne')}
              onClick={() => editor.commands.replaceCurrent(replacement)}
              disabled={!hasMatches}
            />
            <BarButton
              icon={ReplaceAll}
              label={t('chrome.search.replaceAll')}
              onClick={() => editor.commands.replaceAll(replacement)}
              disabled={!hasMatches}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
