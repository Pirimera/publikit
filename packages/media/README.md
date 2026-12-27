# @publikit/media

Content items and their media: a card, a detail panel, a media stage and
Video.js players. The layouts that list them are
[`@publikit/views`](../views/README.md).

Pass `state.controlProps` to `MediaCard` from a record layout. Use `ItemControlProps` from `@publikit/ui` for a custom title control. It replaces the former `MediaCardControlProps` type.

| Export | What |
|--------|------|
| `MediaCard` | A content item as a card. `variant="full"` (default) plays the media over byline, details, title, tags and inline actions; `variant="tile"` is a still poster with size and resolution, for dense grids, rows and boards. Compound: `MediaCard.Root`, `.Media`, `.Poster`, `.Body`, `.Meta`, `.TechMeta`, `.Title`, `.Tags`, `.Actions`. |
| `ContentDetail`, `ContentActions` | The reading panel for one item and its verbs. Compound: `ContentDetail.Root`, `.Header`, `.Media`, … |
| `MediaStage` | The playable media of a card or detail panel: one item, or a carousel of several. Compound: `MediaStage.Root`, `.Viewport`, `.Badge`, `.Dots`, `.Counter`, `.Thumbnails`. One tile of the viewport is internal. `compactControls` chooses which video bar the tile mounts. |
| `VideoPlayer`, `VideoThumbnail` | One player. Mount `VideoPlayer.CompactControls` or `VideoPlayer.Controls` as children; `playOnHover` plays while the pointer is over it. An empty `src` is a still placeholder. `VideoThumbnail` grabs a frame from a file. |
| `MediaBadges`, `extractMediaCounts`, `hasAnyMedia` | Count an item's `media` by kind and show the counts |
| `resolveMediaBlurImage`, `DEFAULT_MEDIA_IMAGE_SIZES` | Turn a `resolveImage` result into `BlurImage` props |
| `DEFAULT_CONTENT_TYPE_CHROME`, `mergeContentTypeChrome`, `resolveContentTypeVisual` | Icon and badge colours per content type |
| `DEFAULT_*_LABELS` | English copy of each component, to spread under a translation |

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `@videojs/react` | This package | Apache-2.0 | Player state, media elements and controls |
| `@videojs/hlsjs-video` | The app, optional | Apache-2.0 | HLS streams |
| `@videojs/dash-video` | The app, optional | Apache-2.0 | DASH streams |
| `@videojs/mux-video` | The app, optional | Apache-2.0 | Mux |
| `@videojs/cloudflare-video` | The app, optional | Apache-2.0 | Cloudflare Stream |
| `@videojs/youtube-video` | The app, optional | Apache-2.0 | YouTube |
| `@videojs/vimeo-video` | The app, optional | Apache-2.0 | Vimeo |
| `@videojs/wistia-video` | The app, optional | Apache-2.0 | Wistia |
| `@videojs/twitch-video` | The app, optional | Apache-2.0 | Twitch |
| `@videojs/tiktok-video` | The app, optional | Apache-2.0 | TikTok |
| `@videojs/spotify-audio` | The app, optional | Apache-2.0 | Spotify |
| `lucide-react` | The app | ISC | Icons |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Content items

`ContentItem` is what the card and the detail panel read: `id`, `name` /
`title`, `type`, `thumbnail`, `media`, `tags`, `size`, `resolution`,
`createdAt`, `location`, `source` (who it comes from, shown as a byline) and
host `metadata`.

- `type` is one of `video`, `image`, `audio`, `text`, `document`, or a kind of
  the host's own. Give a host kind its icon and colours through
  `contentTypeChrome={{ news: { icon: Newspaper, badge: '…', outline: '…' } }}`;
  an unknown kind looks like `document`.
- `MediaBadges` counts come from `extractMediaCounts(item)`; with
  `showTextOnlyIcon` an item without media shows a text icon instead.
- `ContentActions` / `ContentDetail` show the shared verbs (create from it,
  edit, mark used, flag, save, delete, open the source) when their handler is
  set. The host adds its own with `extraActions` (`ActionToolbarItem`s from
  `@publikit/ui`), placed before delete.

## What the host passes

Each component takes what it shows, with English and
neutral defaults:

- `labels` / `mediaLabels` / `videoLabels`: a partial of that component's labels.
- `formatRelative` / `formatAbsolute`: dates ("2 hours ago", tooltip date).
- `resolveImage`: optional CDN resize, `(src, preset, widths?) => { src, srcSet } | null`.
- `contentTypeChrome`: icons and colours per content type.

## Playback and network access

Files work with `@publikit/media` alone. `VideoPlayer` accepts `kind="audio"` for an opaque file URL.
A card and a detail panel prefer `item.media`, then use the item's own URL or still.
Only the active slide mounts a player. Native playback requests `preload="none"`, a browser hint.
A poster, a default caption file and a nearby `VideoThumbnail` can still make requests.
Pass a thumbnail to avoid frame extraction. Cross-origin capture needs CORS.

Give the player or media item a WebVTT track, for example
`tracks={[{ src: '/captions.tr.vtt', srcLang: 'tr', label: 'Türkçe', kind: 'subtitles' }]}`.
For a cross-origin track set `crossOrigin="anonymous"` and enable CORS on both the media and the track.
These options apply to native files. External players manage their own tracks.

### Enabling an external engine

Previously all ten engines shipped together. A recognized streaming or service URL now shows
a still until its engine is registered. To enable YouTube, install `@videojs/react@10.10.0`
and `@videojs/youtube-video@10.10.0` in the host and wrap the relevant subtree.

```tsx
import { lazy, type ReactNode } from 'react';
import { MediaEnginesContext, type MediaEngines } from '@publikit/media/engines';

const engines = {
  youtube: lazy(() => import('@videojs/react/media/youtube-video')
    .then(module => ({ default: module.YouTubeVideo }))),
} satisfies MediaEngines;

export function Playback({ children }: { children: ReactNode }) {
  return <MediaEnginesContext value={engines}>{children}</MediaEnginesContext>;
}
```

Other keys are `hls` (HlsJsVideo), `dash`, `mux`, `cloudflare`, `vimeo`, `wistia`,
`twitch`, `tiktok` and `spotify` (SpotifyAudio). Keep all installed Video.js versions aligned.
An enabled engine can contact its service as soon as it mounts. Gate registration on consent
where needed. The map controls recognized engines. Validate arbitrary file and poster URLs in the host.

Compact video controls preview on mouse hover. Touch and audio require explicit playback.
`onMediaClick` activates stills. Playback controls handle their own events.
The autoplay switch reports a preference to the host, which controls the queue.

## Selection and slots

- `MediaCard` takes a view's item state as is: `<MediaCard item={item} {...state} />`
  (`selected`, `onSelect`, `controlProps`). With `onSelect` the title is a
  `StretchedButton` (`data-slot="media-card-control"`). In `full` it covers the
  text under the media, so the player controls stay usable; a `tile` is
  selected as a whole. Actions are siblings of the button, never inside it.
- `MediaCard` slots: `overlay` (drawn over the card, e.g. a summary on hover),
  `badges` before the tags with `excludeTags`, `toneClassName` (literal
  `border-*` / `bg-*` classes for the item's state; selection overrides the
  border), `actions` / `actionsOptions`.
- `ContentDetail`: `renderRichBody` for rich (`tiptap`) bodies.

Supply translated labels from the same source as your view controls.
