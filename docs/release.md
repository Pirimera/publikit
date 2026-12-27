# Release review

Publikit versions the 20 distributable packages together. Source manifests stay private. The root, website, catalog and Field Journal are private consumers or tools and never enter the distribution set. The website has a separate validation workflow.

## Review a version change

1. Run `bun run changeset` and select the affected packages. Include the user-visible change and migration guidance. Documentation-only changes may explain why no change note is needed in the pull request.
2. On a release branch with a clean checkout, run `bun run version:packages`. Changesets reads the fixed group in [config](../.changeset/config.json). Its prerelease state keeps the group in beta. The command also updates the exact Field Journal pins and Bun lockfile.
3. Review the changes to package manifests, change notes, changelogs, journal and lockfile together. Run `bun run versions:check` and `bun install --frozen-lockfile`. Recheck any dependency inventory changes. Keep the version change separate from publication.
4. Exit prerelease mode only for an approved stable transition. The current approval workflow accepts only beta candidates.

## Check the exact archives

Run the commands in [Development](development.md) on a clean branch. Install Playwright Chromium or use an installed Edge as described there. Run `bun run candidate` once and use its printed directory in all three commands below.

```sh
node scripts/test-catalog.mjs --artifacts <directory>
bun run build
node scripts/test-journal.mjs --artifacts <directory>
node scripts/review-release.mjs prepare <directory>
```

Review the tested commit, installation matrix, registry observations and dry-run reports in `report.json`. Compare `artifacts.json` with the contents of each archive. The last command reads the actual tarballs, verifies the SHA-512 values, inspects the manifests and writes a separate `review.json` containing the source, release version, tag, waves, ordered package names, holds and archive digests. Inspect that file and record its SHA-256. A local dirty checkout can generate evidence but cannot pass approval.

## Review one wave

The [release plan](../scripts/release-waves.mjs) assigns each library to one wave. A contains the eight core libraries and tools, B the eight application components and C the four specialized packages. The packer computes the order within each wave from dependencies, peers and optional dependencies. A dependency on a later wave stops the build. The reviewer checks the order and dependency graph against both source and packaged manifests.

Choose a single wave. Copy its complete list of scoped package names in order from the review output. Confirm the names against the reviewed file before submitting the manual check. The digest covers all three waves. A change to any archive requires another review. Never remove a held package from the list to make a wave pass.

For B and C the verifier reads the public npm registry for every earlier package. Its name, exact version, beta tag and SHA-512 integrity must match the same review. Missing or unavailable registry evidence stops verification. Check the previous wave's installation results separately before proceeding. A successful verification performs no registry writes.

## Automation and approval

- [CI](../.github/workflows/ci.yml) runs package and source checks. [Website](../.github/workflows/website.yml) builds and tests the site. Neither deploys it.
- [Release check](../.github/workflows/release-check.yml) tests one set of archives with npm, Bun, the installed CLI and Field Journal. Only main branch runs retain the evidence for manual review. Review the run summary and download its artifact within seven days.
- [Verify release approval](../.github/workflows/release.yml) runs manually on main. Supply the latest release-check run ID, exact version, wave, comma-separated package names in review order, beta tag and reviewed SHA-256. CI, Website and Release check must each have a successful latest main push or manual run for the current head. Use the artifact from the latest attempt of that release check. A newer failed or unfinished run blocks verification.

These workflows have read-only repository permissions. They do not publish to npm, create tags or deploy the website. Approval requires both public visibility reported by GitHub and the verified repository metadata in the checkout. Future publication requires a separately reviewed protected release environment and an explicit decision for each group.

Before publishing, verify the private reporting channel, scope access, package history, selected version, dependency order and rollback plan. If the registry has no active package, a missing record cannot establish that a version has never been used. Review the [npm unpublish rules](https://docs.npmjs.com/policies/unpublish/). Stop the group on failure and check registry state before retrying. Never reuse a published version.
