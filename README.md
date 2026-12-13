# qc-vendor-web

Vendor portal: orders and inventory for Release 1 (Next.js).

Part of the **KiranaMart** quick commerce platform. Work is tracked in Jira project **KAN**.

## Run it
```bash
pnpm install          # needs a GitHub token with read:packages in ~/.npmrc
pnpm dev              # http://localhost:3000
pnpm test && pnpm test:e2e
```
More commands and the folder rules: [CLAUDE.md](CLAUDE.md) and [docs/structure.md](docs/structure.md).

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.
