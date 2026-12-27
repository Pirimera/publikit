# Publikit website

The [website](../apps/web/) combines the product introduction, documentation and live examples. Run these commands in `apps/web` with workspace dependencies
installed. Use the Node and Bun versions in the [development guide](./development.md).

| Command | Purpose |
| --- | --- |
| `bun run dev` | Generate catalog data and start the local site on port 6622 |
| `bun run typecheck` | Check the React demo frame and Astro pages |
| `bun run test` | Exercise demo coverage, source extraction, types and rendering |
| `bun run build` | Generate `dist/` and verify internal links, source files and CLI targets |
| `bun run preview` | Serve the static build locally |
| `bun run test:site` | Check the built site with Playwright and axe |
| `bun run test:dev` | Open the development frame, inspect its source and verify a local agent action |

Use Playwright Chromium or set `PUBLIKIT_BROWSER=msedge` to use an installed
Edge browser. No domain, credentials or model access is required.

## Page map

English uses the root path. Prefix a path with `/tr` for Turkish or `/ar` for
Arabic. The [site map](http://localhost:6622/sitemap/) lists the pages.
`/sitemap.json` is the corresponding inventory of paths, independent of any
deployment domain. Page descriptions and the sharing image are available in
the generated HTML. Configure absolute sharing URLs and a search-engine XML
sitemap when the public origin is confirmed.

| Page | Visitor task |
| --- | --- |
| [Overview](http://localhost:6622/) | Select dates and try a locally verified agent action |
| [Documentation](http://localhost:6622/docs/) | Choose npm, pnpm or Bun for installation, then review Tailwind layers, themes, accessibility, languages and package exports |
| [Agents](http://localhost:6622/docs/agents/) | Choose the project's local CLI launcher, install or check the skill, inspect recipes and grant scoped actions |
| [Generative UI](http://localhost:6622/docs/generative-ui/) | Validate a layout, bind data and handle an interrupted response |
| [Agent actions](http://localhost:6622/examples/agent/) | Try approved and denied actions and check the observed state |
| [Report generator](http://localhost:6622/examples/generate/) | Replay recorded JSON responses with synthetic data |
| [Field Journal](http://localhost:6622/examples/field-journal/) | Filter notes, verify an agent action and generate a report from those records |

## Reading and testing examples

The [Button reference](http://localhost:6622/docs/ui/button/) shows every usage
in catalog order. The page contents link to individual examples and the API.
Each example has its own source panel and a link to a standalone preview.
For a multi-file example, copy the files into the same folder. Opening the
source preserves the state of the preview.

Use the **site header** to change the preview language, direction and viewport
for the entire page. Compare light and dark themes or both reading directions.
The site language and theme remain independent. On small screens open the
settings button in the header. The browser remembers the choices on other
pages. Reset restores the site defaults.

Astro generates the navigation, reference text and API tables as HTML. Standard
catalog examples, Agent actions, the report generator and Field Journal mount as
React components on the page itself. Popups open in the browser's top layer
from where they are declared, so they follow the language and direction of the
example. The site uses an iframe in two cases, both chosen by the reader: a
fixed viewport width, because media queries need a real viewport, and the second
side of a comparison, because the same example twice in one document would share
element IDs. Switching modes can restart an example.

Use the sidebar to browse components or type an ID such as `ui/input`.
Ctrl+K or ⌘K searches components, guides and individual examples. Enter opens
the first result. Escape returns focus to the trigger. The documentation
index also supports filtering by package.

Share a heading link such as [Button sizes](http://localhost:6622/docs/ui/button/#ui-button-2).
Existing `?example=` links select the matching section. The
[interactive calendar](http://localhost:6622/docs/ui/calendar/) keeps its
selection mode, month and ISO dates in the URL.

## Sources and checks

- [Routes](../apps/web/site/routes.ts) define one static page tree. Older shared
  fragment links for demos, Agent, Generate and Field Journal resolve to the new
  pages. Existing frame links retain their query and presentation settings.
- [Catalog generation](../scripts/site-catalog.mjs) collects the serialized
  manifests and portable source files from the [archive writer](../scripts/catalog/).
  Local build versions describe test archives. Show install commands only
  for available, verified releases. Rebuild after changing package metadata.
- [Localized content](../apps/web/site/content/) owns the guides, interface
  labels and Turkish and Arabic introductions. Public API identifiers,
  source comments, technical descriptions and story names keep their catalog
  spelling. In Arabic, code and ISO dates use left-to-right layout.
- [Astro](../apps/web/astro.config.mjs) renders guides, prop tables, example
  links and package details as static HTML. React handles interaction.
  The [frame](../apps/web/src/frame/) loads only the requested demo or tool.
  Tailwind v4 uses the public package styles, with separate entries for the
  website and frame.
- [Build checks](../scripts/check-site.mjs) resolve page links, fragments,
  sharing images, generated sources and CLI targets. The
  [installed catalog check](../scripts/test-catalog.mjs) compares every
  manifest and example file with a fresh consumer installation. The
  [browser suite](../scripts/test-site.mjs) checks navigation, localization,
  accessibility, clipboard behavior, error recovery and keyboard interactions.
  Agent, Generate, themes and Field Journal have their own browser exercises.
