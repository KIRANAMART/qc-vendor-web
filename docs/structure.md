# Vendor web: structure and rules (KAN-62)

## Folders
```
src/
  app/                         routes only: thin pages that compose feature components
    (auth)/                    sign-in screens (KAN-169): login, forgot-password, reset-password, set-password
    (portal)/                  vendor pages inside the shell (sidebar + top bar)
      layout.tsx               requireVendorUser(): signed-in vendor user, menu from their permissions
      page.tsx                 overview
      orders/page.tsx          orders (placeholder)
      inventory/page.tsx       inventory (placeholder)
      staff/                   owner only: list, new, [id]/edit (KAN-169)
    api/auth/*                 login, refresh, logout, password/forgot, password/reset (httpOnly cookies)
    api/backend/[...path]      browser -> /vendor/v1 proxy that adds the token
    api/health/route.ts        probe for Docker HEALTHCHECK and Kubernetes
    forbidden.tsx              403 page for a role that can't open a page
    layout.tsx                 <html lang="en-IN">, fonts, globals.css, metadata (noindex)
    not-found.tsx  robots.ts   robots.txt always "Disallow: /" (private portal)
  config/
    site.ts                    portal settings from env (runtime)
    modules.ts                 module registry: sidebar, mobile menu and overview cards come from it
  components/                  shared UI that is not a module
    shell/                     app-sidebar, sidebar-nav, mobile-nav, top-bar, brand-link
    page-header.tsx  coming-soon-card.tsx
  features/<module>/           one folder per module (overview, orders, inventory, later settlements...)
    components/                one component per file
    api/                       one TanStack Query hook per operation:
                               use-<x>-list.ts, use-<x>.ts, use-create-<x>.ts, use-update-<x>.ts, use-delete-<x>.ts
    schemas/                   zod schema per entity (forms)
  lib/
    nav/is-active.ts           which nav link is the current page
    security/headers.ts        security headers + request id (used by proxy.ts)
    auth/                      config (cookies, AUTH_MODE), session (cookies, requireVendorUser, requirePermission),
                               guard (proxy rules), permissions, adapters mock | laravel, password policy
    api/                       @kiranamart/api-vendor: backend.ts (server), browser-client.ts, forward-to-backend.ts,
                               mock-backend.ts (AUTH_MODE=mock), api-error, unwrap, session-expired (401 -> refresh)
  proxy.ts                     X-Request-Id + security headers; signed-out visitors -> /login?next=
  styles/globals.css           Tailwind + design system CSS only
e2e/                           Playwright smoke tests on the production build
e2e-dev/                       Playwright test against the real dev stack (not CI, see its README)
```

## Adding a module
1. Add it to `src/config/modules.ts` (code, label, summary, href, icon, backend `permission`, section). The sidebar, mobile menu and overview cards pick it up, only for users with that permission.
2. Add the route `src/app/(portal)/<module>/page.tsx` (thin: `await requirePermission('<code>', path)`, `PageHeader` + feature components).
3. Put its code in `src/features/<module>/` (components, api hooks one per operation, schemas).

## SOLID in practice
- **One reason to change per file:** a page only composes, a component only renders, a hook only calls the API for one operation, `modules.ts` only lists modules.
- **Create and edit share one form component** (e.g. `stock-form.tsx`), fed by `use-create-x.ts` or `use-update-x.ts`. Validation lives once in `schemas/`.
- **Open/closed:** a new module is a registry entry + a folder; the shell does not change.
- **Depend on the contract:** data comes from the typed `@kiranamart/api-vendor` client. A vendor id is never sent from the browser; the backend scopes data to the logged-in vendor.

## Runtime config (one image for all environments)
`SITE_URL` and `APP_ENV` are read per request (`connection()`), not at build time.

## Docker
Multi-stage build (`deps`, `build`, `run`). The run stage is `node:22-alpine` with Next `standalone`, runs as the `node` user on port 3000, `HEALTHCHECK` on `/api/health`. The GitHub Packages token is passed only as a BuildKit secret: `--secret id=npmrc,src=$HOME/.npmrc`.
