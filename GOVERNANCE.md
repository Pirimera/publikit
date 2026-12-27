# Governance

Pirimera maintains Publikit. The [code owner](.github/CODEOWNERS) reviews repository changes and coordinates releases. Update the ownership file when responsibility or repository access changes.

## Decisions

Open an issue describing the user task and expected behavior before proposing a new package or public API. Record the chosen design, affected consumers, accessibility implications and migration path in the pull request. A maintainer records the decision and rationale there. For a disputed change, document the alternatives and request a Pirimera maintainer review before merging.

A reviewer should run the relevant checks and inspect the actual public entry, documentation and examples. Ask for independent review of release tooling, ownership and security changes. Disclose conflicts of interest and involve an unaffected Pirimera reviewer.

## Releases and community

Merging a change, approving a package release and deploying the website are separate decisions. Approve the version, package names, tag and specific archives using [Release review](docs/release.md). A failed check stops that release.

Follow the [code of conduct](CODE_OF_CONDUCT.md) for participation and the [security policy](SECURITY.md) for confidential reports. Decisions about licensing and the brand remain with Pirimera.
