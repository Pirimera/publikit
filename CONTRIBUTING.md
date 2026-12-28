# Contributing to Publikit

Publikit is maintained by Pirimera. Read the [code of conduct](./CODE_OF_CONDUCT.md)
before participating. For vulnerabilities, follow the [security policy](./SECURITY.md).

## Choose a change

- For a bug, describe the affected version, browser, package manager, expected
  behavior and a small reproduction with synthetic data.
- For a new API, start with the user task, show a small usage example and
  explain the effect on existing consumers. Discuss breaking changes before
  building them.
- For a documentation fix, show how to reproduce the instructions. Keep
  examples usable outside the development workspace.

## Work locally

Follow the [development guide](./docs/development.md) for tool versions and setup.
Run each check below from the Publikit directory. The website and Field Journal
are private development applications.

```sh
bun run --cwd apps/web dev
```

The following example checks a UI change. Replace the package directory for
other libraries. Run the website tests when a visual story changes.

```sh
bun run --cwd packages/ui typecheck
bun run --cwd packages/ui test
bun run --cwd apps/web test
node scripts/licenses.mjs
```

Run `node scripts/pack.mjs` for packaging changes. It writes local archives.
Run `node scripts/test-catalog.mjs` for changes to the CLI, API documentation
or copyable examples.

## Prepare a review

1. Keep each change focused on a single problem. Use public imports and let
   the host supply data, authorization, translations and services.
2. Include a regression test. For visual changes, check keyboard navigation,
   focus, text direction, light and dark themes and narrow screens.
3. Update the API docs, catalog and live example together. Test copied
   examples and use fictional records. Do not include credentials, customer
   data or private service addresses.
4. Summarize the result, test commands and remaining limitations. Include
   screenshots for visual changes and migration notes for breaking changes.

See the [component conventions](./README.md#contributing) for API design.
A maintainer reviews each change. A merged change does not authorize an npm
release or a site deployment.

## Change notes

For a user-visible change, run `bun run changeset` in the repository root.
Choose the bump from the [SemVer guide](./docs/maintenance.md).
Choose the affected packages and include the generated note with the pull
request. Explain migration steps for breaking changes. Maintainers prepare
the shared version separately using [release review](./docs/release.md).

## Rights and attribution

Only contribute material you have the right to share. Submit code and examples
under [MIT](./LICENSE) and original documentation prose under
[CC BY 4.0](./LICENSE-DOCS.md). Identify any external sources and preserve
their licenses and notices. Review the [brand policy](./brand/USAGE.md) before
including artwork.
