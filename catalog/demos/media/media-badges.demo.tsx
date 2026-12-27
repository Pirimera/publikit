import { MediaBadges, extractMediaCounts, type MediaCounts } from '@publikit/media';
import { defineDemo } from '../../kit';
import { ARTICLES } from '../views/sample-data';

const ALL: MediaCounts = { images: 12, videos: 3, graphics: 2, audio: 1, documents: 4 };
const NONE: MediaCounts = { images: 0, videos: 0, graphics: 0, audio: 0, documents: 0 };

function Sizes() {
  return (
    <div className="space-y-4">
      <MediaBadges counts={ALL} />
      <MediaBadges counts={ALL} size="md" />
    </div>
  );
}

function WithoutCounts() {
  return <MediaBadges counts={ALL} showCounts={false} size="md" />;
}

function Partial() {
  return (
    <div className="space-y-3">
      <MediaBadges counts={{ ...NONE, images: 5 }} />
      <MediaBadges counts={{ ...NONE, videos: 1, audio: 2 }} />
      <MediaBadges counts={{ ...NONE, images: 128, documents: 1024 }} />
    </div>
  );
}

function TextOnlyIcon() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm">
        <MediaBadges counts={NONE} showTextOnlyIcon />
        <span className="text-muted-foreground">Text only, `showTextOnlyIcon`</span>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <MediaBadges counts={{ ...NONE, images: 2 }} showTextOnlyIcon />
        <span className="text-muted-foreground">With media the text icon gives way</span>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <MediaBadges counts={NONE} />
        <span className="text-muted-foreground">No media and not marked text only: renders nothing</span>
      </div>
    </div>
  );
}

function FromItems() {
  return (
    <ul className="space-y-2 text-sm">
      {ARTICLES.slice(0, 6).map((article) => (
        <li key={article.id} className="flex items-center justify-between gap-4">
          <span className="truncate">{article.title}</span>
          <MediaBadges
            counts={extractMediaCounts(article)}
            labels={{ images: 'Photos', videos: 'Clips', audio: 'Recordings' }}
          />
        </li>
      ))}
    </ul>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Media Badges',
  description: 'Icon-and-count badges for the images, videos, graphics, audio and documents attached to an item.',
  covers: ['MediaBadges'],
  stories: [
    { name: 'Sizes', description: '`sm` (default) and `md`, all five kinds.', render: Sizes },
    { name: 'Without counts', render: WithoutCounts },
    { name: 'Some kinds only', description: 'Kinds with a zero count are left out; the last row has three- and four-digit counts.', render: Partial },
    { name: 'Text-only icon', render: TextOnlyIcon },
    { name: 'From items', description: 'Counts from `extractMediaCounts(item)`, which reads the item’s `media`, with translated tooltips through `labels`.', render: FromItems },
  ],
});
