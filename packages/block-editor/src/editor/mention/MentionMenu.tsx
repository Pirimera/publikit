import type { EditorTranslate } from '../../types/editor-services';
import { useMemo } from 'react';
import type { Editor } from '@tiptap/core';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerDefinition,
} from '@publikit/ui';
import type { EditorMentionMember } from '../../types/config-provider';
import { createTiptapTextAdapter, type TiptapTextAdapterOptions } from '../triggers/tiptapTextAdapter';
import { useTriggerMenuKeys } from '../triggers/useTriggerMenuKeys';

const MENTION_TRIGGERS: TriggerDefinition[] = [{ char: '@', type: 'mention' }];

const insertMention: NonNullable<TiptapTextAdapterOptions['insertToken']> = (editor, range, token) => {
  editor
    .chain()
    .focus()
    .insertContentAt(range, [
      { type: 'mention', attrs: { id: token.value, label: token.label } },
      { type: 'text', text: ' ' },
    ])
    .run();
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join('');
}

export interface MentionMenuProps {
  editor: Editor;
  members: readonly EditorMentionMember[];
  translate: EditorTranslate;
}

/** `@` at a word start lists the office members; choosing one inserts a mention node. */
export function MentionMenu({ editor, members, translate: t }: MentionMenuProps) {
  const adapter = useMemo(() => createTiptapTextAdapter(editor, { insertToken: insertMention }), [editor]);
  const onOpenChange = useTriggerMenuKeys(editor);

  return (
    <TriggerMenu editor={adapter} triggers={MENTION_TRIGGERS} onOpenChange={onOpenChange}>
      <TriggerMenuStatus>
        {({ open, count }) => open ? t('chrome.triggerMatches', { count }) : ''}
      </TriggerMenuStatus>
      <TriggerMenuContent className="w-64 max-w-[calc(100dvw-1rem)] max-h-[min(var(--available-height),18rem)]">
        <TriggerMenuEmpty>{t('chrome.mention.noResults')}</TriggerMenuEmpty>
        <TriggerMenuList>
          {members.map((member) => (
            <TriggerMenuItem key={member.id} value={member.id} label={member.name} className="gap-2">
              <TriggerMenuItemIcon>
                <Avatar size="sm">
                  {member.avatarUrl ? <AvatarImage src={member.avatarUrl} alt="" /> : null}
                  <AvatarFallback>{initials(member.name)}</AvatarFallback>
                </Avatar>
              </TriggerMenuItemIcon>
              <span className="truncate">{member.name}</span>
            </TriggerMenuItem>
          ))}
        </TriggerMenuList>
      </TriggerMenuContent>
    </TriggerMenu>
  );
}
