# Dev end-to-end tests: vendor login and staff (KAN-175), registration (KAN-324), locations (KAN-325), products (KAN-383), prices (KAN-449)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://vendor.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/vendor/v1`.
Not part of CI: the staff test creates two new test stores with `php artisan identity:create-vendor-owner` in the API pod
and reads the set-password / reset links from the backend logs (`SMS_DRIVER=log`, `MAIL_MAILER=log`), all with
kubectl. Only the products and prices tests need an account: a staff login of the admin web. Test data: mobiles `6xxxxxxxxx`, emails `e2e-...@kiranamart.test`.

`vendor-staff.spec.ts` covers: owner sets a password from the invite and logs in (httpOnly cookies, silent refresh); owner adds a packer,
the packer logs in, has no Staff menu and gets 403 on the staff pages and the staff API; store B can't find, open or
change store A's staff (404); forgot password by SMS **and email**, link works once; a deactivated packer is signed
out at once.

`vendor-registration.spec.ts` covers: a new shop confirms its mobile with the SMS code (a wrong one first), fills in the
steps, uploads five KYC files, sends its bank account (format check only), submits, sees the status, and finds it again
with a new code. It also proves that the files are private: they are in the bucket, open with a signed link of 5 minutes,
and not without the signature. One file is 4.9 MB, so a size limit on the way would show up.

`vendor-locations.spec.ts` covers: a new approved vendor signs in, sees its profile (bank account masked) and changes the
shop phone; adds a first location; adds a **second location with a radius**, and the customer check
`POST /customer/v1/stores/serviceability/check` returns it just inside the radius and not just outside; a larger radius
and a moved pin count at once; both areas on one map; a switched-off or removed location is gone. With the Google keys on
dev it also searches an address with Google and checks the pin; without them that one test is skipped, and the others
type the position.

`vendor-listings.spec.ts` covers products across the vendor web **and the admin web**: a new vendor with two locations asks
for a product we do not have, with a 9 MB photo; staff find it in the approval queue and approve it; the vendor gets the
SMS and sells it at the chosen location ("To finish", because it has no price yet and stock comes with KAN-84); a catalog
product is added at the second location; several pages at once after the 15 minute token ended keep the session; a
rejected request is corrected and sent again; staff add it to the product we have as a new size; a request is taken back;
a listing is removed, copied and stopped by us.

`vendor-prices.spec.ts` (KAN-449) covers: a new vendor sets the price of its own product; above the MRP and more than 60% below it are
refused; a change of more than half is asked first; the history; a price saved in another tab is not written over; copy to the
second location. **A second vendor** opens the same addresses and calls the API with the same id, and can neither see nor change
anything. Then a new printed MRP: photo to the private bucket, our staff approve it in the admin web, the vendor gets the SMS and
raises its price. Same needs as `vendor-listings`. Every run leaves two vendors and one hidden product of the first one.

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md)
```bash
pnpm test:e2e:dev                      # all; report: playwright-report-dev/index.html
pnpm test:e2e:dev vendor-registration  # only one file
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://vendor.130-210-93-66.sslip.io` | vendor web to test |
| `E2E_ADMIN_URL` | `https://admin.130-210-93-66.sslip.io` | admin web, for the products and prices tests |
| `E2E_STAFF_IDENTIFIER` | none | staff login that may approve products (platform scope), for the products and prices tests |
| `E2E_STAFF_PASSWORD` | none | its password; never write it in a file |
| `E2E_API_URL` | `https://api.130-210-93-66.sslip.io` | customer API for the serviceability check |
| `E2E_ARTISAN_CMD` | `kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan` | runs artisan on the backend |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

The registration test needs the private bucket on dev (KAN-322, qc-gitops docs/kyc-files.md). It waits 30 seconds once, for
the second code, and uses 2 of the 20 codes per IP per hour. Every run leaves one submitted application "Test Vendor ..."
in "Test City Vendors" (Coming soon, at sea; the test makes the city if it is missing). Reject it in the admin web if it is in the way.

The locations test makes its vendor with `artisan tinker` (approved, without KYC files) in its own "Test City Locations"
(Kavaratti, Lakshadweep). That city is Live only while the test runs and goes back to Coming soon at the end. If a run is
killed half way, set it to Coming soon in the admin web, or run the test again. Every run leaves one "Test Vendor ..."
without locations and uses one login and one password link.

The products test needs the starter categories (`artisan catalog:seed-categories`), `CATALOG_MEDIA_DISK=media`, a worker
on the queue `media` and `SMS_DRIVER=log`. Every run leaves one hidden product with its photos, its requests, one "Test Vendor ..."
with two locations in "Test City Locations", and once the tax class "Request Test Tax". Customers see none of it.
Wait a minute before you run it again: a staff user has 120 calls a minute.

Limits of the staff test: one run uses 6 of the 20 password-link requests per IP per hour, so at most 3 runs an hour.
The test needs `MAIL_MAILER=log`: with Brevo on, run it against a local backend.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `VENDOR_INVITE_URL=http://localhost:3300/set-password`,
`VENDOR_PASSWORD_RESET_URL=http://localhost:3300/reset-password`) and the vendor web started on port 3300 with
`AUTH_MODE=laravel VENDOR_API_URL=http://127.0.0.1:8001`. The registration test also needs `VENDOR_DOCUMENTS_DISK=media` with
an S3 test server, for example `moto_server -p 5055` (`MEDIA_ENDPOINT=http://127.0.0.1:5055`, any key, bucket made first):
`E2E_BASE_URL=http://localhost:3300 E2E_API_URL=http://127.0.0.1:8001 E2E_ARTISAN_CMD='php ../qc-backend/artisan' E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`

The products test also needs `CATALOG_MEDIA_DISK=media`, `php artisan horizon` (or a worker on the queue `media`) and the admin web
on port 3000 with `AUTH_MODE=laravel ADMIN_API_URL=http://127.0.0.1:8001`; add `E2E_ADMIN_URL=http://localhost:3000`.
