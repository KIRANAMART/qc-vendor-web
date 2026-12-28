# qc-vendor-web

Vendor portal. Release 1 is minimal: vendor orders and inventory. Later: franchise partner accounts, settlements, invoices, delivery-boy management.

## Status
KAN-62 (APP-2) added the skeleton: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, design system `@kiranamart/tokens` + `@kiranamart/ui-web`, a portal shell (sidebar, mobile menu) with Overview, Orders and Inventory placeholders, `/api/health`, Dockerfile and CI. The dev deploy (GHCR push, Helm values, Argo CD, HTTPS) is KAN-74. KAN-169 (IAM-F6) added vendor login (login, forgot / reset / set password, sign out, session check in `src/proxy.ts`) and the owner's Staff screens (list, shared add / edit form, deactivate / reactivate) on the KAN-163 `/vendor/v1` API. KAN-175 (IAM-I6) connected both to the real backend on dev. KAN-320 (VND-F3) added vendor registration: `/register` (mobile code), five steps `/register/[step]` with KYC uploads, and the status page `/application`, on the KAN-316 API. KAN-321 (VND-F4) added the business profile and locations with delivery area, on the KAN-317 API; KAN-325 (VND-I4) added Google Maps and the address search there, and the dev e2e for locations. KAN-377 (CAT-F4) added Products: my listings per location, the catalog, and requests for new products, on the KAN-371 API. KAN-445 (PRC-F1) added Prices: set, copy, history and MRP requests, on the KAN-441 API. KAN-506 (INV-F3) added Inventory: stock per location, sold out switch, low stock and CSV stock files, on the KAN-502 API. KAN-383 (CAT-I4) added the dev e2e for products across vendor and admin web, and fixed the sign-out when several requests renew the session at once.

## Commands (pnpm 10, Node 22)
| Task | Command |
|---|---|
| Install | `pnpm install` (needs a classic GitHub token with `read:packages` in `~/.npmrc`) |
| Run (dev) | `pnpm dev` then open http://localhost:3000 |
| Build | `pnpm build` (Next `standalone` output) |
| Type check | `pnpm typecheck` |
| Lint / format | `pnpm lint` (oxlint), `pnpm format` (oxfmt) |
| **Unit tests** | `pnpm test` (Vitest + Testing Library, files `src/**/*.test.ts(x)`) |
| **Smoke tests** | `pnpm test:e2e` (Playwright, `e2e/`; builds and starts the app on 127.0.0.1:3300 with `SITE_URL=https://vendor.example.test`) |
| Dev e2e (not CI) | `pnpm test:e2e:dev` (vendor login + staff, registration + KYC upload, profile + locations + serviceability, products + requests and prices with the admin web against dev; makes test data and reads SMS/email with kubectl; `e2e-dev/README.md`) |
| Docker image | `DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-vendor-web:local .` then `docker run --rm -p 3300:3000 -e SITE_URL=http://localhost:3300 qc-vendor-web:local` |

CI (`.github/workflows/pr-checks.yml`): governance, `quality / Node quality (lint, typecheck, test, build)` (shared `node-quality.yml@v1` with GitHub Packages), "Playwright smoke" and "Docker image (build + health check)". All are required on `main`.

Images (KAN-28): the PR job `image / Image (build, scan, sign)` builds the image and fails on CRITICAL vulnerabilities; `.github/workflows/image.yml` pushes to `ghcr.io/kiranamart/qc-vendor-web` on main and `v*` tags (tag = commit SHA), signs it with cosign keyless and attaches the SBOM. Shared workflow: qc-ci-templates `container-image.yml`.

## Structure
- Portal pages in the `(portal)` route group (shell layout: `src/components/shell/`). Modules come from one registry, `src/config/modules.ts`; the sidebar, mobile menu and overview cards are built from it.
- Feature code in `src/features/<module>/`: `components/` one component per file, `api/` one hook per operation (`use-create-x.ts`, `use-update-x.ts`, `use-delete-x.ts`, `use-x-list.ts`), `schemas/` zod per entity. Create and edit share one form component.
- The portal is private: `robots.txt` always disallows and every page sends `noindex, nofollow`.
- `src/proxy.ts` adds `X-Request-Id` and security headers and sends signed-out visitors of any portal page to `/login?next=` (refreshes an expired 15 min token first). Full rules: [docs/structure.md](docs/structure.md).
- Auth (KAN-169): `src/lib/auth` with adapters `AUTH_MODE=mock|laravel` (mock = built-in logins + in-memory staff API, refused when `APP_ENV=production`; test logins in README). Tokens only in httpOnly cookies `qc_vnd_at` (15 min), `qc_vnd_rt` (path `/api/auth`), `qc_vnd_s` flag; set by the route handlers in `src/app/api/auth/*`. Never read tokens in client code. Renew only through `refreshOnce` (a refresh token works once); only 401/403 ends the session (KAN-383, docs/structure.md "Session renewal"). Every backend call (adapter and `/api/backend` proxy) passes on the browser IP (`X-Forwarded-For`, last hop), `User-Agent` and `X-Request-Id` (`src/lib/auth/forwarded-headers.ts`, KAN-175), else all vendors share the pod's IP and its login limits.
- Portal pages call `requireVendorUser()` / `requirePermission('<code>', path)` (`src/lib/auth/session.ts`); a page a role can't open is 403 (`forbidden()`). Modules in `src/config/modules.ts` carry the backend permission code; Staff = `staff.manage` (owner only). Packers land on `/orders`.
- Client components call the backend with `unwrap(browserApi().GET(...))` (`src/lib/api/browser-client.ts`) through `/api/backend/vendor/v1/*`, which adds the token on the server (`forward-to-backend.ts`). A 401 goes through `/api/auth/refresh?next=` (`session-expired.ts`); screens don't handle 401 themselves.
- Vendor registration (KAN-320): `src/features/onboarding`, pages in `(registration)`, own session cookie `qc_vnd_app` (never opens the portal). The backend's `next_step` decides where it resumes. Fields per step and per change request: `config/details.ts`. Files go browser -> `/api/registration/files` -> bucket. Mock numbers in README. Rules: docs/structure.md "Vendor registration".
- Profile and locations (KAN-321): `src/features/profile`, `src/features/locations`, map adapter `src/features/maps` (`MAP_PROVIDER=none|fake|google`; never import a map library in a screen). Google (KAN-325): map in the browser with the public `GOOGLE_MAPS_BROWSER_KEY`; address search only on our server (`src/lib/places/google`, routes `/api/places/{search,details}`) with the secret `GOOGLE_MAPS_SERVER_KEY`, one session token per search. The location form sends everything plus `version`. Opening hours: `src/lib/opening-hours` (Indian time). Rules: docs/structure.md.
- Prices (KAN-445): `src/features/pricing`, page `/prices`, permissions `prices.view` / `prices.manage`. Rupees become paise only in `schemas/rupees.ts`; typed prices live in `hooks/use-price-edits.ts`; a save answers per price (`done`, `failed`). Mock: `src/lib/api/mock-pricing.ts`; dev e2e with two vendors: `e2e-dev/vendor-prices.spec.ts` (KAN-449). Rules: docs/structure.md.
- Stock (KAN-506): `src/features/inventory`, one folder per screen: `stock`, `low-stock`, `stock-files`, `shared` (the side panels `?add`, `?level`, `?orders`, `?history` work on every screen). Permissions `inventory.view` / `inventory.manage` (owner, manager; packers have none). Typed numbers live in `stock/hooks/use-count-edits.ts`; a save answers per number (`done`, `failed`). Files go browser -> `/api/inventory/stock-files` -> bucket, then the page asks again until the check or save is done. Mock: `src/lib/api/mock-stock*.ts`. Rules: docs/structure.md.
- Products (KAN-377): `src/features/listings`, one folder per screen: `my-products`, `catalog`, `requests`, `shared`. Permissions `listings.view` / `listings.manage` (owner, manager). Search, tab, page and the add panel live in the address (`shared/hooks/use-url-state.ts`). The backend works out the status of a listing, never compute it here. New requests and Send again share `requests/components/request-form.tsx`; what each kind of product is asked is in `requests/schemas/request.ts` and `lib/values.ts` (`toBody`). Photos go browser -> `/api/catalog/photos` -> bucket (10 MB, so `experimental.proxyClientMaxBodySize` is 11 MB). Rules: docs/structure.md.

## Rules
- UI only from `@kiranamart/ui-web` and `@kiranamart/tokens` (docs that say `@qc/...` mean these). Don't restyle components or add colours locally; change qc-design-system.
- Backend access only through the generated `/vendor/v1` API client `@kiranamart/api-vendor`.
- A vendor sees only its own orders, stock, customers and money. Never trust a vendor id from the client; the backend scopes data.
- The repo `.npmrc` holds only the registry line; never commit a token.

## How we work (all KiranaMart repos)
- Every change starts from a Jira ticket in project **KAN** (kiranamartshop.atlassian.net).
- Branch: `KAN-123-short-name` from `main`. PR title (= squash commit) is a conventional commit with the key as scope: `feat(KAN-123): ...`, `fix(KAN-123): ...` (KAN-21).
- Releases (KAN-21): after a feat/fix merge, release-please opens `chore(main): release X.Y.Z`; merging it tags `vX.Y.Z` and updates `CHANGELOG.md`. Never edit versions or tags by hand.
- Never push to `main`. Open a PR and fill the template: paste the Jira acceptance criteria the bot posts, tick only what is really done, tick the Definition of Done.
- PR checks that must be green: Jira key in branch/title, Jira acceptance criteria ticked, Definition of Done ticked, secret scan (gitleaks), plus this repo's own quality job.
- Rules: [CONTRIBUTING.md](CONTRIBUTING.md) and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

## Design docs (source of truth for requirements)
| Doc | Link |
|---|---|
| 01 BRD | https://claude.ai/artifact/JTCgwKczSLmZze9zcMJ43w |
| 02 Questionnaire and decision register | https://claude.ai/artifact/R8cbQzzZYrVgCoAWe9CrpC |
| 03 SRS | https://claude.ai/artifact/6rgPpw854w5VnDjYR7HTc4 |
| 04 Solution architecture HLD/LLD | https://claude.ai/artifact/1MQMzWm4Z4xTzq8EPTjha4 |
| 05 App architecture web and mobile | https://claude.ai/artifact/HMGKFegPAH3rUNrb1WpBnM |
| 06 DB design and ERD | https://claude.ai/artifact/79VxMBMY1ZtptHvjjP1XgG |
| 07 API and integration contracts | https://claude.ai/artifact/SrZXjdhHknnDG26tfYYETu |
| 08 Business workflows and state machines | https://claude.ai/artifact/NW66Hq5jYQi6ZNrWCbZSsp |
| 09 Security and privacy | https://claude.ai/artifact/9VoP5hiviHzfj2SzLc8iim |
| 10 DevOps and deployment | https://claude.ai/artifact/Hf4o6Vg9S92mU7pN2972Nd |
| 11 Roadmap and milestones | https://claude.ai/artifact/PvrnXChC1ZoqnMXayCXooi |
| 12 Claude Code skills and plugins | https://claude.ai/artifact/Jgd5AU6LWepc7fUMK91z93 |
| 13 Admin web modules and theme | https://claude.ai/artifact/7Y8944sJj8UgRVEte1MGqF |
| 14 Sprint 0 kickoff plan | https://claude.ai/artifact/Bq1ZFCtqpp8H64za8uCxFi |

## Never do
- **This repo is public.** Never commit secrets, API keys, tokens, passwords, `.env` files or customer data. Secrets live in AWS Secrets Manager; local values go in `.env` (git-ignored).
- Never push to `main`, force-push shared branches, or merge without green checks and a review.
- Never edit generated code by hand (generated API clients, lockfiles except through the package manager).
- Never disable, skip or delete a test or check to make CI pass. Fix the cause.
- Never add a dependency without saying why in the PR.
