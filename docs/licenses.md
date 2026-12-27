# Third-party license policy

The [MIT grant](../LICENSE) covers Publikit software and code examples. The
[CC BY 4.0 grant](../LICENSE-DOCS.md) covers original documentation. Neither
changes the terms for third-party work. [Brand usage](../brand/USAGE.md) is
separate. Preserve third-party terms when copying files or redistributing a
bundle, even if a short manifest label mentions just one license.

## Review decisions

| Terms | Decision for this project |
|---|---|
| [MIT](https://opensource.org/license/mit), [ISC](https://spdx.org/licenses/ISC.html), [BSD-2-Clause](https://spdx.org/licenses/BSD-2-Clause.html), [BSD-3-Clause](https://spdx.org/licenses/BSD-3-Clause.html) | Accept with copyright, permission, conditions and disclaimer intact. Respect the BSD non-endorsement clause. |
| [MIT-0](https://spdx.org/licenses/MIT-0.html), [0BSD](https://spdx.org/licenses/0BSD.html), [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Accept. Keep provenance and any supplied notices. For `MIT OR CC0-1.0` use the MIT option. |
| [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | Conditional. Supply the license, retain attribution and any applicable NOTICE text and mark modified files. Keep patent and trademark terms intact. |
| [BlueOak-1.0.0](https://spdx.org/licenses/BlueOak-1.0.0.html) | Conditional. Include the license or a link with a distributed copy. |
| [OFL-1.1](https://openfontlicense.org/open-font-license-official-text/) | Conditional for the three reviewed font families. Distribute original font files with their credits and OFL text. Do not sell the fonts separately. Review reserved names before any modification. |
| [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en) | Credit authors, link the source and terms and identify edits to documentation. The separately licensed `caniuse-lite` data stays outside shipped bundles. |
| [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/FAQ/) | Allow axe-core and Lightning CSS in the dependency graph only. Distribution of covered code requires separate review of file-level source and notice obligations. |
| [LGPL-3.0-or-later](https://spdx.org/licenses/LGPL-3.0-or-later.html) | Allow Sharp platform packages and libvips in the graph only. Revisit source access, replacement, relinking and notices before any redistribution of those binaries. |

For `AND` expressions retain every grant. The reviewed combinations are
Apache with MIT, Apache with LGPL (with or without MIT), and the MIT, ISC
and BSD-3-Clause combination in victory-vendor. The most restrictive
distribution decision applies. Unlisted expressions, missing licenses,
proprietary terms and GPL or AGPL additions stop the build for review.
These are project decisions for the reviewed uses. They do not establish
general compatibility for future combinations.

## Library archives

TypeScript emits modules with external imports. Consumers install the
dependencies and peers separately. Each archive contains
`third-party-notices.txt` for the reviewed direct versions, including optional
peers. Transitive installation choices can differ in a consumer. Rebuild
credits from the versions and files in the final application.

The [copied-source register](./dependencies.md#copied-into-the-source) covers
shadcn/ui utilities and the Liquid Glass engine. The packer verifies both
NOTICE files, the CSS attribution and the engine license in the tarballs.

## Website

The footer links to `/third-party-notices.txt`. The build inspects modules
in client chunks, including lazy examples, and adds the Astro runtime,
Vite and Rolldown helpers, styles and fonts. Build and test dependencies
can contribute browser code. Checking only production manifest fields
would miss some of these files.

- Lucide's license includes the MIT credits for icons from Feather. Keep
  those credits alongside the ISC grant. Retain the complete vendor
  licenses in Astro and victory-vendor.
- Two npm packages omit a standalone license file. The reviewed copies in
  [scripts/notices](../scripts/notices/) come from
  [sugar-high](https://github.com/huozhi/sugar-high/blob/main/LICENSE) and
  [React at the runtime's source revision](https://github.com/facebook/react/blob/5c15c1cd3442f28044217703b5625f98c40042ee/LICENSE).
  Recheck these files when the corresponding versions change.
- Inter, JetBrains Mono and Space Grotesk ship as unmodified Fontsource
  WOFF2 assets. The build compares every emitted font and brand asset
  against its source. Unknown assets fail the build.
- [Sample images](../catalog/kit/placeholder.ts) are generated SVGs.
  The [silent example clip](../catalog/demos/media/clip.ts) was recorded
  from a canvas. Broken image inputs exercise fallback behavior. An
  external player URL is an integration example. No external video is
  copied into the project.

## Changing dependencies

1. Run the locked workspace install and `node scripts/licenses.mjs` from
   the Publikit root. CI works offline after installation. The inventory
   follows declared edges in Bun's lockfile, including nested versions,
   npm aliases, peers and optional targets for other platforms. An absent
   optional peer has no installed version to inventory.
2. For a deliberate lockfile change, run
   `node scripts/license-inventory.mjs --refresh`. This maintainer command
   queries npm for changed versions and compares the tarball integrity to
   the lockfile. Inspect the [review records](../scripts/reviewed-licenses.json)
   diff, upstream terms, bundled code, notices and actual use. Refreshing
   data alone does not approve a new use or license.
3. Run the contract tests, build the website and pack the libraries.
   Review `test-results/publikit-licenses.json` for direct package checks,
   `test-results/publikit-dependency-licenses.json` for the complete graph
   and `test-results/site-licenses.json` for the client inventory and assets.
   The scopes identify the declaring workspace or its tools. The website
   report identifies the dependencies included in the client build.
4. Include the reviewed records, notice changes and supporting evidence
   together. Escalate unknown rights, changed distribution obligations or
   source-disclosure questions before adding the affected material.
