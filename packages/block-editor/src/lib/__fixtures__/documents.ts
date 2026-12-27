/**
 * TipTap JSON fixture corpus for plan 028 Phase 0 characterization.
 * Every known content node type appears at least once in FULL_CORPUS_DOC.
 */

import type { JSONContent } from '@tiptap/core';
import {
  ALL_KNOWN_CONTENT_NODE_TYPES,
  BROADCASTING_NODE_TYPES,
  CORE_CONTENT_NODE_TYPES,
  FIXTURE_SCHEMA_VERSION,
  PUBLISHING_NODE_TYPES,
  SPORTS_NODE_TYPES,
  WIKI_NODE_TYPES,
  type KnownContentNodeType,
} from '../testing/schemaManifest';

export { FIXTURE_SCHEMA_VERSION };

function text(value: string, marks?: JSONContent['marks']): JSONContent {
  return marks?.length ? { type: 'text', text: value, marks } : { type: 'text', text: value };
}

function paragraph(...nodes: JSONContent[]): JSONContent {
  return { type: 'paragraph', content: nodes.length ? nodes : undefined };
}

/** Minimal core document with marks and nested lists. */
export const CORE_MARKS_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [text('Core fixture')],
    },
    paragraph(
      text('plain '),
      text('bold', [{ type: 'bold' }]),
      text(' '),
      text('italic', [{ type: 'italic' }]),
      text(' '),
      text('link', [{ type: 'link', attrs: { href: 'https://example.com' } }]),
      text(' '),
      text('underline', [{ type: 'underline' }]),
      text(' '),
      text('highlight', [{ type: 'highlight' }]),
    ),
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [paragraph(text('bullet'))],
        },
      ],
    },
    {
      type: 'orderedList',
      attrs: { start: 1 },
      content: [
        {
          type: 'listItem',
          content: [paragraph(text('ordered'))],
        },
      ],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [paragraph(text('done'))],
        },
      ],
    },
    {
      type: 'blockquote',
      content: [paragraph(text('quote'))],
    },
    {
      type: 'codeBlock',
      attrs: { language: 'ts' },
      content: [text('const x = 1;')],
    },
    { type: 'horizontalRule' },
    {
      type: 'image',
      attrs: {
        src: 'https://example.com/image.png',
        alt: 'fixture',
        title: null,
      },
    },
    {
      type: 'callout',
      attrs: { type: 'info' },
      content: [paragraph(text('callout body'))],
    },
    {
      type: 'details',
      attrs: { open: true },
      content: [
        {
          type: 'detailsSummary',
          content: [text('Toggle summary')],
        },
        {
          type: 'detailsContent',
          content: [paragraph(text('toggle body'))],
        },
      ],
    },
    paragraph(text('line'), { type: 'hardBreak' }, text('break')),
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [{ type: 'tableHeader', content: [paragraph(text('Header'))] }],
        },
        {
          type: 'tableRow',
          content: [{ type: 'tableCell', content: [paragraph(text('Cell'))] }],
        },
      ],
    },
    paragraph(text('Ask '), { type: 'mention', attrs: { id: 'member-1', label: 'Ada' } }),
  ],
};

export const BROADCASTING_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'mediaReference',
      attrs: {
        assetId: 'asset-1',
        assetType: 'video',
        title: 'Clip',
        thumbnail: 'https://example.com/thumb.jpg',
        status: 'available',
      },
    },
    {
      type: 'script',
      content: [paragraph(text('script body'))],
    },
    {
      type: 'sot',
      attrs: {
        inTimecode: '00:00:01:00',
        outTimecode: '00:00:05:00',
        speakerName: 'Ada',
        speakerTitle: 'CEO',
        transcript: 'Hello',
        tapeName: 'CAM-A',
      },
    },
    {
      type: 'liveCue',
      attrs: {
        cueType: 'camera',
        priority: 'normal',
        notes: 'Stand by',
      },
    },
    {
      type: 'voiceOver',
      content: [paragraph(text('VO line'))],
    },
    {
      type: 'packageBlock',
      content: [paragraph(text('package body'))],
    },
    {
      type: 'super',
      attrs: {
        line1: 'Lower third',
        position: 'lower-left',
        animation: 'fade',
      },
    },
    {
      type: 'rundownItem',
      content: [paragraph(text('rundown body'))],
    },
    {
      type: 'liveShot',
      content: [paragraph(text('live shot body'))],
    },
    {
      type: 'segmentTimer',
      attrs: {
        mode: 'countdown',
        targetTime: '1:30',
        label: 'Segment',
      },
    },
    {
      type: 'slug',
      attrs: {
        title: 'OPEN',
        status: 'pending',
        priority: 'high',
      },
    },
    {
      type: 'tvScript',
      attrs: {
        showName: 'Show open',
      },
      content: [
        {
          type: 'tvSegment',
          attrs: {
            id: 'seg-1',
            type: 'segment',
            title: '',
            speaker: '',
            videoCues: '',
            audioCues: '',
            graphicsCues: '',
            duration: 0,
            notes: '',
            isLocked: false,
          },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Good evening' }],
            },
          ],
        },
      ],
    },
  ],
};

export const PUBLISHING_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'seoMetadata',
      attrs: {
        metaTitle: 'SEO title',
        metaDescription: 'SEO description',
        canonicalUrl: 'https://example.com/seo-slug',
      },
    },
    {
      type: 'advertisement',
      attrs: {
        provider: 'placeholder',
        label: 'Sponsor',
      },
    },
    {
      type: 'socialEmbed',
      attrs: {
        url: 'https://example.com/post',
        platforms: ['twitter', 'facebook'],
      },
    },
    {
      type: 'authorBio',
      attrs: {
        authorName: 'Author',
        authorBio: 'Bio text',
      },
    },
    {
      type: 'relatedContent',
      attrs: {
        items: [{ id: 'c1', title: 'Related' }],
      },
    },
  ],
};

export const WIKI_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'wikiPerson',
      attrs: {
        entityId: 'person-1',
        name: 'Ada Lovelace',
        bio: 'Mathematician',
        style: 'card',
        language: 'en',
      },
    },
    {
      type: 'wikiOrganization',
      attrs: {
        entityId: 'org-1',
        name: 'Pirimera',
        style: 'card',
        language: 'en',
      },
    },
    {
      type: 'wikiEvent',
      attrs: {
        entityId: 'event-1',
        name: 'Launch',
        style: 'card',
        language: 'en',
      },
    },
    {
      type: 'wikiWork',
      attrs: {
        entityId: 'work-1',
        name: 'Essay',
        style: 'card',
        language: 'en',
      },
    },
    {
      type: 'wikiAward',
      attrs: {
        entityId: 'award-1',
        name: 'Prize',
        style: 'card',
        language: 'en',
      },
    },
  ],
};

export const SPORTS_DOC: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'fixture',
      attrs: {
        homeTeam: 'Home',
        awayTeam: 'Away',
        matchDate: '2026-10-11',
        matchTime: '15:00',
        status: 'scheduled',
      },
    },
    {
      type: 'standings',
      attrs: {
        competition: 'League',
        season: '2026',
        rows: [{ position: 1, team: 'Home', points: 3 }],
        highlightedTeams: ['Home'],
      },
    },
    {
      type: 'statistics',
      attrs: {
        title: 'Match stats',
        stats: [{ label: 'Possession', home: 55, away: 45 }],
      },
    },
    {
      type: 'matchResult',
      attrs: {
        homeTeam: 'Home',
        awayTeam: 'Away',
        homeScore: 2,
        awayScore: 1,
        matchEvents: [{ minute: 12, type: 'goal', team: 'home' }],
      },
    },
    {
      type: 'playerCard',
      attrs: {
        name: 'Player',
        team: 'Home',
        jerseyNumber: 10,
      },
    },
    {
      type: 'teamCard',
      attrs: {
        name: 'Home',
        colors: ['#ff0000', '#ffffff'],
      },
    },
  ],
};

/** Unknown node TipTap cannot resolve against any registered pack. */
export const UNKNOWN_NODE_DOC: JSONContent = {
  type: 'doc',
  content: [
    paragraph(text('before')),
    {
      type: 'totallyUnknownBlock',
      attrs: { foo: 'bar' },
      content: [paragraph(text('lost'))],
    },
    paragraph(text('after')),
  ],
};

/** Wiki person embedded in a Docs-shaped document (packs off). */
export const DOCS_WITH_WIKI_NODE_DOC: JSONContent = {
  type: 'doc',
  content: [
    paragraph(text('office note')),
    {
      type: 'wikiPerson',
      attrs: {
        entityId: 'person-1',
        name: 'Ada Lovelace',
        language: 'en',
      },
    },
  ],
};

/** Collaborative-looking body used by authority/seed fixtures. */
export const COLLAB_SEED_DOC: JSONContent = {
  type: 'doc',
  content: [
    paragraph(text('seeded collaborative body')),
    {
      type: 'callout',
      attrs: { type: 'warning' },
      content: [paragraph(text('shared'))],
    },
  ],
};

function concatDocs(...docs: JSONContent[]): JSONContent {
  return {
    type: 'doc',
    content: docs.flatMap((doc) => doc.content ?? []),
  };
}

/** One document that includes every known content node type at least once. */
export const FULL_CORPUS_DOC: JSONContent = concatDocs(
  CORE_MARKS_DOC,
  BROADCASTING_DOC,
  PUBLISHING_DOC,
  WIKI_DOC,
  SPORTS_DOC,
);

export function collectNodeTypes(doc: JSONContent): Set<string> {
  const found = new Set<string>();
  const walk = (node: JSONContent) => {
    if (node.type) found.add(node.type);
    node.content?.forEach(walk);
    node.marks?.forEach((mark) => {
      if (mark.type) found.add(mark.type);
    });
  };
  walk(doc);
  return found;
}

export function missingKnownNodeTypes(doc: JSONContent = FULL_CORPUS_DOC): KnownContentNodeType[] {
  const found = collectNodeTypes(doc);
  return ALL_KNOWN_CONTENT_NODE_TYPES.filter((type) => !found.has(type));
}

export const FIXTURE_PACK_DOCS = {
  core: CORE_MARKS_DOC,
  broadcasting: BROADCASTING_DOC,
  publishing: PUBLISHING_DOC,
  wiki: WIKI_DOC,
  sports: SPORTS_DOC,
} as const;

export const FIXTURE_NODE_TYPE_COUNTS = {
  core: CORE_CONTENT_NODE_TYPES.length,
  broadcasting: BROADCASTING_NODE_TYPES.length,
  publishing: PUBLISHING_NODE_TYPES.length,
  wiki: WIKI_NODE_TYPES.length,
  sports: SPORTS_NODE_TYPES.length,
  all: ALL_KNOWN_CONTENT_NODE_TYPES.length,
} as const;
