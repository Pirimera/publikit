# Release review

Publikit versions the 20 distributable packages together. Source manifests stay private. The root, website, catalog and Field Journal are private consumers or tools and never enter the distribution set. The website has a separate validation workflow.

## Review a version change

1. Run `bun run changeset` and select the affected packages. Include the user-visible change and migration guidance. Documentation-only changes may explain why no change note is needed in the pull request.
2. Start from a clean release branch. For an approved stable transition from a beta cycle, run `bun run changeset pre exit`. For a new beta cycle, use `bun run changeset pre enter beta`. Regular stable releases need no prerelease command.
3. Run `bun run version:packages`. Changesets advances the [fixed group](../.changeset/config.json) together. The script also synchronizes the exact Field Journal pins and Bun lockfile.
4. Check package manifests, change notes, changelogs, journal and lockfile together. After exiting beta, confirm that the prerelease state is gone. Run `bun run versions:check` and `bun install --frozen-lockfile`. Recheck dependency inventory changes.
5. Stable versions require `latest` and beta versions require `beta`. Rebuild and review all archives after any version change. Never promote a prerelease archive to stable. Versioning, approval and publication are separate steps.

## Check public content

- Review the full source tree and the commits since the last review. Scan the
  generated site and the extracted contents of every archive for credentials
  and private data. Confirm the scanner read the payloads. Keep reports local
  and redacted. Review matches in context before classifying them.
- Run `bun audit` and trace relevant advisories through the lockfile. Check
  the [dependency guide](dependencies.md) and [license inventory](licenses.md)
  whenever the graph changes. Inspect the site notices and package credits.
- Run `bun run test:contracts`. Check the issue forms, private reporting
  channel and code owner permissions in the official repository. Recheck the
  required main checks and read-only workflow permissions.

## Check the exact archives

Make npm, pnpm and Bun available as described in [Development](development.md).
Review all six consumer results. Each manager installs the same archives in
two fresh projects, first without Recharts and then with it. Both installations
must pass the type, CLI, schema and browser checks. A four-result report from
an earlier rehearsal cannot satisfy this review.

Run the commands in [Development](development.md) on a clean branch. Install Playwright Chromium or use an installed Edge as described there. Run `bun run candidate` once and reuse its printed directory below.

```sh
bun run test:installations --artifacts <directory>
node scripts/test-catalog.mjs --artifacts <directory>
bun run build
node scripts/test-journal.mjs --artifacts <directory>
node scripts/review-release.mjs prepare <directory>
```

Review the tested commit, installation matrix, registry observations and dry-run reports in `report.json`. Compare `artifacts.json` with the contents of each archive. The last command reads the actual tarballs, verifies the SHA-512 values, inspects the manifests and writes a separate `review.json` containing the source, release version, tag, waves, ordered package names, holds and archive digests. Inspect that file and record its SHA-256. A local dirty checkout can generate evidence but cannot pass approval.

## Inspect the installation matrix

In addition to the six full installations, `test:installations` runs 23 isolated
projects per manager. The three managers have separate workers and loopback
registries. Each project starts with a new install directory and cache.

| Case | Direct Publikit dependencies | Checks |
| --- | --- | --- |
| One package, repeated for all 20 | Only the requested package | Resolve its transitive dependencies from each importer, bundle public entries without optional peers, or run the standalone CLI and its skill |
| Wave A | First 8 packages | Recharts, filters, agent actions and validated reports in Field Journal, including offline fallbacks and mobile RTL |
| Wave B | First 16 packages | Recharts and all ten optional Video.js adapters load in a browser without playing external media |
| Wave C | All 20 packages | No optional peers, including the chart and media engines. Check editor commands and translations |

The host supplies required external peers. Each registry serves only the expected
Publikit dependency graph. Every wave checks TypeScript, the installed CLI and
skill, schema validation and Tailwind rendering in development and production.
Read `installations.json` alongside `report.json`. Review requires all 69 cases
and matching archive digests. The SHA-256 of the installation evidence is part
of `review.json`. Repeating the matrix requires a fresh review of the results.

## Review one wave

The [release plan](../scripts/release-waves.mjs) assigns each library to one wave. A contains the eight core libraries and tools, B the eight application components and C the four specialized packages. The packer computes the order within each wave from dependencies, peers and optional dependencies. A dependency on a later wave stops the build. The reviewer checks the order and dependency graph against both source and packaged manifests.

Choose a single wave. Copy its complete list of scoped package names in order from the review output. Confirm the names against the reviewed file before submitting the manual check. The digest covers all three waves. A change to any archive requires another review. Never remove a held package from the list to make a wave pass.

For B and C the verifier reads the public npm registry for every earlier package. Its name, exact version, reviewed tag and SHA-512 integrity must match the same review. Missing or unavailable registry evidence stops verification. Check the previous wave's installation results separately before proceeding. A successful verification performs no registry writes.

## Rehearse interruptions locally

After preparing the review, run the following command with that directory and its recorded digest.

```sh
bun run rehearse:release <directory> <review-sha256>
```

The rehearsal verifies the review and reuses the exact tarballs, including held private archives. It can replay a saved candidate after a commit if the version, manifests and archive checks still match. The separate approval command always checks the original source checkout.

Only the in-memory server on `127.0.0.1` receives writes. It accepts archive bytes using a test-only endpoint and serves npm metadata and downloads. npm installs third-party dependencies from the normal registry with scripts disabled. Each wave gets its own temporary consumer and cache.

- The server drops a connection before storing one archive in A and after storing one in B. The sender stops the wave. On restart it checks the registry before each upload and skips an existing version only after verifying its manifest, downloaded bytes and tags.
- The next wave requires the previous consumers' successful installation, CLI, skill and schema checks. The receipts include the exact archive digests. Missing evidence or conflicting registry state stops the rehearsal.
- Recovery runs in reverse order. It restores prior tags and checks that unrelated tags and archive bytes are unchanged. A withdrawn first stable release keeps its `latest` tag and gets a deprecation notice. A registry can assign `latest` on the first upload even with an explicit beta tag. Stop on unexpected tags and inspect the live record before proceeding.

Inspect the printed `test-results/release-rehearsal/run-*/report.json` for attempts, interrupted writes, consumer receipts and restored tags. The test histories are synthetic. No npm publication, credentials, unpublish operation or remote tag change is involved. Repeating the command starts a new local registry.

## Automation and approval

- [CI](../.github/workflows/ci.yml) runs package and source checks. [Website](../.github/workflows/website.yml) builds and tests the site. Neither deploys it.
- [Release check](../.github/workflows/release-check.yml) tests one set of archives with npm, pnpm, Bun, the installed CLI and Field Journal. It runs the local interruption rehearsal on those archives and includes `rehearsal.json` in the evidence. Only main branch runs retain the evidence for manual review. Review the run summary and download its artifact within seven days.
- [Verify release approval](../.github/workflows/release.yml) runs manually on main. Supply the latest release-check run ID, exact version, wave, comma-separated package names in review order, matching tag and reviewed SHA-256. CI, Website and Release check must each have a successful latest main push or manual run for the current head. Use the artifact from the latest attempt of that release check. A newer failed or unfinished run blocks verification.

These workflows have read-only repository permissions. They do not publish to npm, create tags or deploy the website. Approval requires both public visibility reported by GitHub and the verified repository metadata in the checkout. Future publication requires a separately reviewed protected release environment and an explicit decision for each group.

Before publishing, verify the private reporting channel, scope access, package history, selected version, dependency order and rollback plan. If the registry has no active package, a missing record cannot establish that a version has never been used. Review the [npm unpublish rules](https://docs.npmjs.com/policies/unpublish/). Stop the group on failure and check registry state before retrying. Never reuse a published version.
