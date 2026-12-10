# qc-vendor-web

Vendor portal. Release 1 is minimal: vendor orders and inventory. Later: franchise partner accounts, settlements, invoices, delivery-boy management.

## Status
Empty repo. The Next.js skeleton comes in **KAN-62 (APP-2)**; until then there is no code to run.

## Commands (planned, pnpm + Node 22, same as qc-admin-web)
| Task | Command |
|---|---|
| Install | `pnpm install` |
| Run | `pnpm dev` |
| Build | `pnpm build` |
| Type check / lint | `pnpm typecheck`, `pnpm lint` |
| **Tests** | none yet; Vitest + Playwright are added with the skeleton |

Update this table when APP-2 lands.

## Rules
- Next.js (App Router, TypeScript), UI from `@qc/ui-web` and `@qc/tokens`.
- Backend access only through the generated `/vendor/v1` API client.
- A vendor sees only its own orders, stock, customers and money. Never trust a vendor id from the client; the backend scopes data.

## How we work (all KiranaMart repos)
- Every change starts from a Jira ticket in project **KAN** (kiranamartshop.atlassian.net).
- Branch: `KAN-123-short-name` from `main`. Commits and PR title start with `KAN-123: `.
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
