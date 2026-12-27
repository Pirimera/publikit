/**
 * Fixture node inventory: the core nodes plus the domain nodes of the stored
 * corpus the round-trip tests characterize. Test data only — runtime packs
 * declare their own nodes.
 */
import { CORE_CONTENT_NODE_TYPES, FIXTURE_SCHEMA_VERSION } from '../schemaManifest';

export { CORE_CONTENT_NODE_TYPES, FIXTURE_SCHEMA_VERSION };

export const BROADCASTING_NODE_TYPES = [
  'mediaReference',
  'script',
  'sot',
  'liveCue',
  'voiceOver',
  'packageBlock',
  'super',
  'rundownItem',
  'liveShot',
  'segmentTimer',
  'slug',
  'tvScript',
  'tvSegment',
] as const;

export const PUBLISHING_NODE_TYPES = [
  'seoMetadata',
  'advertisement',
  'socialEmbed',
  'authorBio',
  'relatedContent',
] as const;

export const WIKI_NODE_TYPES = [
  'wikiPerson',
  'wikiOrganization',
  'wikiEvent',
  'wikiWork',
  'wikiAward',
] as const;

export const SPORTS_NODE_TYPES = [
  'fixture',
  'standings',
  'statistics',
  'matchResult',
  'playerCard',
  'teamCard',
] as const;

export const ALL_KNOWN_CONTENT_NODE_TYPES = [
  ...CORE_CONTENT_NODE_TYPES,
  ...BROADCASTING_NODE_TYPES,
  ...PUBLISHING_NODE_TYPES,
  ...WIKI_NODE_TYPES,
  ...SPORTS_NODE_TYPES,
] as const;

export type KnownContentNodeType = (typeof ALL_KNOWN_CONTENT_NODE_TYPES)[number];

export const NODE_TYPES_BY_PACK = {
  core: CORE_CONTENT_NODE_TYPES,
  broadcasting: BROADCASTING_NODE_TYPES,
  publishing: PUBLISHING_NODE_TYPES,
  wiki: WIKI_NODE_TYPES,
  sports: SPORTS_NODE_TYPES,
} as const;
