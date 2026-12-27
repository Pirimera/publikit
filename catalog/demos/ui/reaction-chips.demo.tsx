import { useState } from 'react';
import { ReactionChips, ReactionPicker, type Reaction } from '@publikit/ui';
import { defineDemo } from '../../kit';

function toggleReaction(reactions: Reaction[], emoji: string): Reaction[] {
  const existing = reactions.find((reaction) => reaction.emoji === emoji);
  if (!existing) return [...reactions, { emoji, count: 1, users: ['You'], active: true }];
  if (existing.active && existing.count === 1) return reactions.filter((reaction) => reaction.emoji !== emoji);
  return reactions.map((reaction) =>
    reaction.emoji === emoji
      ? { ...reaction, active: !reaction.active, count: reaction.count + (reaction.active ? -1 : 1) }
      : reaction,
  );
}

function Reactions() {
  const [reactions, setReactions] = useState<Reaction[]>([
    { emoji: '👍', count: 3, users: ['Maya Keller', 'Jonas Weber', 'You'], active: true },
    { emoji: '❤️', count: 1, users: ['Aylin Demir'] },
    { emoji: '🔥', count: 12, users: ['Twelve people'] },
  ]);
  const toggle = (emoji: string) => setReactions((current) => toggleReaction(current, emoji));
  return (
    <div className="grid max-w-md grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
      <span className="text-muted-foreground">sm, with picker</span>
      <ReactionChips
        reactions={reactions}
        onToggle={toggle}
        trailing={<ReactionPicker onPick={toggle} />}
      />
      <span className="text-muted-foreground">md, aligned to the end</span>
      <ReactionChips reactions={reactions} onToggle={toggle} size="md" align="end" />
      <span className="text-muted-foreground">read-only</span>
      <ReactionChips reactions={reactions} />
      <span className="text-muted-foreground">custom emoji set</span>
      <ReactionPicker
        labels={{ add: 'Vote' }}
        onPick={toggle}
        emojis={[
          { emoji: '✅', label: 'Approve' },
          { emoji: '❌', label: 'Reject' },
        ]}
      />
      <span className="text-muted-foreground">no reactions: renders nothing</span>
      <ReactionChips reactions={[]} />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'ReactionChips',
  description: 'Emoji reactions under a comment or a message, and a quick picker to add one.',
  covers: ['ReactionChips', 'ReactionPicker'],
  stories: [{ name: 'Reactions', render: Reactions }],
});
