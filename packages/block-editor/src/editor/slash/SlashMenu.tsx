import type { EditorTranslate } from '../../types/editor-services';
import { useMemo } from 'react';
import type { Editor } from '@tiptap/core';
import {
  Kbd,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerDefinition,
  type TriggerMenuSelectDetails,
} from '@publikit/ui';
import type { EditorSlashCategory } from '../../types/extension-pack';
import { createTiptapTextAdapter } from '../triggers/tiptapTextAdapter';
import { useTriggerMenuKeys } from '../triggers/useTriggerMenuKeys';
import {
  categoryText,
  commandText,
  type CommandItem,
} from '../extensions/slashCommandItems';

const SLASH_TRIGGERS: TriggerDefinition[] = [{ char: '/' }];
const FALLBACK_CATEGORY = 'advanced';

export interface SlashMenuProps {
  editor: Editor;
  items: readonly CommandItem[];
  /** Group order; items in an undeclared category join the `advanced` group. */
  categories: readonly EditorSlashCategory[];
  /** The editor's translator; menu text falls back to each item's built-in English. */
  translate: EditorTranslate;
}

/** `/` at the caret opens the block menu; typing narrows it, Enter or Tab runs the highlighted item. */
export function SlashMenu({ editor, items, categories, translate: t }: SlashMenuProps) {
  const adapter = useMemo(() => createTiptapTextAdapter(editor), [editor]);
  const onOpenChange = useTriggerMenuKeys(editor);

  const groups = useMemo(() => {
    const known = new Set(categories.map((category) => category.id));
    const entries = items.map((item, index) => ({ item, index }));
    const categoryOf = (item: CommandItem) =>
      known.has(item.category) ? item.category : FALLBACK_CATEGORY;
    return categories
      .map((category) => ({
        category,
        items: entries.filter(({ item }) => categoryOf(item) === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, items]);

  const runItem = (value: string, details: TriggerMenuSelectDetails) => {
    details.preventDefault();
    items[Number(value)]?.command({
      editor,
      range: { from: details.match.start, to: details.match.end },
    });
  };

  return (
    <TriggerMenu
      editor={adapter}
      triggers={SLASH_TRIGGERS}
      onOpenChange={onOpenChange}
      onSelect={runItem}
    >
      <TriggerMenuStatus>
        {({ open, count }) => open ? t('chrome.triggerMatches', { count }) : ''}
      </TriggerMenuStatus>
      <TriggerMenuContent className="w-80 max-w-[calc(100dvw-1rem)] max-h-[min(var(--available-height),22rem)]">
        <TriggerMenuEmpty>{t('chrome.slash.noResults')}</TriggerMenuEmpty>
        <TriggerMenuList>
          {groups.map(({ category, items: groupItems }) => (
            <TriggerMenuGroup key={category.id}>
              <TriggerMenuGroupLabel>{categoryText(category, t)}</TriggerMenuGroupLabel>
              {groupItems.map(({ item, index }) => {
                const text = commandText(item, t);
                return (
                  <TriggerMenuItem
                    key={index}
                    value={String(index)}
                    label={text.title}
                    keywords={[item.title, text.description, ...(item.keywords ?? [])]}
                    className="gap-3"
                  >
                    <TriggerMenuItemIcon className="size-8 justify-center rounded-md border border-border bg-background text-foreground">
                      {item.icon}
                    </TriggerMenuItemIcon>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{text.title}</span>
                      <span className="truncate text-xs text-muted-foreground">{text.description}</span>
                    </span>
                    {item.markdownHint ? (
                      <Kbd aria-hidden className="ms-auto [direction:ltr]">
                        {item.markdownHint}
                      </Kbd>
                    ) : null}
                  </TriggerMenuItem>
                );
              })}
            </TriggerMenuGroup>
          ))}
        </TriggerMenuList>
      </TriggerMenuContent>
    </TriggerMenu>
  );
}
