# Security policy

## Report privately

Do not put vulnerabilities, credentials or customer data in public issues,
pull requests, screenshots or documentation examples.

On the official Publikit repository, use **Security → Report a vulnerability**
when private reporting is enabled. See [GitHub's private reporting guide](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately).
Before a public release, maintainers must verify that a private report can
reach an authorized reviewer. If the option is unavailable, contact a
Pirimera maintainer privately. If
you have no private channel, request one without describing the vulnerability.

Include the affected package and version, runtime, expected behavior,
observed impact and a minimal reproduction using synthetic data. For an
agent or generated view, describe the permissions and session boundaries
involved. Remove tokens and identifying information.

## Scope and handling

Reports about libraries, the CLI, example applications, the website and
release tooling are welcome. During pre-release development, fixes target the
current development version. No long-term support line has been announced.

Maintainers will assess the report privately, agree on a safe reproduction
and coordinate a fix and disclosure with the reporter. Keep identifying
information private unless the reporter agrees to attribution.
