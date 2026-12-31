/**
 * Where each demo sits in the navigation. Kept apart from the demo files so the
 * sidebar and search can be drawn without loading every demo module. The
 * coverage test checks that every demo has a place here and that every entry
 * names a demo that exists.
 *
 * Terms (part, component, package): the Publikit README.
 */

export interface Category {
  id: string;
  title: string;
  /** One line for the overview page. */
  description: string;
  /** Demo ids (`<folder>/<slug>`), in reading order. */
  demos: readonly string[];
}

export interface PackageInfo {
  /** The folder in the Publikit source tree. */
  folder: string;
  title: string;
  name: string;
  description: string;
}

/**
 * `@publikit/ui` demos, grouped by what they are for.
 * Foundations are tokens and labels; the rest mix parts and composed components.
 */
export const UI_CATEGORIES: readonly Category[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    description:
      'Colour, type, radius, elevation, motion, direction and `UiLabels`: what every part and component reads.',
    demos: [
      'ui/colors',
      'ui/typography',
      'ui/radius',
      'ui/shadows',
      'ui/motion',
      'ui/direction',
      'ui/ui-labels',
    ],
  },
  {
    id: 'actions',
    title: 'Actions',
    description: 'Action parts and the toolbars that compose them.',
    demos: [
      'ui/button',
      'ui/toggle',
      'ui/toggle-group',
      'ui/multi-toggle',
      'ui/stretched-button',
      'ui/toolbar',
      'ui/action-toolbar',
      'ui/floating-toolbar',
      'ui/item-actions',
      'ui/quick-actions-bar',
      'ui/kbd',
    ],
  },
  {
    id: 'forms',
    title: 'Forms',
    description: 'Field parts, composed pickers and the labels that name them.',
    demos: [
      'ui/field',
      'ui/label',
      'ui/input',
      'ui/textarea',
      'ui/password-input',
      'ui/number-input',
      'ui/number-scrubber',
      'ui/otp-input',
      'ui/date-input',
      'ui/time-input',
      'ui/file-input',
      'ui/search-input',
      'ui/tag-input',
      'ui/select',
      'ui/multi-select',
      'ui/listbox',
      'ui/tree-select',
      'ui/cascader',
      'ui/checkbox',
      'ui/radio-group',
      'ui/switch',
      'ui/slider',
      'ui/color-picker',
      'ui/rating',
      'ui/date-picker',
      'ui/calendar',
      'ui/language-selector',
      'ui/image-cropper',
    ],
  },
  {
    id: 'overlays',
    title: 'Overlays',
    description: 'Dialog, drawer, menu, popover and toast parts, plus composed drawers and layers.',
    demos: [
      'ui/dialog',
      'ui/alert-dialog',
      'ui/drawer',
      'ui/expandable-drawer',
      'ui/popover',
      'ui/hover-card',
      'ui/tooltip',
      'ui/info-tooltip',
      'ui/dropdown-menu',
      'ui/context-menu',
      'ui/command',
      'ui/trigger-menu',
      'ui/toast',
      'ui/persistent-layer',
    ],
  },
  {
    id: 'navigation',
    title: 'Navigation',
    description: 'Parts and components for moving between pages and within one.',
    demos: [
      'ui/page-header',
      'ui/breadcrumb',
      'ui/tabs',
      'ui/pagination',
      'ui/navigation-menu',
      'ui/nav-item',
      'ui/tray-bar',
    ],
  },
  {
    id: 'data-display',
    title: 'Data display',
    description: 'Parts that show people, status, records, media and time.',
    demos: [
      'ui/avatar',
      'ui/avatar-group',
      'ui/badge',
      'ui/pill',
      'ui/marker',
      'ui/card',
      'ui/work-item-card',
      'ui/stat-card',
      'ui/catalog-card',
      'ui/template-gallery',
      'ui/table',
      'ui/data-table',
      'ui/tree',
      'ui/chart',
      'ui/carousel',
      'ui/blur-image',
      'ui/live-timestamp',
    ],
  },
  {
    id: 'reorder',
    title: 'Reorder',
    description: 'Parts for dragging and keyboard reordering of lists, trees and drop targets.',
    demos: ['ui/sortable-list', 'ui/sortable-lists', 'ui/sortable-tree', 'ui/drag-drop'],
  },
  {
    id: 'chat',
    title: 'Chat',
    description: 'Message parts for conversations: bubbles, attachments, reactions and scroll.',
    demos: [
      'ui/attachment',
      'ui/bubble',
      'ui/message',
      'ui/message-scroller',
      'ui/reaction-chips',
    ],
  },
  {
    id: 'feedback',
    title: 'Feedback',
    description: 'Status, progress and empty or loading states.',
    demos: [
      'ui/alert',
      'ui/progress',
      'ui/progress-ring',
      'ui/skeleton',
      'ui/loading-state',
      'ui/empty-state',
      'ui/pull-to-refresh-indicator',
    ],
  },
  {
    id: 'layout',
    title: 'Layout',
    description: 'Structure, scrolling and resizing parts.',
    demos: [
      'ui/accordion',
      'ui/collapsible',
      'ui/separator',
      'ui/resizable',
      'ui/scroll-area',
      'ui/virtual-list',
      'ui/animated-width',
    ],
  },
];

/**
 * Every Publikit package the website knows about (for descriptions and
 * coverage). Navigation places `ui` under UI categories, `hooks` / `utils`
 * under Libraries, and the rest under Packages — see `navigation()` in
 * `registry.ts`.
 */
export const PACKAGES: readonly PackageInfo[] = [
  {
    folder: 'ui',
    title: 'UI',
    name: '@publikit/ui',
    description: 'Shared parts on UI SDK, and the components built from them.',
  },
  {
    folder: 'views',
    title: 'Views',
    name: '@publikit/views',
    description: 'Card, list, board, inbox, activity, calendar and table layouts over any item with an id.',
  },
  {
    folder: 'media',
    title: 'Media',
    name: '@publikit/media',
    description: 'Content items and their media: cards, a detail panel, a multi-media preview and video players.',
  },
  {
    folder: 'block-editor',
    title: 'Block editor',
    name: '@publikit/block-editor',
    description: 'A TipTap block editor the host extends with packs, AI, collaboration and translations.',
  },
  {
    folder: 'generative',
    title: 'Generative UI',
    name: '@publikit/generative',
    description: 'Verified, read-only reports using host data.',
  },
  {
    folder: 'filtersbar',
    title: 'Filters bar',
    name: '@publikit/filtersbar',
    description: 'A configurable filter bar with reorderable filters and custom rule filters.',
  },
  {
    folder: 'rulebuilder',
    title: 'Rule builder',
    name: '@publikit/rulebuilder',
    description: 'Condition groups for filters and queries.',
  },
  {
    folder: 'gridlayout',
    title: 'Grid layout',
    name: '@publikit/gridlayout',
    description: 'A grid of items people move and resize by dragging or with the keyboard.',
  },
  {
    folder: 'timeline',
    title: 'Timeline',
    name: '@publikit/timeline',
    description: 'A day-based timeline grid with drag and keyboard rescheduling.',
  },
  {
    folder: 'activity',
    title: 'Activity',
    name: '@publikit/activity',
    description: 'A comments and activity timeline with a composer, mentions and edit / delete.',
  },
  {
    folder: 'bottomnavigation',
    title: 'Bottom navigation',
    name: '@publikit/bottomnavigation',
    description: 'A mobile bottom bar with a pinned home item and a scrolling list.',
  },
  {
    folder: 'navigationrail',
    title: 'Navigation rail',
    name: '@publikit/navigationrail',
    description: 'A desktop navigation rail with overflow, pinning and reordering.',
  },
  {
    folder: 'colorpicker',
    title: 'Color picker',
    name: '@publikit/colorpicker',
    description: 'A colour picker on the UI SDK color picker, with palettes and contrast guidance.',
  },
  {
    folder: 'imagepicker',
    title: 'Image picker',
    name: '@publikit/imagepicker',
    description: 'Pick an image from presets or an upload, then crop it.',
  },
  {
    folder: 'filebrowser',
    title: 'File browser',
    name: '@publikit/filebrowser',
    description: 'A file and folder browser panel for pickers.',
  },
  {
    folder: 'dynamicbar',
    title: 'Dynamic bar',
    name: '@publikit/dynamicbar',
    description: 'Compact live chrome: a capsule, a clock and an expandable panel.',
  },
  {
    folder: 'liquid-glass',
    title: 'Liquid glass',
    name: '@publikit/liquid-glass',
    description: 'WebGL2 glass that bends and frosts the page behind an element.',
  },
  {
    folder: 'live-activity',
    title: 'Live activity',
    name: '@publikit/live-activity',
    description: 'An app-wide bus for ongoing work, peeks and countdowns.',
  },
  {
    folder: 'hooks',
    title: 'Hooks',
    name: '@publikit/hooks',
    description: 'Reusable React hooks: media queries, timers, scroll and draft state.',
  },
  {
    folder: 'utils',
    title: 'Utils',
    name: '@publikit/utils',
    description: 'Framework-free helpers: `cn`, formatting, dates, async and locale.',
  },
];

/**
 * Compositions across packages. They live in `catalog/demos/recipes/` and are not
 * a package: each one shows how a host puts the pieces together.
 */
export const RECIPES: Category = {
  id: 'recipes',
  title: 'Compositions',
  description: 'Packages used together the way a host does: a filter over a list, a create drawer, one navigation list, an editor host.',
  demos: [
    'recipes/filtered-list',
    'recipes/switch-layout',
    'recipes/create-drawer',
    'recipes/shared-navigation',
    'recipes/editor-host',
    'recipes/list-detail',
    'recipes/filtered-summary',
    'recipes/read-only-kanban',
    'recipes/generated-report',
  ],
};

export function findPackage(folder: string): PackageInfo | undefined {
  return PACKAGES.find((item) => item.folder === folder);
}
