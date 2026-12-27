import { useState, type ReactNode } from 'react';
import { Bookmark, Download, FilePlus, Flag, Sparkles, Trash2 } from 'lucide-react';
import { Badge, type ItemAction } from '@publikit/ui';
import { MediaCard, type ContentItem, type ResolveMediaImage } from '@publikit/media';
import { defineDemo, placeholderImage } from '../../kit';
import { ARTICLES, useDateFormatters } from '../views/sample-data';

const FEED_ACTIONS: ItemAction<ContentItem>[] = [
  { id: 'create', label: 'Create story', icon: FilePlus, onAction: () => undefined },
  { id: 'save', label: 'Save', icon: Bookmark, isToggle: true, isActive: (item) => item.id === 'article-1', onAction: () => undefined },
  { id: 'flag', label: 'Flag', icon: Flag, onAction: () => undefined },
];

const TILE_ACTIONS: ItemAction<ContentItem>[] = [
  { id: 'save', label: 'Save', icon: Bookmark, onAction: () => undefined },
  { id: 'download', label: 'Download', icon: Download, onAction: () => undefined },
  { id: 'delete', label: 'Delete', icon: Trash2, variant: 'destructive', onAction: () => undefined },
];

const PRIORITY: Record<string, string> = {
  'article-1': 'border-red-500 bg-red-500/5',
  'article-2': 'border-amber-500',
};

function FullGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{children}</div>;
}

function Full() {
  const formatters = useDateFormatters();
  const [selectedId, setSelectedId] = useState('article-1');
  return (
    <FullGrid>
      {ARTICLES.slice(0, 6).map((article) => (
        <MediaCard
          key={article.id}
          item={article}
          selected={article.id === selectedId}
          onSelect={() => setSelectedId(article.id)}
          actions={FEED_ACTIONS}
          mediaLabels={{ media: 'Article media' }}
          {...formatters}
        />
      ))}
    </FullGrid>
  );
}

function Tiles() {
  const [selectedId, setSelectedId] = useState('article-2');
  return (
    <TileGrid>
      {ARTICLES.slice(0, 8).map((article) => (
        <MediaCard
          key={article.id}
          item={article}
          variant="tile"
          selected={article.id === selectedId}
          onSelect={() => setSelectedId(article.id)}
          actions={TILE_ACTIONS}
        />
      ))}
    </TileGrid>
  );
}

function ToneAndOverlay() {
  const formatters = useDateFormatters();
  return (
    <FullGrid>
      <MediaCard item={ARTICLES[0]} toneClassName={PRIORITY['article-1']} {...formatters} />
      <MediaCard item={ARTICLES[1]} toneClassName={PRIORITY['article-2']} {...formatters} />
      <MediaCard
        item={ARTICLES[7]}
        toneClassName="border-emerald-500"
        overlay={
          <div className="flex items-center gap-1.5 border-b bg-emerald-500/10 px-4 py-1.5 text-xs">
            <Sparkles className="h-3 w-3" aria-hidden />
            Related to 3 stories you follow
          </div>
        }
        {...formatters}
      />
    </FullGrid>
  );
}

function HostBadges() {
  return (
    <TileGrid>
      <MediaCard
        item={ARTICLES[7]}
        variant="tile"
        excludeTags={['environment']}
        badges={
          <Badge variant="status" className="gap-1">
            <Sparkles className="h-3 w-3" aria-hidden />
            environment
          </Badge>
        }
      />
      <MediaCard item={ARTICLES[11]} variant="tile" />
      <MediaCard
        item={{ id: 'bare', name: 'Untagged upload', type: 'image', size: '', createdAt: ARTICLES[0].createdAt, tags: [] }}
        variant="tile"
      />
    </TileGrid>
  );
}

/** A host CDN adapter: here it only tags the picture so the resolved preset is visible. */
const resolveImage: ResolveMediaImage = (_src, preset) => ({
  src: placeholderImage(preset === 'placeholder' ? 32 : 640, preset === 'placeholder' ? 18 : 360, `preset: ${preset}`, 150),
});

function ImageResolverAndChrome() {
  return (
    <TileGrid>
      <MediaCard item={ARTICLES[1]} variant="tile" resolveImage={resolveImage} />
      <MediaCard
        item={ARTICLES[0]}
        variant="tile"
        contentTypeChrome={{ text: { badge: 'bg-rose-600 text-white', icon: Sparkles } }}
      />
      <MediaCard item={{ ...ARTICLES[9], thumbnail: undefined, media: undefined }} variant="tile" />
    </TileGrid>
  );
}

function Composed() {
  const formatters = useDateFormatters();
  return (
    <FullGrid>
      <MediaCard.Root item={ARTICLES[9]} actions={FEED_ACTIONS} actionsOptions={{ showOnHover: false }} {...formatters}>
        <MediaCard.Body>
          <MediaCard.Title className="pt-3" />
          <MediaCard.Meta className="pt-0" />
        </MediaCard.Body>
        <MediaCard.Media />
        <MediaCard.Tags className="pt-3" />
        <MediaCard.Actions />
      </MediaCard.Root>
      <MediaCard.Root item={ARTICLES[2]} {...formatters}>
        <MediaCard.Poster />
        <MediaCard.Body>
          <MediaCard.Title className="pt-3" />
          <MediaCard.TechMeta />
        </MediaCard.Body>
      </MediaCard.Root>
    </FullGrid>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Media Card',
  description:
    'A content item as a card. `full` plays its media (carousel for several pictures, player for video) over byline, details, title, tags and inline actions; `tile` is a still poster with size and resolution for dense grids and boards. With `onSelect` the title is the select control, so a view\'s `{...state}` fits.',
  covers: ['MediaCard'],
  stories: [
    {
      name: 'Full',
      description: 'Every content type with actions that appear on hover. Click a title to select. The video card has no file, so its player stays on the poster.',
      render: Full,
    },
    { name: 'Tile', description: 'Text, image, video, audio and document items; one is selected. The menu sits on the poster.', render: Tiles },
    { name: 'Tone and overlay', description: '`toneClassName` for the item\'s state, and an `overlay` above the media.', render: ToneAndOverlay },
    { name: 'Host badges and sparse content', description: '`badges` with `excludeTags`, a long title with five tags, and an item with only the required fields.', render: HostBadges },
    {
      name: 'Image resolver and type chrome',
      description: '`resolveImage` rewrites the thumbnail URL, `contentTypeChrome` restyles one type, and an image item without a thumbnail.',
      render: ImageResolverAndChrome,
    },
    { name: 'Composed from parts', description: 'Parts in another order, and a reduced card with the still poster.', render: Composed },
  ],
});
