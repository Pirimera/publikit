import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const PEOPLE = [
  { name: 'Ada Yilmaz', initials: 'AY', hue: 246 },
  { name: 'Marco Bianchi', initials: 'MB', hue: 20 },
  { name: 'Leila Haddad', initials: 'LH', hue: 150 },
  { name: 'Tom Okafor', initials: 'TO', hue: 300 },
  { name: 'Sara Lind', initials: 'SL', hue: 90 },
  { name: 'Yusuf Demir', initials: 'YD', hue: 200 },
] as const;

function avatars(count: number, className?: string, withImages = true) {
  return PEOPLE.slice(0, count).map((person, index) => (
    <Avatar key={person.name} size="sm" className={className}>
      {withImages && index % 2 === 0 ? (
        <AvatarImage src={placeholderImage(64, 64, person.initials, person.hue)} alt={person.name} />
      ) : null}
      <AvatarFallback aria-label={person.name}>{person.initials}</AvatarFallback>
    </Avatar>
  ));
}

function Default() {
  return (
    <div className="flex flex-col gap-4">
      <AvatarGroup>{avatars(2)}</AvatarGroup>
      <AvatarGroup>{avatars(3)}</AvatarGroup>
      <AvatarGroup>{avatars(6)}</AvatarGroup>
    </div>
  );
}

function Max() {
  return (
    <div className="flex flex-col gap-4">
      <AvatarGroup max={1}>{avatars(4)}</AvatarGroup>
      <AvatarGroup max={5}>{avatars(6)}</AvatarGroup>
    </div>
  );
}

function SmallOnACard() {
  return (
    <div className="flex w-64 items-center justify-between rounded-xl border bg-card p-3 text-sm shadow-sm">
      <span className="font-medium">Assignees</span>
      <AvatarGroup ringClassName="ring-card" overflowClassName="size-6">
        {avatars(5, 'size-6 text-[10px]', false)}
      </AvatarGroup>
    </div>
  );
}

function CustomLabel() {
  return (
    <AvatarGroup max={2} moreLabel={(count) => `${count} more reviewers`}>
      {avatars(5)}
    </AvatarGroup>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Avatar Group',
  description:
    'Overlapping avatars for the people on an item, with a "+N" avatar past `max`. Size the avatars yourself; the ring separates them and should match the surface.',
  covers: ['AvatarGroup'],
  stories: [
    { name: 'Default', description: 'Two, three and six people; `max` is 3, so six shows "+3".', render: Default },
    { name: 'Max', description: '`max={1}` and `max={5}`.', render: Max },
    {
      name: 'Small, on a card',
      description: '24 px avatars with `overflowClassName="size-6"` and `ringClassName="ring-card"`, as on a board card.',
      render: SmallOnACard,
    },
    {
      name: 'Custom label',
      description: 'The "+N" avatar is named by `useUiLabels().avatarGroupMore`; `moreLabel` overrides it ("3 more reviewers").',
      render: CustomLabel,
    },
  ],
});
