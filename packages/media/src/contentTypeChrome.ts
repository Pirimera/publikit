import { Video, Image, Music, AlignLeft, FileText, type LucideIcon } from 'lucide-react';
import type { ContentType, KnownContentType } from './types';

/** Icon + badge classes for one content type. */
export interface ContentTypeVisual {
  icon: LucideIcon;
  /** Outline badge (e.g. ContentDetail type chip). */
  outline: string;
  /** Compact badge without border (cards / media preview). */
  badge: string;
}

/** Visuals by content type: the package's own kinds, plus any the host adds. */
export type ContentTypeChrome = Record<KnownContentType, ContentTypeVisual> & Partial<Record<string, ContentTypeVisual>>;

/** Overrides for known kinds, or new kinds; a new kind takes what it leaves out from `document`. */
export type ContentTypeChromeInput = Partial<Record<ContentType, Partial<ContentTypeVisual>>>;

/** Neutral defaults when the host passes no chrome. */
export const DEFAULT_CONTENT_TYPE_CHROME: ContentTypeChrome = {
  video: {
    icon: Video,
    outline: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200 border-blue-500/30',
    badge: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  },
  image: {
    icon: Image,
    outline: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 border-emerald-500/30',
    badge: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  },
  audio: {
    icon: Music,
    outline: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200 border-purple-500/30',
    badge: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200',
  },
  text: {
    icon: AlignLeft,
    outline: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 border-sky-500/30',
    badge: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  },
  document: {
    icon: FileText,
    outline: 'bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-200 border-gray-500/30',
    badge: 'bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-200',
  },
};

export function mergeContentTypeChrome(partial?: ContentTypeChromeInput): ContentTypeChrome {
  if (!partial) return DEFAULT_CONTENT_TYPE_CHROME;
  const overrides = Object.entries(partial).flatMap(([type, patch]) =>
    patch ? [[type, { ...resolveContentTypeVisual(DEFAULT_CONTENT_TYPE_CHROME, type), ...patch }]] : [],
  );
  return { ...DEFAULT_CONTENT_TYPE_CHROME, ...Object.fromEntries(overrides) };
}

export function resolveContentTypeVisual(chrome: ContentTypeChrome, type: ContentType): ContentTypeVisual {
  if (!Object.prototype.hasOwnProperty.call(chrome, type)) return chrome.document;
  return chrome[type] ?? chrome.document;
}
