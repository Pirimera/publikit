import { User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const PEOPLE = [
  { name: 'Ada Yilmaz', initials: 'AY', hue: 246 },
  { name: 'Marco Bianchi', initials: 'MB', hue: 20 },
  { name: 'Leila Haddad', initials: 'LH', hue: 150 },
  { name: 'Tom Okafor', initials: 'TO', hue: 300 },
] as const;

function ImageAndFallback() {
  return (
    <div className="flex items-center gap-4">
      <Avatar>
        <AvatarImage src={placeholderImage(80, 80, 'AY')} alt="Ada Yilmaz" />
        <AvatarFallback>AY</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MB</AvatarFallback>
      </Avatar>
      <Avatar role="img" aria-label="Unknown member">
        <AvatarFallback>
          <User className="size-5" aria-hidden />
        </AvatarFallback>
      </Avatar>
    </div>
  );
}

function BrokenImage() {
  return (
    <div className="flex items-center gap-4">
      <Avatar>
        <AvatarImage src="data:image/png;base64,broken" alt="Leila Haddad" />
        <AvatarFallback>LH</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarImage src="data:image/png;base64,broken" alt="Tom Okafor" />
        <AvatarFallback delay={600}>TO</AvatarFallback>
      </Avatar>
    </div>
  );
}

function Sizes() {
  return (
    <div className="flex items-end gap-4">
      <Avatar className="size-6 text-[10px]">
        <AvatarFallback>AY</AvatarFallback>
      </Avatar>
      <Avatar className="size-8 text-xs">
        <AvatarFallback>AY</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>AY</AvatarFallback>
      </Avatar>
      <Avatar className="size-14 text-lg">
        <AvatarImage src={placeholderImage(112, 112, 'AY')} alt="Ada Yilmaz" />
        <AvatarFallback>AY</AvatarFallback>
      </Avatar>
      <Avatar className="size-20 rounded-lg text-2xl">
        <AvatarImage src={placeholderImage(160, 160, 'AY')} alt="Ada Yilmaz" />
        <AvatarFallback className="rounded-lg">AY</AvatarFallback>
      </Avatar>
    </div>
  );
}

function MemberRow() {
  return (
    <ul className="max-w-sm divide-y rounded-lg border">
      {PEOPLE.map((person, index) => (
        <li key={person.name} className="flex items-center gap-3 p-3">
          <Avatar>
            {index % 2 === 0 ? (
              <AvatarImage src={placeholderImage(80, 80, person.initials, person.hue)} alt="" />
            ) : null}
            <AvatarFallback>{person.initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{person.name}</p>
            <p className="truncate text-xs text-muted-foreground">{index === 0 ? 'Owner' : 'Editor'}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Avatar',
  description: 'A person or office picture with a fallback while the image loads or when it fails.',
  covers: ['Avatar', 'AvatarImage', 'AvatarFallback'],
  stories: [
    { name: 'Image and fallback', description: 'An image, initials, and an icon fallback.', render: ImageAndFallback },
    {
      name: 'Broken image',
      description: 'The image fails to load; the second fallback waits 600 ms before it shows.',
      render: BrokenImage,
    },
    { name: 'Sizes', description: 'Size and shape come from `className`; there is no size prop.', render: Sizes },
    { name: 'In a member list', render: MemberRow },
  ],
});
