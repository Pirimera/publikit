# Project skill checks

Use a fresh project with the staged CLI as a direct development dependency. These checks are offline and separate from the twelve model tasks.

| Scenario | Observable result |
|---|---|
| Fresh install | No agent files until explicitly requested. Check fails without writing. Install creates only the project skill. |
| Same release | A second install, check and update succeed without modifying the file, including after CRLF checkout. |
| CLI upgrade | Check exits nonzero for an older version even when prose is identical. Update brings the managed skill to the installed version. |
| Local customization | An edited or unmarked file survives all three operations. A linked destination and a CLI outside the project are rejected. |
| Local CLI | Use the declaring package's manager and lockfile. Run the installed binary without downloading another CLI or adding a lockfile. |
| Select an example | Ask for a layout switch. Inspect the existing project wrapper and select the matching installed example. Keep routing and copy in the host. |
| Missing capability | Ask for an unavailable prop. Inspect the installed public surface, describe the gap and avoid private imports. |

Run `bun run --cwd packages/cli test` for the lifecycle fixtures. The [release rehearsal](../../docs/release.md) runs the installed commands with npm, pnpm and Bun. The last two rows are review prompts for an authorized evaluation. Do not count them as model results.
