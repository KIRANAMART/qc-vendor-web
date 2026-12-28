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
| 90000 00003 | Anil, Fresh Mart owner | empty staff list, no location yet |
| 90000 00004 | Farah, Green Basket owner | stock in our dark stores, FSSAI licence ends soon |
| 90000 00005 | Nisha, Green Basket packer | only Orders |

Reset link: `/reset-password?token=mock-reset:<10-digit mobile>` (`token=expired` = expired link). 5 wrong passwords lock that login for 15 minutes (restart `pnpm dev` to reset the mock data).
With the real backend: `AUTH_MODE=laravel`, `VENDOR_API_URL=http://localhost:8001` and in qc-backend `.env` `VENDOR_PASSWORD_RESET_URL=http://localhost:3000/reset-password`, `VENDOR_INVITE_URL=http://localhost:3000/set-password`.

## Prices (KAN-445)

With `AUTH_MODE=mock` the same products have prices on `/prices`. Turmeric Powder, 100 g still needs one, its brand allows at most 10% off, Nandi Dairy is sold at MRP only, and one MRP request was rejected. Prices stay in memory.

## Stock (KAN-506)

With `AUTH_MODE=mock` the same products have stock on `/inventory`. At Jayanagar, Toned Milk 500 ml has 8 pieces in orders, all of Maida 500 g is promised, Ginger Biscuits are marked sold out, and Green Tea was never counted. Farah (90000 00004) sees goods in our dark stores. To try a file: `/inventory/files`, download the list, change a number, upload it. Stock stays in memory.

## Products and requests (KAN-377)
With `AUTH_MODE=mock` the owner and the manager of Sharma Kirana (first two logins) have about 30 made-up products and seven requests, one for each answer. Search the catalog for `floor` (not registered for it) or `dragon` (we don't have it). In a new request, `basmati rice` is found, `oat drink` has something similar and `ragi flour` was asked for already. Photos need at least 800 x 800 px and are not kept. Restart `pnpm dev` to reset the data.

## Profile and locations (KAN-321)
`/profile` and `/locations` work with the same logins. `MAP_PROVIDER=fake` in `.env.local` draws a test map (try the search with "112 outer ring"); without it the position is typed. `MAP_PROVIDER=google` shows Google Maps (keys: `.env.example`, qc-gitops `docs/google-maps.md`). The shop name "Daily Needs Corner" is taken.

## Vendor registration (KAN-320)
Open `/register` (link on the sign-in page). With `AUTH_MODE=mock` the SMS code is always `123456` and files stay in memory. Any new mobile starts an empty application; these exist already:

| Mobile | Application |
|---|---|
| 98000 00101 | not finished, goes on at Documents |
| 98000 00102 | changes requested: FSSAI licence and bank proof |
| 98000 00103 | submitted |
| 98000 00104 | approved |
| 98000 00105 | rejected, "Start a new application" |
| 98000 00106 | changes requested: shop address |
| 98000 00107 | everything filled in, not submitted |

A number with a vendor login (98450 12101) is told to sign in. Restart `pnpm dev` to reset the data.
With the real backend (`AUTH_MODE=laravel`) the code is in the backend log or SMS sandbox, and this server (not the browser) must be able to reach the storage address of the backend's upload links.

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.
