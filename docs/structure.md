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
      inventory/page.tsx       stock (KAN-506), with low-stock/ and files/
      profile/                 business profile, profile/edit = shop details (KAN-321)
      locations/               list and map, new, [id] (read), [id]/edit (KAN-321)
      staff/                   owner only: list, new, [id]/edit (KAN-169)
    (registration)/            vendor registration without a login (KAN-320): register, register/[step], application
    api/registration/*         mobile code -> httpOnly cookie, logout, files (upload and view)
    api/auth/*                 login, refresh, logout, password/forgot, password/reset (httpOnly cookies)
    api/backend/[...path]      browser -> /vendor/v1 proxy that adds the token
    api/health/route.ts        probe for Docker HEALTHCHECK and Kubernetes
    forbidden.tsx              403 page for a role that can't open a page
    layout.tsx                 <html lang="en-IN">, fonts, globals.css, metadata (noindex)
    error.tsx                  a portal page that could not load: still signed in, Try again (KAN-383)
    not-found.tsx  robots.ts   robots.txt always "Disallow: /" (private portal)
  config/
    site.ts                    portal settings from env (runtime)
    modules.ts                 module registry: sidebar, mobile menu and overview cards come from it
  components/                  shared UI that is not a module
    shell/                     app-sidebar, sidebar-nav, mobile-nav, top-bar, brand-link
    page-header.tsx  coming-soon-card.tsx  titled-card.tsx  detail-list.tsx  load-failed.tsx
    conflict-alert.tsx  discard-dialog.tsx  switch.tsx
    form/                      form fields shared by the modules
  features/<module>/           one folder per module (overview, orders, inventory, later settlements...)
    components/                one component per file
    api/                       one TanStack Query hook per operation:
                               use-<x>-list.ts, use-<x>.ts, use-create-<x>.ts, use-update-<x>.ts, use-delete-<x>.ts
    schemas/                   zod schema per entity (forms)
  lib/
    forms/                     use-leave-guard, use-snapshot, draft, server-errors (field messages of the backend)
    opening-hours/calendar.ts  open now / opens when, always in Indian time
    nav/is-active.ts           which nav link is the current page
    security/headers.ts        security headers + request id (used by proxy.ts)
    auth/                      config (cookies, AUTH_MODE), session (cookies, requireVendorUser, requirePermission),
                               guard (proxy rules), permissions, adapters mock | laravel, password policy,
                               refresh-once (one refresh for requests at the same time)
    api/                       @kiranamart/api-vendor: backend.ts (server), browser-client.ts, forward-to-backend.ts,
                               mock-backend.ts (AUTH_MODE=mock), api-error, unwrap, session-expired (401 -> refresh),
                               renew-session (refresh without leaving the page)
    catalog/                   photo rules of product requests, send-photo.ts
    registration/              applicant session cookie, page paths, file rules, send-document.ts, open-document.ts
  proxy.ts                     X-Request-Id + security headers; signed-out visitors -> /login?next=
  styles/globals.css           Tailwind + design system CSS only
e2e/                           Playwright smoke tests on the production build
e2e-dev/                       Playwright test against the real dev stack (not CI, see its README)
```

## Adding a module
1. Add it to `src/config/modules.ts` (code, label, summary, href, icon, backend `permission`, section). The sidebar, mobile menu and overview cards pick it up, only for users with that permission.
2. Add the route `src/app/(portal)/<module>/page.tsx` (thin: `await requirePermission('<code>', path)`, `PageHeader` + feature components).
3. Put its code in `src/features/<module>/` (components, api hooks one per operation, schemas).

## Vendor registration (KAN-320)
- **Two sessions, never mixed.** The applicant's token lives in `qc_vnd_app` and opens only `/vendor/v1/partners/application*`; a portal login uses `qc_vnd_at`. `forward-to-backend.ts` picks the cookie from the path. The code check and logout are reachable only through `/api/registration/*`, so the token never gets to the browser.
- **The server decides where it goes on.** `next_step` of the application opens the step; the browser keeps no progress of its own. "Save and continue" sends `complete: true` (the whole step is checked), Back, the stepper and Exit send `complete: false` (kept even if incomplete).
- **One list of details.** `features/onboarding/config/details.ts` says which fields belong to which step and to which item staff can ask about. The steps, "Changes requested", the checks and the mock are built from it. A new field = its name there, its rule in `schemas/details.ts`, its input in `components/detail-input.tsx`.
- **Files go through our server:** browser -> `POST /api/registration/files` -> signed link -> private bucket -> backend check. So the bucket needs no CORS rules (Oracle has no such setting for a bucket, KAN-324) and the progress bar shows the real upload. "View" asks for a new 5-minute link each time.

## Business profile, locations and map (KAN-321)
- **The backend decides what a role sees.** `profile.view`, `locations.view` and `locations.switch` = owner and manager, `profile.manage` and `locations.manage` = owner. Owner and bank account are null for a manager.
- **One location form** (`features/locations/components/location-form.tsx`, `hooks/use-location-form.ts`) for add and edit. It always sends the whole form plus `version`; a version conflict locks the form until Reload. Address and pin are enough to save, hours and area can follow (`status: setup`).
- **A question before orders are affected:** `lib/save-warning.ts` asks before a smaller area, a moved pin or hours that stop orders now. The hours rules live in `lib/opening-hours/`, not in the components.
- **Screens never import a map library.** They use the adapter from `features/maps` (`ShopMap`, `AreaMap`, `places`). `MAP_PROVIDER`: `none` = type latitude and longitude, `fake` = drawn test map (not in production), `google` = Google Maps. Another map = one more adapter.
- **Two Google keys (KAN-325).** The browser key only draws the map and is public (limited to our website). The address search runs on our server (`POST /api/places/search`, then `/api/places/details` for the picked line; `src/lib/places/google`) with the secret server key: signed in, `locations.manage`, at most 60 searches and 20 details a minute per user. One search uses one session token from the first letter to the pick, because Google bills per session. No server key = no search box, the pin is tapped or dragged. No browser key, or the map doesn't load = the position is typed.
- Vendors with stock in our dark stores (`delivery_mode: dark_store_stock`) have no hours, area, switch or map.

## Products and product requests (KAN-377)
- **One listing = one pack size at one location.** The backend says if it is `live`, `paused`, `to_finish` or `stopped`; `my-products/lib/status.ts` only puts it into words. Our own switch works on live and paused ones. A new listing stays `to_finish` until it has a price and was counted.
- **Bulk calls answer `done` and `failed`.** Always show both (`my-products/lib/results.ts`). Removing one product uses the bulk call too, because it can cover other locations.
- **The address holds the state** of the lists (`shared/hooks/use-url-state.ts`): search, category, tab, page, and the open add panel (`?add=`), so Back and a shared link work. The picked location is also kept in the browser.
- **Check first, then the form.** `/products/requests/new` asks for a barcode or name and shows what we have (`requests/components/check-answer.tsx`). The form opens with `?name=` or `?barcode=`, or with a draft.
- **One request form** for new and Send again. The rules are the backend's (KAN-371): questions for food only, no label and barcode for loose items, no location for stock in our dark stores. `toBody` leaves out what is not asked, because the backend refuses it.
- **Photos upload as soon as they are picked** (`requests/hooks/use-photo-uploads.ts`): browser -> `POST /api/catalog/photos` -> signed link -> bucket -> backend check, like the KYC files (`lib/api/signed-upload.ts` is shared). The request only names their ids. Sending the same photos twice gives the same request, so trying again is safe.
- **Drafts** (`lib/forms/draft.ts`) stay in this browser for 7 days, one per person, and are removed on sending and on sign out. Photos nobody sends are deleted by the backend after 7 days.
- Stock in our dark stores: no location anywhere on these screens.
- The add button says what is missing: a size nobody added yet, or only a location (`catalog/lib/add-label.ts`, KAN-383).

## Prices (KAN-445)
- `src/features/pricing`, one page `/prices`: every pack size the vendor sells at one location (or in the city, for stock in our dark stores), changed right in the list. Permissions `prices.view` / `prices.manage` (owner, manager).
- **Rupees become paise only in `schemas/rupees.ts`** (`toRupeeText` goes the other way). State and requests hold integer paise with GST. Never do math with the typed text.
- What is typed lives in `hooks/use-price-edits.ts`, not in the rows, so search, tabs and pages lose nothing. Another location or page asks first (`useLeaveGuard` with `isSafe`).
- `schemas/price.ts` checks above MRP and below the lowest allowed price (`lowest_price_paise` of the backend) while typing. The backend checks again and answers **per price** (`done`, `failed`): good ones are saved, the others keep their text and the reason.
- Each price is sent with its `version`. `PRICE_VERSION_CONFLICT` = a colleague was faster: the row is loaded again and the vendor decides.
- More than 50% away from the price of now is asked once (`unusual-dialog.tsx`), then sent with `confirm_unusual`.
- Panels live in the address: `?history=<listing>`, `?mrp=<listing>`; one product: `?listing=` (`pricePath()`).
- MRP is never changed by a vendor. A higher printed MRP is a request with a photo, which goes through `/api/catalog/photos`.

## Stock (KAN-506)
- `src/features/inventory`, one folder per screen: `stock` (`/inventory`), `low-stock`, `stock-files` (`/inventory/files`), and `shared`. Permissions `inventory.view` / `inventory.manage` (owner, manager). Packers have neither, so they get 403.
- **Three numbers:** on the shelf (typed by the vendor), in orders (promised), to sell (the difference, 0 while marked sold out). The backend works out the status; never compute it here.
- What is typed lives in `stock/hooks/use-count-edits.ts`, not in the rows, so search, tabs and pages lose nothing. Each number is sent with the one it was typed over (`seen_on_hand`); the answer is **per number** (`done`, `failed`). More than 500 on top is asked once, then sent with `confirm_unusual`.
- **Sold out switch** works at once with Undo in the message. The number stays. A new number never switches it on again.
- New goods are sent with an `idempotency_key`, so a second click or a retry adds them only once.
- Panels live in the address and work on every stock screen: `?add=`, `?level=`, `?orders=`, `?history=` (`shared/components/stock-panels.tsx`), `?levels=1` on Low stock. One product: `?listing=` (`stockPath()`).
- Goods in our dark stores (`delivery_mode: dark_store_stock`): only to look at, per store; the low stock level is the vendor's own. No files.
- **Files:** the browser reads the CSV first (`src/lib/inventory/stock-files.ts`: columns, rows, which location), then browser -> `/api/inventory/stock-files` -> bucket -> check. `/inventory/files/SF-000012` is check, saving and result in one page; it asks again every 3 s while the backend works. After one hour a check has to be done again. What a state means is only in `stock-files/lib/file-state.ts`.

## Session renewal (KAN-383)
- **A refresh token works once.** Pages, tabs and uploads that find the 15 min token ended at the same moment share one refresh through `refreshOnce` (kept 30 s in the memory of this server). More than one replica needs a shared store first, for example Redis.
- **Only a refused token (401, 403) signs out.** When the backend is down or says "too many requests", the cookies stay and the page shows `error.tsx`. `getCurrentVendorUser()` returns null in that case; `requireVendorUser()` throws.
- **Uploads renew the session themselves** (`renewSession`, then the file once more), because a redirect would lose the form.

## SOLID in practice
- **One reason to change per file:** a page only composes, a component only renders, a hook only calls the API for one operation, `modules.ts` only lists modules.
- **Create and edit share one form component** (e.g. `stock-form.tsx`), fed by `use-create-x.ts` or `use-update-x.ts`. Validation lives once in `schemas/`.
- **Open/closed:** a new module is a registry entry + a folder; the shell does not change.
- **Depend on the contract:** data comes from the typed `@kiranamart/api-vendor` client. A vendor id is never sent from the browser; the backend scopes data to the logged-in vendor.

## Runtime config (one image for all environments)
`SITE_URL`, `APP_ENV`, `MAP_PROVIDER` and `GOOGLE_MAPS_*` are read per request (`connection()`), not at build time.

## Docker
Multi-stage build (`deps`, `build`, `run`). The run stage is `node:22-alpine` with Next `standalone`, runs as the `node` user on port 3000, `HEALTHCHECK` on `/api/health`. The GitHub Packages token is passed only as a BuildKit secret: `--secret id=npmrc,src=$HOME/.npmrc`.
