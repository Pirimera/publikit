# Maintaining a stable release

Publikit versions all 21 packages together. Keep applications on one exact version and commit the lockfile. Follow the [migration guide](./migration.md) for public imports, ESM, CSS, theme variables and local CLI upgrades.

## Choose the change note

Run `bun run changeset` for a user-visible change. Select the affected packages. The largest requested bump sets the shared version.

| Change | Bump | What to include in the note |
| --- | --- | --- |
| Compatible correction, including a behavior that violated the published contract | Patch | Describe the failure and how to verify the fix. |
| New entry, optional prop or compatible command | Minor | Give a working example and list any new optional dependencies. |
| Removed entry, narrower input, newly required peer, changed token meaning or incompatible schema | Major | Give old and new code, describe data migration, explain how to restore the previous application and test the transition. |

Review peer ranges, generated types and behavior even when a change looks additive. Keep additional JSON fields optional for schema 1 readers. Coordinate a new schema with readers, writers, fixtures and migration tests before retiring the existing one. For an intentional major change, land a reviewed migration of the pinned application and explicit contract tests for the affected APIs together. Keep tests for unaffected APIs active.

Use Changesets prerelease mode and the `beta` tag for previews. Verify that an existing stable `latest` stays unchanged. Only a clean stable candidate may target `latest`. Follow [release review](./release.md) for version preparation, separate wave approvals and recovery.

## Test the upgrade

Use a checkout containing the pinned commit and install the dependencies and browser described in [development](./development.md). Pass the directory printed by `bun run candidate` to the commands below.

```sh
bun run test:contracts
bun run eval:generative
bun run test:compatibility --artifacts <directory>
```

CI replays the recorded coding searches and synthetic report streams on every change. Review the per-locale outcomes, safe rejections and bundle checks when changing a model, parser or catalog. The offline evaluation makes no model calls.

Release check reads [the stable baseline](../scripts/compatibility/stable.json), extracts Field Journal from that Git commit and installs every published package in an isolated directory. It verifies registry URLs and SHA-512 values. It copies the old lockfile into a second copy of the application, changes the package specs to the exact local archives and checks the resolved files and digests again. Both applications must type-check, build and produce matching browser results in English and mobile Arabic.

The published CLI reads the new catalogs and the new CLI reads the published catalogs. The check loads every example, exercises JSON success and error responses and compares public entry points, exported symbols, TypeScript declarations, peer requirements, recipes and component props. The workflow retains `api-diff.json` for seven days, including when a later check fails. Review changes marked `review` manually. Declaration text alone cannot determine assignability or changes in runtime behavior. The check requires a major version for removals and new requirements on existing consumers. After version preparation, new public exports and props require at least a minor version. Existing application and schema tests still run on major candidates.

## Refresh the baseline

The baseline is the last coordinated stable release. A new package waits in `unreleased` until its first stable release. While it is there the checks require npm to answer 404 for its name, and the upgrade check installs it only in the candidate. A build at that version runs the consumer matrix and loopback rehearsal and writes `maintenance.json`. GitHub retains the API comparison only. The approval and publication commands reject maintenance reports. A new version must be unused across the complete package set.

After all three stable waves pass their registry and clean installation checks, copy the release version, full source commit and each reviewed package name and SHA-512 from `review.json` into `scripts/compatibility/stable.json`. Empty `unreleased` in the same change. Keep the commit reachable. Re-run the upgrade check and review the baseline update separately. Never refresh it from a partial rollout, a beta or a moving tag. If a check fails, keep the previous baseline and investigate the failing package before the next publication.
