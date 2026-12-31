# External packages

Publikit code is [MIT](../LICENSE) and its documentation is [CC BY 4.0](../LICENSE-DOCS.md).
This page lists the third-party packages the libraries use, why each one is there
and its license. Version ranges live in each package manifest. The README of a
package has the same list for that package alone. `bun run test:contracts` fails
when a manifest, a README and this page disagree.

## Used by the libraries

| Package | License | Used by | Why |
|---|---|---|---|
| `react`, `react-dom` | MIT | Every package except `cli` and `utils` (`hooks` needs only `react`) | Component runtime, installed by the app |
| `@ui-sdk/core`, `@ui-sdk/react` | Apache-2.0 | `activity`, `colorpicker`, `gridlayout`, `timeline`, `ui`, `views` | Behaviour, keyboard, focus and ARIA. One exact version everywhere, because two core copies do not share layers |
| `lucide-react` | ISC | `activity`, `block-editor`, `bottomnavigation`, `colorpicker`, `dynamicbar`, `filebrowser`, `filtersbar`, `imagepicker`, `media`, `navigationrail`, `rulebuilder`, `ui`, `views` | Icons, installed by the app so there is one copy |
| `tailwindcss` | MIT | `ui` | Compiles the style entries in the app |
| `class-variance-authority` | Apache-2.0 | `ui` | Variant classes |
| `tw-animate-css` | MIT | `ui` | Enter and exit animation utilities |
| `recharts` | MIT | `ui` | Charts. Optional, only for `@publikit/ui/chart` |
| `cn` | MIT | `utils` | Joins class names and resolves Tailwind conflicts |
| `date-fns` | MIT | `ui`, `utils` | Date formatting, locales and calendar-correct differences |
| `zod` | MIT | `generative` | Validates report layouts |
| `semver` | ISC | `cli` | Checks installed versions in `doctor` |
| `@videojs/react`, `@videojs/hlsjs-video`, `@videojs/dash-video`, `@videojs/mux-video`, `@videojs/cloudflare-video`, `@videojs/youtube-video`, `@videojs/vimeo-video`, `@videojs/wistia-video`, `@videojs/twitch-video`, `@videojs/tiktok-video`, `@videojs/spotify-audio` | Apache-2.0 | `media` | Video.js React for files. The app opts into individual streaming and embed engines |
| `@tiptap/core`, `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extensions`, `@tiptap/markdown`, `@tiptap/extension-list`, `@tiptap/extension-code-block-lowlight`, `@tiptap/extension-collaboration`, `@tiptap/extension-collaboration-caret`, `@tiptap/extension-details`, `@tiptap/extension-drag-handle-react`, `@tiptap/extension-highlight`, `@tiptap/extension-image`, `@tiptap/extension-mention`, `@tiptap/extension-node-range`, `@tiptap/extension-table`, `@tiptap/extension-text-align` | MIT | `block-editor` | The editor on ProseMirror. All pinned to one exact version |
| `yjs`, `y-protocols` | MIT | `block-editor` | Shared documents and presence |
| `lowlight` | MIT | `block-editor` | Code highlighting without a DOM |
| `highlight.js` | BSD-3-Clause | `block-editor` | Grammars of the code languages |
| `@tanstack/react-query` | MIT | `block-editor` | Loads, creates and saves documents in the session |

## Copied into the source

These sources ship inside an archive, so their notices ship with them.

| Source | License | Where | Notice |
|---|---|---|---|
| shadcn/ui utilities (`scroll-fade`, `shimmer`, `no-scrollbar`) | MIT | `ui`, `src/styles/utilities.css` | [NOTICE](../packages/ui/NOTICE) |
| [Liquid Glass UI engine 4.0.5](https://github.com/bilalgursen/liquid-glass/commit/2107a389cc0afecacc98e94c3ebb935123eea4d9) | MIT | `liquid-glass`, `src/vendor/` | [NOTICE](../packages/liquid-glass/NOTICE), [license](../packages/liquid-glass/src/vendor/LICENSE) |

## Used only for the site and development

The [UI SDK maintainer skill](../.agents/skills/ui-sdk/SKILL.md) and its references come unchanged from `@ui-sdk/core/skills/ui-sdk` in the version pinned by [UI](../packages/ui/package.json) and the frozen Bun lock. The [Apache-2.0 license](../.agents/skills/ui-sdk/LICENSE) travels alongside it. During upgrades review the new upstream instructions, replace the skill and license together, and run the contract tests. These developer files stay outside package archives.

These belong to the website or to build and test workflows. The CLI loads
verification tools from the consumer when running `verify`. The website ships
a [separate notice inventory](./licenses.md#website) with its client code.

| Packages | License | Role |
|---|---|---|
| `astro`, `@astrojs/react`, `@astrojs/check`, `vite`, `@tailwindcss/vite`, `@tailwindcss/typography`, `sugar-high` | MIT | Product site and builds |
| `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`, `@fontsource-variable/space-grotesk` | OFL-1.1 | Fonts of the site |
| `typescript`, `@playwright/test` | Apache-2.0 | Types and browser tests |
| `jsdom`, `@testing-library/*`, `@types/*` | MIT | Unit tests and types |
| `axe-core` | MPL-2.0 | Accessibility tests |
| `@openuidev/lang-core` | MIT | Offline generative UI comparison only. Disable installation telemetry as described in [development](./development.md). |
| `@changesets/cli` | MIT | Fixed package versions and release notes |
| `@json-render/core` | Apache-2.0 | Offline generative UI comparison |

## Site build dependencies

The private workspace pins `css-select` 7.0.0, `css-what` 8.1.0 and
`domutils` 4.1.2 for the SVG optimizer used by Astro. Tailwind Typography
uses `postcss-selector-parser` 6.1.6. These pins address
[selector serialization](https://github.com/advisories/GHSA-4x64-245j-54h4),
[DOM traversal](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) and
[selector parsing](https://github.com/advisories/GHSA-67xj-gfww-g738)
advisories. They apply to the development checkout. Published libraries
do not impose these overrides on consumers.

Check the upstream ranges when upgrading Astro, SVGO or Tailwind Typography.
Remove each override once the resolved graph stays patched without it.
Run `bun audit`, `bun run licenses`, `bun run test:contracts` and
`bun run build`. Check SVG styling and the rendered typography before merging.

## Adding or upgrading a package

1. **Reuse first.** Use the platform, UI SDK or a package already listed. Add a
   new one only when it replaces code we should not own.
2. **Choose the owner.** A package that must exist once in the app (React, icons,
   TipTap, Yjs) is a peer. Everything else is a dependency. A feature most apps do
   not use gets its own entry and an optional peer.
3. **Check the license.** Follow the [license policy](./licenses.md). Review the
   complete dependency change and rerun `node scripts/licenses.mjs`. New versions,
   unrecognized terms and changed tarballs require review before distribution.
4. **Upgrade together.** Move `@ui-sdk/*`, `@tiptap/*` and `@videojs/*` as whole
   families. Follow the [UI SDK update guide](../packages/ui/docs/UI_SDK_UPDATES.md).
   Do not bypass the minimum release age in `bunfig.toml`.
5. **Update the lists.** Edit the package README and this page in the same change.
