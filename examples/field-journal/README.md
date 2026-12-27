# Field journal

A small Vite and React consumer of the public Publikit packages. The same journal runs from the workspace, on the [website](http://localhost:6622/examples/field-journal/) and in a separate npm project. It has no backend, remote model or global agent handle.

The example source is [MIT licensed](./LICENSE). See [documentation terms](../../LICENSE-DOCS.md).

## Try the journal

With dependencies installed, run `bun run dev` in this directory. Open the printed address. Append `?locale=tr` for Turkish or `?locale=ar&theme=dark` for Arabic in dark mode. On the website use the header for language, direction and theme.

1. Open **Agent view**. Select **Coast**, **Coast paths**, then **Clear**. Each button asks the agent client to change the controlled input. Inspect the accessible titles, IDs and counts in the agent view. The list goes from six items to two, one and six. Select an essay to open its notes. Escape closes the drawer.
2. Select **List first** to reorder the report. The host supplies the data for the metric and records. The recorded stream supplies only section types and source keys. Reading time follows the visible rows.
3. Under **Response tests**, choose **Late response** and run the test. Change the filter, then finish the previous response. The new total stays in place. Other recordings exercise invalid sources, unauthorized actions, missing model, disconnected streams, duplicate responses, the size limit and the real 15-second deadline.
4. Switch collections while a reply is pending. The old agent registrations and report jobs are disposed. The second collection has its own records. Switching back starts a fresh session.

## Reproduce the checks

Use Node 26 and the repository's Bun version. Install Chromium with `bun run playwright install chromium`. To use an installed Edge browser, set `PUBLIKIT_BROWSER=msedge`. Build the website first. Run these commands from the Publikit directory.

```sh
node scripts/test-journal.mjs
node scripts/test-journal.mjs --artifacts <directory>
```

The default run creates fresh local archives. The second command accepts a previous candidate directory (replace `<directory>` with its absolute path) and checks its SHA-512 values. After publication use `node scripts/test-journal.mjs --published <exact-version>` to install the released packages instead. No command publishes a package.

The runner creates a temporary npm project outside the repository with six Publikit packages and consumer tooling. npm needs access to dependencies or a populated cache. The installed CLI discovers the list-detail recipe, copies both files to `starter/`, checks the drawer API, generates CSS and runs diagnostics. TypeScript checks the untouched starter and the journal together. The CLI also builds and exercises the original recipe. The journal is a separate adaptation of that composition.

The browser checks compare all three builds, including real keyboard navigation, data projections, report order, stream races, session resets, offline behavior and serious or critical axe findings. The browser can load only local static files. The isolated build checks that experimental decoders are absent.

To use this directory on its own after publication, copy it outside the workspace, select a published version of each Publikit dependency, run `npm install`, then `npm run dev`. Keep the generated `publikit.css` alongside the package manifest. The CLI writes a fresh copy with `publikit styles generative --write` in an empty target.
