# Publikit website

The Publikit product site includes guides, package references and live examples. The private workspace package `@publikit/web` stays out of npm releases. Its source is [MIT licensed](./LICENSE).
See the [documentation license](../../LICENSE-DOCS.md) and [brand guidelines](../../brand/USAGE.md).

```bash
bun run dev        # http://localhost:6622
bun run test
bun run typecheck
```

## Product site

Review the [site map](../../docs/website.md), [documentation](http://localhost:6622/docs/)
and [component examples](http://localhost:6622/docs/ui/button/). Run `bun run build` to generate
the static site and check internal links. Run `bun run test:site` for browser checks
and `bun run preview` to inspect that build. After catalog generation, run
`bun run test:dev` to verify React interactions on the development server.

## Agent

Open [Agent](http://localhost:6622/examples/agent/) and run the examples with the keyboard or pointer.
The left side contains the live application and a proposed call. The right side shows the public
state, permitted actions and verified before and after values. Try the same filter twice, move a
card and compare a read-only board. Navigation uses links. Editing a draft leaves submission blocked.

The [agent bridge](../../packages/ui/docs/AGENT.md) runs with a separate host for each session. No model, network
service or browser tool registration is required. In this directory, run
`bun run build && node ../../scripts/test-agent.mjs` to build and test the demo in Chromium.

## Generate

Open [Generate](http://localhost:6622/examples/generate/) to explore [read-only reports](../../packages/generative/README.md).
Choose a request and replay a synthetic JSON response. Edit the layout and replay it
to see how the validator handles unknown sources or invented values. The slow stream can be cancelled.
Connection loss and version mismatch keep the saved summary visible. Revoking access hides the data.
The demo runs locally without a model, credentials or a network service.

Run `bun run build && node ../../scripts/test-generate.mjs` here for a production build and browser checks.
Set `PUBLIKIT_BROWSER=msedge` to use Edge. The default browser is Playwright Chromium.

## Field journal

[Field journal](http://localhost:6622/examples/field-journal/) combines agent filtering, a detail drawer and
read-only report generation. Open **Agent view**, choose **Coast**, then **Coast paths**.
Use **Response tests** to finish a delayed response after editing the search. Switch collections
to start a fresh session. The [standalone consumer](../../examples/field-journal/README.md)
shares this screen and has its own Vite entry and stylesheet.

## How it is built

| Part | Path | Role |
| --- | --- | --- |
| Pages | [site/pages](./site/pages/) | Static routes, reference HTML, search index and translated guides |
| Catalog | [Generator](../../scripts/site-catalog.mjs) | Shared package metadata, API tables, stories and source files |
| Examples | [Examples](./site/Examples.astro) | Show all usages in order, with a separate source panel per example |
| Header | [Preview controls](./site/PreviewControls.tsx) | Apply locale, direction, viewport and comparison to all visible examples |
| Frame | [src/frame](./src/frame/) | Load the selected demo inside its own viewport |
| Tests | [src/__tests__](./src/__tests__/) | Check coverage, metadata and rendering with Bun |

The frame address is `/frame/?demo=<package>/<name>[&story=<story name>]#theme=…&dir=…&locale=…`.
The fragment lets the surrounding page change display settings without remounting a story.

## Writing a demo

Paths in this section are relative to the Publikit directory. See the [catalog](../../catalog/) for existing stories.

```tsx
// catalog/demos/ui/button.demo.tsx
import { Button } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Variants() {
  return <Button variant="outline">Save</Button>;
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Button',
  description: 'The action control.',
  covers: ['Button'],
  stories: [{ name: 'Variants', render: Variants }],
});
```

- **File**: `catalog/demos/<package folder>/<kebab-name>.demo.tsx`. Use a stable slug for documentation links. Add Turkish and Arabic introductions to [the site translations](./site/content/summaries.ts).
- **Place**: a `ui` demo goes in one category in `catalog/kit/catalog.ts`; a demo of
  another package is listed under its package on its own.
- **`entry`**: the import path the components come from (`@publikit/ui`,
  `@publikit/ui/chart`, …). All entries are listed in `catalog/kit/entries.ts`.
- **`covers`**: the exports of `entry` the demo renders. Parts of one family
  (`Dialog`, `DialogContent`, `DialogTitle`, …) go in one demo.
- **Stories** are React components, so they hold their own state. Write each as a
  top-level `function Name() { … }` and pass it as `render: Name`. The Code tab
  follows TypeScript bindings and shows each file separately, including local
  types, constants and supporting modules. Give each helper module a unique
  basename within an example. Keep dependencies explicit. Example locales and
  routing use local data. Backticks in a description render as code.
- **API table**: comes from the export's props type. Document a prop with a
  JSDoc comment on its declaration; a default written in the destructuring
  (`{ size = 'md' }`), as `@default`, or in a cva `defaultVariants` shows in the table. Aim for: every
  variant and size, the states (disabled, invalid, loading, empty, overflowing
  content), and one composition that looks like real use. Give a story a
  `description` only when the name does not say what it shows.
- **`kind: 'foundation'`** marks a page about tokens and conventions (Colors,
  Typography, Radius, Shadows, Motion, Direction) instead of a part or component:
  it covers no export and shows no import line.
- **`kind: 'recipe'`** composes more than one package and lives in
  `catalog/demos/recipes/`. List it in `RECIPES` in `catalog.ts`. `entry` is the
  package whose API table is shown; `imports` lists every package the copied
  example needs. The component's own demo still has to show each variant.
- **`height`** gives a full-height layout (a view, a board, a sidebar) a box of that many pixels on the page, without
  preview padding. The story fills it with `h-full`.
- **`fixed: true`** marks a story with elements fixed to the viewport (a tray, a bottom bar). Its box takes the place
  of the viewport, so they stay inside the example. Set `height` too.
- **`onDemand: true`** marks a story that opens a popup or takes the focus as soon as it mounts. The page shows a button that mounts it.
  A drawer or dialog needs no flag: start it closed and give the story a button.
- **Locale and direction**: a component that takes a locale as a prop reads it
  from `usePreviewEnv()` (`dateLocale` is the date-fns locale), so the
  toolbar drives it. Direction and theme are set on the document; a story does
  nothing for them.
- **Content**: English, realistic, short. No network: use `placeholderImage()`
  for pictures and local arrays for data.
- **Imports**: the Publikit packages through their public entries, `lucide-react`,
  `date-fns`, `recharts`, and `../../kit`. Keep imports independent of host
  applications and package internals.

A demo shows the component as it is. If a story needs a workaround to look
right, the component has a defect: fix the component, or leave the story plain
so the defect stays visible.

## What the tests enforce

- `coverage.test.ts`: every component a package entry exports is in the `covers`
  of some demo; every name in `covers` exists; a demo sits in the folder of its
  package (a recipe sits in `recipes/`); every package folder has an entry. An export that renders nothing
  goes in `NOT_VISUAL` there, with the reason. Every `ui` demo sits in exactly
  one catalog category, and every package has a description.
- `source.test.ts` checks all story entry points and local helper files.
- `api.test.ts`: every UI export a demo covers has an API table; defaults
  (destructured, `@default` and cva `defaultVariants`) and descriptions come through.
- `demo-index.test.ts`: what search knows about a demo (title, description,
  `covers`, story names) is what the demo module says. Write those as literals
  in the `defineDemo` call.
- `tokens.test.ts` verifies the colour mappings in both Publikit themes.
- After building, run `node ../../scripts/test-themes.mjs` to test saved preferences, theme switching and RTL in Chromium.
- `render.test.tsx`: every story mounts in jsdom without throwing, without a
  UI SDK development warning, and without a serious or critical axe violation
  (contrast is skipped in jsdom; the Colors demo shows the ratios). How a story
  looks is checked in the browser.
- `variants.test.ts`: a `@publikit/ui` component whose `variant` prop is a closed
  set of strings is mentioned, each value, in the demo that covers it.
