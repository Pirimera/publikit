# Working on Publikit

- For changes in this repository, follow [publikit-development](.agents/skills/publikit-development/SKILL.md). The [UI SDK skill](.agents/skills/ui-sdk/SKILL.md) applies to SDK work inside the library. Use the matching installed SDK docs. Publikit owns styling, labels and host integration contracts.
- For changes in a consuming project, follow the local CLI's `publikit` skill and installed APIs. Report gaps with a minimal reproduction. Library fixes belong in this source repository. Only the consumer skill ships with the CLI.

Read [Development](docs/development.md) and [Architecture](ARCHITECTURE.md) before changing the workspace. Use [the consumer skill](skills/publikit/SKILL.md) to check how a consuming project discovers APIs.

- Work in the package that owns the behavior. Keep services, access decisions, storage and application data in the host. Use public entries for cross-package imports.
- For UI changes test keyboard and pointer use, accessible names, focus, mobile widths and RTL. Keep localized text in the existing locale files or let the host supply labels.
- Update the relevant catalog story, documentation and regression tests. Keep samples synthetic and offline. Do not send model prompts or run paid evaluations as part of routine verification.
- Follow the versions pinned in the repository. Run `bun install --frozen-lockfile`, `bun run versions:check`, `bun run boundaries`, `bun run test:contracts`, `bun run licenses`, `bun run lint`, `bun run typecheck` and the affected package tests. Check the site for visible changes.
- Follow [Contributing](CONTRIBUTING.md) for change notes and [Release review](docs/release.md) for archive checks. Keep generated files under ignored directories. Keep credentials out of files and logs.
- Obtain explicit maintainer approval before committing, pushing, changing repository settings, publishing, changing tags or deploying. Handle sensitive reports through [Security](SECURITY.md).
