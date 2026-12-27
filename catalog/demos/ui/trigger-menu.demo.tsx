import { useCallback, useState } from 'react';
import { Users } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  Label,
  Textarea,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuSeparator,
  TriggerMenuStatus,
  textFieldAdapter,
  type TextEditorAdapter,
  type TriggerDefinition,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

interface Suggestion {
  value: string;
  label: string;
}

const PEOPLE: readonly (Suggestion & { initials: string; active: boolean })[] = [
  { value: 'hollis', label: 'Hollis Grant', initials: 'HG', active: true },
  { value: 'ines', label: 'Inès Moreau', initials: 'IM', active: true },
  { value: 'kofi', label: 'Kofi Mensah', initials: 'KM', active: true },
  { value: 'wren', label: 'Wren Takahashi', initials: 'WT', active: true },
  { value: 'tomasz', label: 'Tomasz Wójcik', initials: 'TW', active: false },
];

const DESKS: readonly Suggestion[] = [
  { value: 'culture', label: 'culture' },
  { value: 'economy', label: 'economy' },
  { value: 'politics', label: 'politics' },
  { value: 'sports', label: 'sports' },
  { value: 'world', label: 'world' },
];

const MENTION: TriggerDefinition[] = [{ char: '@' }];

const PEOPLE_AND_DESKS: TriggerDefinition[] = [
  { char: '@', items: PEOPLE.map(({ value, label }) => ({ value, label })) },
  { char: '#', items: [...DESKS] },
];

/** Connects a text field to the menu: the adapter reads its text and caret, and writes the choice. */
function useTextField() {
  const [editor, setEditor] = useState<TextEditorAdapter>();
  const ref = useCallback((field: HTMLTextAreaElement | null) => {
    if (field) setEditor(textFieldAdapter(field));
  }, []);
  return [editor, ref] as const;
}

function Mentions() {
  const [editor, ref] = useTextField();
  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="trigger-menu-message">Message</Label>
      <TriggerMenu editor={editor} triggers={MENTION}>
        <Textarea id="trigger-menu-message" ref={ref} placeholder="Type @ to mention someone…" />
        <TriggerMenuStatus />
        <TriggerMenuContent>
          <TriggerMenuEmpty>No one found</TriggerMenuEmpty>
          <TriggerMenuList>
            {PEOPLE.map((person) => (
              <TriggerMenuItem key={person.value} value={person.value} label={person.label} className="gap-2">
                <TriggerMenuItemIcon>
                  <Avatar size="sm">
                    <AvatarFallback>{person.initials}</AvatarFallback>
                  </Avatar>
                </TriggerMenuItemIcon>
                <span className="truncate">{person.label}</span>
              </TriggerMenuItem>
            ))}
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>
    </div>
  );
}

function Groups() {
  const [editor, ref] = useTextField();
  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="trigger-menu-groups">Message</Label>
      <TriggerMenu editor={editor} triggers={MENTION}>
        <Textarea id="trigger-menu-groups" ref={ref} placeholder="Type @ for a person, or for everyone here…" />
        <TriggerMenuStatus />
        <TriggerMenuContent>
          <TriggerMenuList>
            <TriggerMenuGroup>
              <TriggerMenuGroupLabel>People</TriggerMenuGroupLabel>
              {PEOPLE.map((person) => (
                <TriggerMenuItem key={person.value} value={person.value} label={person.label} disabled={!person.active}>
                  <span className="truncate">{person.label}</span>
                  <span className="ms-auto text-xs text-muted-foreground">
                    {person.active ? `@${person.value}` : 'Deactivated'}
                  </span>
                </TriggerMenuItem>
              ))}
            </TriggerMenuGroup>
            <TriggerMenuSeparator />
            <TriggerMenuItem
              value="here"
              label="here"
              keywords={['everyone', 'channel']}
              className="gap-2"
              onSelect={(_value, details) => details.insert('@here ')}
            >
              <TriggerMenuItemIcon>
                <Users className="size-4" />
              </TriggerMenuItemIcon>
              Notify everyone here
            </TriggerMenuItem>
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>
    </div>
  );
}

function SeveralTriggers() {
  const [editor, ref] = useTextField();
  return (
    <div className="max-w-md space-y-2">
      <Label htmlFor="trigger-menu-several">Note</Label>
      <TriggerMenu editor={editor} triggers={PEOPLE_AND_DESKS}>
        <Textarea id="trigger-menu-several" ref={ref} placeholder="Type @ for a person or # for a desk…" />
        <TriggerMenuStatus />
        <TriggerMenuContent className="w-56">
          <TriggerMenuEmpty>Nothing matches</TriggerMenuEmpty>
          <TriggerMenuList>
            {(state) =>
              (state.items as Suggestion[]).map((item) => (
                <TriggerMenuItem key={item.value} value={item.value} label={item.label}>
                  {state.trigger}
                  {item.label}
                </TriggerMenuItem>
              ))
            }
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Trigger Menu',
  description:
    'Suggestions at the caret when a trigger such as `@` or `#` is typed: the list narrows with the text after it, and the choice is inserted. The menu reads and writes the field through an `editor` adapter; `textFieldAdapter` makes one for a `Textarea` or an `Input`.',
  covers: [
    'TriggerMenu',
    'TriggerMenuContent',
    'TriggerMenuEmpty',
    'TriggerMenuGroup',
    'TriggerMenuGroupLabel',
    'TriggerMenuItem',
    'TriggerMenuItemIcon',
    'TriggerMenuList',
    'TriggerMenuSeparator',
    'TriggerMenuStatus',
  ],
  stories: [
    {
      name: 'Mentions',
      description: 'Type `@`, narrow the list with a name and press Enter. `label` is what is matched and inserted.',
      render: Mentions,
    },
    {
      name: 'Groups, icons and a disabled item',
      description:
        'A labelled group, a separator, and an item whose own `onSelect` inserts `@here`; `keywords` lets "everyone" find it.',
      render: Groups,
    },
    {
      name: 'Several triggers',
      description: 'Each trigger lists its own `items`; the list is drawn from `state.items` and `state.trigger`.',
      render: SeveralTriggers,
    },
  ],
});
