import { ArrowDown, ArrowUp, Command, CornerDownLeft } from 'lucide-react';
import { Button, Kbd, KbdGroup, ShortcutKeys } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Keys() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Kbd>K</Kbd>
      <Kbd>Esc</Kbd>
      <Kbd>Shift</Kbd>
      <Kbd>Ctrl</Kbd>
      <Kbd>Backspace</Kbd>
      <Kbd>
        <Command aria-hidden />
        <span className="sr-only">Command</span>
      </Kbd>
      <Kbd>
        <CornerDownLeft aria-hidden />
        <span className="sr-only">Enter</span>
      </Kbd>
      <Kbd>
        <ArrowUp />
        <ArrowDown />
      </Kbd>
    </div>
  );
}

function Groups() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <span className="text-xs text-muted-foreground">+</span>
        <Kbd>Shift</Kbd>
        <span className="text-xs text-muted-foreground">+</span>
        <Kbd>P</Kbd>
      </KbdGroup>
    </div>
  );
}

function Shortcuts() {
  return (
    <dl className="grid max-w-sm grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 text-sm">
      <dt>Single key</dt>
      <dd>
        <ShortcutKeys keys={['?']} />
      </dd>
      <dt>Chord</dt>
      <dd>
        <ShortcutKeys keys={['Ctrl', 'Shift', 'P']} />
      </dd>
      <dt>Alternatives</dt>
      <dd>
        <ShortcutKeys keys={['J', 'K']} alt />
      </dd>
      <dt>No keys (renders nothing)</dt>
      <dd>
        <ShortcutKeys keys={[]} />
      </dd>
    </dl>
  );
}

const SHORTCUTS = [
  { label: 'Open command palette', keys: ['Ctrl', 'K'], alt: false },
  { label: 'Next / previous item', keys: ['J', 'K'], alt: true },
  { label: 'Publish', keys: ['Ctrl', 'Enter'], alt: false },
  { label: 'Close panel', keys: ['Esc'], alt: false },
] as const;

function InContext() {
  return (
    <div className="max-w-sm space-y-4">
      <ul className="divide-y rounded-md border text-sm">
        {SHORTCUTS.map((shortcut) => (
          <li key={shortcut.label} className="flex items-center justify-between gap-4 px-3 py-2">
            <span>{shortcut.label}</span>
            <ShortcutKeys keys={shortcut.keys} alt={shortcut.alt} />
          </li>
        ))}
      </ul>
      <Button variant="outline">
        Search
        <ShortcutKeys keys={['Ctrl', 'K']} />
      </Button>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Kbd',
  description: 'A keycap, a group of them, and `ShortcutKeys`, which renders either from a list of key names.',
  covers: ['Kbd', 'KbdGroup', 'ShortcutKeys'],
  stories: [
    { name: 'Keys', description: 'Text and icon keycaps.', render: Keys },
    { name: 'Groups', render: Groups },
    { name: 'ShortcutKeys', description: 'One key, a chord, and alternatives with `alt`.', render: Shortcuts },
    { name: 'In context', description: 'A shortcut list and a keycap inside a button.', render: InContext },
  ],
});
