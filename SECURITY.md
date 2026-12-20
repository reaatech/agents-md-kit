# Security Policy

## Supported Versions

Security fixes are provided for the latest published release of each `@reaatech/*` package in this repository. Upgrade to the current release before requesting support.

## Reporting a Vulnerability

Do not create public issues for security vulnerabilities. Use [GitHub private vulnerability reporting](https://github.com/reaatech/agents-md-kit/security/advisories/new) or email rick@reaatech.com with the affected package/version, reproduction steps, impact, and available mitigations.

Maintainers will coordinate remediation, release, and advisory publication before disclosure. No bug bounty is currently offered.

## Supply Chain

- Packages are published from GitHub Actions through npm trusted publishing (OIDC). No long-lived npm tokens exist for this repository.
- CI-published versions carry npm provenance attestations; verify with `npm audit signatures`.
- CI runs `pnpm audit`, Trivy, and CodeQL on every change.

## Security Model

<!-- Repo-specific: describe defaults (bind address, auth, Host/Origin validation,
     outbound-request policy, credential handling) and deployment requirements. -->
