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

## Vendor login (KAN-169)
`AUTH_MODE=mock` (default, never in production) has built-in logins and an in-memory staff API, so no backend is needed. Password for every active login: `Vendor-Pass-123`.

| Login (mobile) | Who | Shows |
|---|---|---|
| 98450 12101 or ramesh@sharmakirana.in | Ramesh, owner of Sharma Kirana | Staff menu, add / edit / deactivate staff |
| 98450 12102 | Sunita, manager | no Staff menu, /staff = 403 |
| 97310 45520, 99003 11874 | packers | land on Orders, no Inventory / Staff |
| 80955 22019 | Salman, invited | set password: `/set-password?token=mock-invite:8095522019` |
| 98861 40032 | Deepak, deactivated | "Ask your store owner" |
| 90000 00002 | paused store | "This store account is paused" |
| 90000 00003 | Anil, Fresh Mart owner | empty staff list |

Reset link: `/reset-password?token=mock-reset:<10-digit mobile>` (`token=expired` = expired link). 5 wrong passwords lock that login for 15 minutes (restart `pnpm dev` to reset the mock data).
With the real backend: `AUTH_MODE=laravel`, `VENDOR_API_URL=http://localhost:8001` and in qc-backend `.env` `VENDOR_PASSWORD_RESET_URL=http://localhost:3000/reset-password`, `VENDOR_INVITE_URL=http://localhost:3000/set-password`.

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.
