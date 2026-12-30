# Migrating to Publikit 2.x

Use this guide for older npm installations and applications built against earlier source snapshots. Check the sections for the packages you use. Some changes only affect source consumers. A changelog heading does not establish that a build was published.

## Choose one release

1. Save the working dependency manifest, lockfile, CSS entry and any local skill edits. Keep the last working archives or pinned source commit available for rollback. Removed registry versions may be impossible to reinstall.
2. Use Node 24 or later and ESM imports. React packages require React 19.2 or later. Match React DOM and the React types to your React version. Check the peer ranges in each package README. The UI requires Tailwind CSS v4 and Lucide React 1. Only the chart entry needs Recharts 3.
3. Pick one available 2.x version for every direct Publikit dependency, including the optional CLI. Copy the exact install commands from the matching package READMEs. Keep your project's npm, pnpm or Bun lockfile. For preview archives, install the matching dependency closure together. For a Bun source workspace, pin a single checkout and use `workspace:*` throughout. Remove old aliases, source-path imports and duplicate SDK overrides.
4. Install and verify in the application package. In a monorepo, declare `@publikit/cli` directly in each package that uses the project skill. A hoisted binary alone does not make it a local dependency.

## Replace legacy entry points

| Old application code | Use in 2.x |
| --- | --- |
| `@publikit/base` | Replace the dependency and component imports with `@publikit/ui`. Replace old CSS imports with the public style entries below. Import `cn` from `@publikit/utils`. |
| `@publikit/hooks/use-mobile` | Import `useIsMobile` from `@publikit/hooks`. |
| `useScrollableContainer` | Pass the mounted element to `useScrollOverflow(element)`. Add `useScrollRestoration(element, { storageKey })` only for saved positions. |
| `@publikit/utils/cn`, `/async`, `/error`, `/format` | Use named imports from `@publikit/utils`. Replace CommonJS entry points with ESM. |
| `getDateKey` and custom grouping | Choose the calendar day and time zone in the host. Handle the `upcoming` result from `getDateGroup` in your translations. |

```ts
import { useIsMobile, useScrollOverflow, useScrollRestoration } from '@publikit/hooks';
import { cn, debounce, formatBytes, getErrorMessage } from '@publikit/utils';
```

## Move styles into one mounted entry

Start with the shared UI when your package depends on it. Keep the layer order first and load Tailwind once. Insert other packages' style entries in dependency order after UI styles. Use the optional palette only when your application needs the default tokens.

```css
@layer ui-sdk, theme, base, publikit, components, utilities;
@import "tailwindcss";
@import "@publikit/ui/styles.css";
@import "@publikit/ui/palette.css";
@custom-variant dark (&:where(.dark, .dark *));
```

Run the local `publikit styles` command to preview the combined list. Merge overlapping imports once. Declare packages imported by the app directly if the resolver hides transitive dependencies. Remove old scans into package source folders once the new entries are mounted. Each package registers its own sources. Keep application scans and custom tokens. Check production CSS, dark mode, RTL and a popup rendered outside the app root.

## Map theme values

Keep `@publikit/ui/styles.css` mounted when supplying your own palette. It includes the theme mappings. Supply raw HSL channels in both `:root` and `.dark`. For example, use `--primary: 243 75% 59%`. The theme wraps the channels in `hsl()` for `--color-primary`. Pair each surface with its foreground, including `--background` and `--foreground`, `--primary` and `--primary-foreground`, and `--popover` and `--popover-foreground`. Supply a length for `--radius`. Start from the installed `@publikit/ui/palette.css` for the full token set.

Use ESM imports from the export map and remove CommonJS `require()` calls for Publikit. Select `moduleResolution: "Bundler"` for a bundled application or pair `module` and `moduleResolution` as `"NodeNext"` in a Node ESM project. Check the production build after replacing deep imports.

## Update the interface

| Package | Changes to make |
| --- | --- |
| `@publikit/ui` | Replace `asChild` with `render`, for example `<DialogTrigger render={<Button />} />`. Use `Drawer` for sheet panels, `AnimatedWidth` for `MorphWidth`, and `FloatingToolbar` for the former floating toolbar. Pass pagination counts explicitly. Review `UiLabels` for table and date labels. Use `@publikit/ui/chart` for charts. |
| `@publikit/views` | Replace `ViewRenderer` with the chosen layout. Replace `InboxItem` with `renderItem`, `getItemLabel` and separate `renderActions`. Keep detail state in the host and compose `ExpandableDrawer` from UI. Pass bulk actions to `ViewSelectionBar`. Confirm opening a record preserves checked rows. |
| `@publikit/media` | Render `MediaCard`, `ContentDetail` and `MediaStage` in the host. Use `ItemControlProps` from UI for the primary control. Install only the Video.js providers you use. |
| `@publikit/activity` | Compose the timeline and composer from parts. Supply translations through `ActivityLabels`. Use `onValueChange` for the comment edit form. |
| `@publikit/bottomnavigation` | Import `BottomNavigation` from its own package. Reserve space using `--bottom-navigation-inset` and check the safe area on mobile. |
| `@publikit/navigationrail` | Supply destinations in display order and configure editing through `config.customization`. Handle optimistic changes and failed saves in the host. |
| `@publikit/filtersbar` | Use `select` and `multiSelect` items in place of dropdown filters. Restore the layout with `config.initialLayout` and persist `config.onLayoutChange` in the host. |
| `@publikit/rulebuilder` | Check saved operators against the current field types. Store numeric ranges as `[min, max]`. Test incomplete rules with strict evaluation before restoring saved filters. |
| `@publikit/timeline` | Compare UTC calendar days, treat the window end as exclusive and move legend text to `slots.legend`. Remove the old `TimelineToolbar` import. |
| `@publikit/gridlayout` | New package with nothing to replace. The package README maps react-grid-layout names and saved layouts. |
| `@publikit/filebrowser` | Replace `FileBrowserPanel` with `FileBrowser` and its parts. Fetch folders and handle cancellation in the host. Set `confirmDisabled` on the root. Use `FileBrowserCrumb` for breadcrumb data. |
| `@publikit/imagepicker` | Replace `ImagePickerButton` with `ImagePicker` and its trigger or a controlled `ImagePickerDialog`. Supply an upload callback, honor its abort signal and revoke host-owned preview URLs in the host. |
| `@publikit/colorpicker` | Compose `ColorPicker` with children in place of `variant`. Store the hexadecimal value from `onChange`, including the alpha channel when present. |
| `@publikit/live-activity` | Scope publishers and presenters to the active session with `scopeKey`. Verify account changes clear prior peeks, countdowns and callbacks. |
| `@publikit/dynamicbar` | Compose the capsule and expanded panel with the same activity provider. Replace `dynamicBarPanelSurfaceClassName` with `dynamicBarPanelGlowClassName`. Pass only the optional class name to `dynamicBarPanelPopupClassName`. |
| `@publikit/liquid-glass` | Standalone glass needs no UI palette. Supply a readable CSS fallback and test reduced motion and WebGL context loss. |
| `@publikit/block-editor` | Use the public `@publikit/block-editor/pack-kit` entry for extensions. Recheck media commands and editor storage against the installed declarations. Use `styles.css` for the editor and `styles/editor.css` for static HTML alone. |
| `@publikit/generative` | Use `@publikit/generative/schema` and JSON reports. Remove experimental OpenUI imports. Authorize sources in the host, refresh the request scope when permissions change and hide stale results. |

## Verify and recover

If the CLI is installed, use your local launcher from the package that declares it.

| Manager | Preview styles | Check the application |
| --- | --- | --- |
| npm | `npm exec --offline --no -- publikit styles` | `npm exec --offline --no -- publikit doctor --json` |
| pnpm | `pnpm exec publikit styles` | `pnpm exec publikit doctor --json` |
| Bun | `bun run publikit styles` | `bun run publikit doctor --json` |

For an existing project skill, run `publikit skill check --json` with the same launcher. On `SKILL_OUTDATED`, run `publikit skill update`, review the diff and check again. Preserve local edits on a conflict. Use `publikit skill install` for a new skill. Runtime agent actions still require explicit authorization, argument checks and session cleanup in the host.

Run the application's type checks, tests and production build. Test keyboard focus, selection, translations and any persisted records. If a check fails, restore the prior application code, dependency set, lockfile, styles and skill together. Reinstall from the saved sources and repeat the same checks.
