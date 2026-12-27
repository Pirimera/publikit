import { useMemo } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { placeholderImage, usePreviewEnv } from '../../kit';

const HOUR = 3_600_000;
const NOW = Date.now();

export type ArticleStatus = 'draft' | 'review' | 'scheduled' | 'published';

/** The host owns its records. Layouts only need the supplied selectors. */
export type Article = ReturnType<typeof toArticle>;
type ArticleKind = 'text' | 'video' | 'image' | 'audio' | 'document';

export const STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Draft',
  review: 'In review',
  scheduled: 'Scheduled',
  published: 'Published',
};

function picture(label: string, hue: number): string {
  return placeholderImage(640, 360, label, hue);
}

function images(id: string, count: number, hue: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${id}-image-${index + 1}`,
    type: 'image' as const,
    url: picture(`Photo ${index + 1}`, hue + index * 35),
    thumbnail: picture(`Photo ${index + 1}`, hue + index * 35),
  }));
}

interface Seed {
  title: string;
  type: ArticleKind;
  category: string;
  status: ArticleStatus;
  author: string;
  location: string;
  source: string;
  tags: string[];
  hoursAgo: number;
  words: number;
  summary: string;
  imageCount?: number;
  duration?: string;
  resolution?: string;
}

const SEEDS: Seed[] = [
  { title: 'Budget vote delayed until spring', type: 'text', category: 'Politics', status: 'published', author: 'Amara Okafor', location: 'Brussels', source: 'Northwire', tags: ['budget', 'parliament'], hoursAgo: 1, words: 1250, summary: 'Coalition partners asked for six more weeks to settle the spending caps.', imageCount: 3 },
  { title: 'Harbour tunnel opens two years late', type: 'image', category: 'Business', status: 'published', author: 'Jonas Lindqvist', location: 'Gothenburg', source: 'Coastline Press', tags: ['transport', 'infrastructure', 'city'], hoursAgo: 3, words: 640, summary: 'The first cars went through at dawn; tolls start next month.', imageCount: 5, resolution: '4000×2667' },
  { title: 'Flood barriers tested ahead of the storm', type: 'video', category: 'Science', status: 'review', author: 'Mei Tanaka', location: 'Rotterdam', source: 'Northwire', tags: ['weather', 'climate'], hoursAgo: 5, words: 310, summary: 'Engineers closed all three gates for the first time since 2018.', duration: '02:14', resolution: '1920×1080' },
  { title: 'Five films to watch this month', type: 'text', category: 'Culture', status: 'draft', author: 'Rafael Costa', location: 'Lisbon', source: 'Screen Weekly', tags: ['film'], hoursAgo: 9, words: 480, summary: 'A quiet month for blockbusters leaves room for three debuts.' },
  { title: 'Cup final preview: the midfield question', type: 'text', category: 'Sport', status: 'scheduled', author: 'Sofia Petrov', location: 'Madrid', source: 'Matchday', tags: ['football', 'final'], hoursAgo: 20, words: 720, summary: 'Both coaches have one injury doubt and no obvious replacement.', imageCount: 1 },
  { title: 'Central bank holds rates, signals a cut in March', type: 'text', category: 'Business', status: 'published', author: 'Newsdesk', location: 'Frankfurt', source: 'Northwire', tags: ['rates', 'economy'], hoursAgo: 26, words: 190, summary: 'The decision was unanimous. Markets had priced in a hold.' },
  { title: 'Interview: the mayor on housing', type: 'audio', category: 'Politics', status: 'review', author: 'Amara Okafor', location: 'Vienna', source: 'City Radio', tags: ['housing', 'interview'], hoursAgo: 31, words: 0, summary: 'Twenty minutes on rent caps, zoning and what went wrong in 2024.', duration: '21:40' },
  { title: 'Why the river turned green', type: 'text', category: 'Science', status: 'published', author: 'Mei Tanaka', location: 'Ljubljana', source: 'Coastline Press', tags: ['environment', 'water', 'algae'], hoursAgo: 50, words: 1530, summary: 'A harmless dye, a research team and a very alarmed neighbourhood.', imageCount: 2 },
  { title: 'Annual report: regional press funding', type: 'document', category: 'Media', status: 'draft', author: 'Jonas Lindqvist', location: 'Oslo', source: 'Press Council', tags: ['report', 'funding'], hoursAgo: 75, words: 8400, summary: 'Grants rose four percent; the number of funded titles fell.' },
  { title: 'Night market returns to the old port', type: 'image', category: 'Culture', status: 'published', author: 'Rafael Costa', location: 'Marseille', source: 'Coastline Press', tags: ['food', 'city'], hoursAgo: 120, words: 260, summary: 'Sixty stalls, one new rule: no single-use plastic.', imageCount: 4, resolution: '3600×2400' },
  { title: 'Rail strike called off after late-night talks', type: 'text', category: 'Business', status: 'published', author: 'Newsdesk', location: 'Paris', source: 'Northwire', tags: ['transport', 'unions'], hoursAgo: 200, words: 150, summary: 'Services will run to the normal timetable from Thursday.' },
  { title: 'A very long headline that keeps going to show how each layout clips or wraps a title that does not fit on one line', type: 'text', category: 'Opinion', status: 'draft', author: 'Sofia Petrov', location: 'Thessaloniki', source: 'Independent', tags: ['longform', 'essay', 'media', 'language', 'editing'], hoursAgo: 400, words: 3200, summary: 'An essay about headlines, and how much of one a reader actually sees.' },
];

const SIZES = ['84 KB', '1.2 MB', '48 MB', '12 KB', '640 KB', '6 KB', '18 MB', '2.1 MB', '3.4 MB', '5.6 MB', '4 KB', '96 KB'];

function toArticle(seed: Seed, index: number, id = `article-${index + 1}`) {
  const hue = (index * 47) % 360;
  // Text without pictures, documents and audio have no thumbnail: cards show their fallback.
  const pictureless = (seed.type === 'text' && !seed.imageCount) || seed.type === 'document' || seed.type === 'audio';
  const thumbnail = pictureless ? undefined : picture(seed.category, hue);
  const media =
    seed.type === 'video'
      ? // No video file: demos load nothing from the network, so players show their poster.
        [{ id: `${id}-video`, type: 'video', url: '', thumbnail, duration: seed.duration }]
      : seed.type === 'audio'
        ? [{ id: `${id}-audio`, type: 'audio', url: '', duration: seed.duration }]
        : seed.imageCount
          ? images(id, seed.imageCount, hue)
          : undefined;

  return {
    id,
    name: seed.title,
    title: seed.title,
    type: seed.type,
    thumbnail,
    duration: seed.duration,
    size: SIZES[index % SIZES.length],
    resolution: seed.resolution,
    createdAt: new Date(NOW - seed.hoursAgo * HOUR).toISOString(),
    tags: seed.tags,
    location: seed.location,
    source: { name: seed.source },
    media,
    category: seed.category,
    status: seed.status,
    author: seed.author,
    words: seed.words,
    sortOrder: index,
    summary: seed.summary,
  };
}

/** A dozen articles across every content type, newest first. */
export const ARTICLES: Article[] = SEEDS.map((seed, index) => toArticle(seed, index));

/** `count` generated articles for the large-list stories. */
export function makeArticles(count: number): Article[] {
  return Array.from({ length: count }, (_, index) => {
    const seed = SEEDS[index % SEEDS.length];
    return toArticle(
      { ...seed, title: `${seed.title} (${index + 1})`, hoursAgo: index * 2 + 1, words: seed.words + (index % 7) * 30 },
      index,
      `generated-${index + 1}`,
    );
  });
}

/** How the generic views read an article. Layouts do not guess field names. */
export function articleTitle(item: Article): string {
  return item.title;
}

export function articleDate(item: { createdAt: string }): Date | null {
  const date = new Date(item.createdAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function articleLocation(item: Article): string | null {
  return item.location ?? null;
}

export function articleCategory(item: Article): string {
  return item.category;
}

/** `formatRelative` / `formatAbsolute` for the toolbar locale, as a host would pass them. */
export function useDateFormatters(): { formatRelative: (date: Date) => string; formatAbsolute: (date: Date) => string } {
  const { dateLocale } = usePreviewEnv();
  return useMemo(
    () => ({
      formatRelative: (date: Date) => formatDistanceToNow(date, { addSuffix: true, locale: dateLocale }),
      formatAbsolute: (date: Date) => format(date, 'PPp', { locale: dateLocale }),
    }),
    [dateLocale],
  );
}
