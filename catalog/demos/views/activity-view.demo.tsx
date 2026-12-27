import { useMemo, useState } from 'react';
import { FilePen, FileText, Image as ImageIcon, Mic, Video, type LucideIcon } from 'lucide-react';
import { ActivityView, type ActivityViewProps } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Stage } from './controls';
import { ArticleRow } from './article-items';
import { ARTICLES, articleDate, makeArticles, useDateFormatters, type Article } from './sample-data';

function DemoActivity(props: ActivityViewProps<Article>) {
  return <ActivityView<Article> {...props} getDate={props.getDate ?? articleDate} />;
}

const TYPE_ICONS: Record<Article['type'], LucideIcon> = {
  video: Video,
  image: ImageIcon,
  audio: Mic,
  text: FilePen,
  document: FileText,
};

function Marker({ item }: { item: Article }) {
  const Icon = TYPE_ICONS[item.type];
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full border bg-background text-muted-foreground">
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}

function Timeline() {
  const formatters = useDateFormatters();
  const [selectedId, setSelectedId] = useState<string | null>('article-2');
  return (
    <Stage>
      <DemoActivity
        items={ARTICLES}
        selectedItemId={selectedId}
        onItemSelect={(item) => setSelectedId(item.id)}
        renderItem={(item, state) => <ArticleRow item={item} state={state} />}
        {...formatters}
      />
    </Stage>
  );
}

function TimelineWithMarkers() {
  const formatters = useDateFormatters();
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 5)}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      renderMarker={(item) => <Marker item={item} />}
      {...formatters}
    />
  );
}

function CardList() {
  const formatters = useDateFormatters();
  const [selectedId, setSelectedId] = useState<string | null>('article-1');
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 4)}
      timeline={false}
      selectedItemId={selectedId}
      onItemSelect={(item) => setSelectedId(item.id)}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      {...formatters}
    />
  );
}

function CardListWithMarkers() {
  const formatters = useDateFormatters();
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 4)}
      timeline={false}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      renderMarker={(item) => <Marker item={item} />}
      {...formatters}
    />
  );
}

function WithoutTimestamps() {
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 4)}
      showTimestamp={false}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
    />
  );
}

function DefaultFormatters() {
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 3)}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
    />
  );
}

function LoadingMore() {
  const formatters = useDateFormatters();
  return (
    <DemoActivity
      items={ARTICLES.slice(0, 3)}
      renderItem={(item, state) => <ArticleRow item={item} state={state} />}
      infiniteScroll={{ enabled: true, hasNextPage: true, isFetchingNextPage: true, onLoadMore: () => undefined }}
      {...formatters}
    />
  );
}

function Loading() {
  return <DemoActivity items={[]} loading renderItem={() => null} />;
}

function LoadingCards() {
  return <DemoActivity items={[]} loading timeline={false} renderItem={() => null} />;
}

function Empty() {
  return <DemoActivity items={[]} renderItem={() => null} />;
}

function ManyItems() {
  const formatters = useDateFormatters();
  const items = useMemo(() => makeArticles(300), []);
  return (
    <Stage>
      <DemoActivity
        items={items}
        renderItem={(item, state) => <ArticleRow item={item} state={state} />}
        {...formatters}
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/views',
  title: 'Activity View',
  description:
    'A chronological feed: a timeline with a rail and markers, or a list of cards. The timestamp under each item comes from the item’s date field and the host’s formatters.',
  covers: ['ActivityView'],
  stories: [
    { name: 'Timeline', description: 'The default: rail, dots, live timestamps, selection.', height: 560, render: Timeline },
    { name: 'Timeline with markers', description: '`renderMarker` replaces the dot.', render: TimelineWithMarkers },
    { name: 'Card list', description: '`timeline={false}`: no rail; each item draws its own card; the view never draws a surface.', render: CardList },
    { name: 'Card list with markers', render: CardListWithMarkers },
    { name: 'Without timestamps', description: '`showTimestamp={false}`.', render: WithoutTimestamps },
    { name: 'Built-in date formatting', description: 'No `formatRelative` / `formatAbsolute`: the timestamp uses its own defaults.', render: DefaultFormatters },
    { name: 'Loading more', render: LoadingMore },
    { name: 'Loading', render: Loading },
    { name: 'Loading, card list', render: LoadingCards },
    { name: 'Empty', render: Empty },
    { name: 'Three hundred items', height: 560, render: ManyItems },
  ],
});
