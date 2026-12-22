# Dev end-to-end tests: vendor login and staff (KAN-175), registration (KAN-324)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://vendor.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/vendor/v1`.
Not part of CI: the staff test creates two new test stores with `php artisan identity:create-vendor-owner` in the API pod
and reads the set-password / reset links from the backend logs (`SMS_DRIVER=log`, `MAIL_MAILER=log`), all with
kubectl. No accounts or passwords needed. Test data: mobiles `6xxxxxxxxx`, emails `e2e-...@kiranamart.test`.

`vendor-staff.spec.ts` covers: owner sets a password from the invite and logs in (httpOnly cookies, silent refresh); owner adds a packer,
the packer logs in, has no Staff menu and gets 403 on the staff pages and the staff API; store B can't find, open or
change store A's staff (404); forgot password by SMS **and email**, link works once; a deactivated packer is signed
out at once.

`vendor-registration.spec.ts` covers: a new shop confirms its mobile with the SMS code (a wrong one first), fills in the
steps, uploads five KYC files, sends its bank account (format check only), submits, sees the status, and finds it again
with a new code. It also proves that the files are private: they are in the bucket, open with a signed link of 5 minutes,
and not without the signature. One file is 4.9 MB, so a size limit on the way would show up.

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md)
```bash
pnpm test:e2e:dev                      # all; report: playwright-report-dev/index.html
pnpm test:e2e:dev vendor-registration  # only one file
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://vendor.130-210-93-66.sslip.io` | vendor web to test |
| `E2E_ARTISAN_CMD` | `kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan` | runs artisan on the backend |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

The registration test needs the private bucket on dev (KAN-322, qc-gitops docs/kyc-files.md). It waits 30 seconds once, for
the second code, and uses 2 of the 20 codes per IP per hour. Every run leaves one submitted application "Test Vendor ..."
in "Test City Vendors" (Coming soon, at sea; the test makes the city if it is missing). Reject it in the admin web if it is in the way.

Limits of the staff test: one run uses 6 of the 20 password-link requests per IP per hour, so at most 3 runs an hour.
The test needs `MAIL_MAILER=log`: with Brevo on, run it against a local backend.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `VENDOR_INVITE_URL=http://localhost:3300/set-password`,
`VENDOR_PASSWORD_RESET_URL=http://localhost:3300/reset-password`) and the vendor web started on port 3300 with
`AUTH_MODE=laravel VENDOR_API_URL=http://127.0.0.1:8001`. The registration test also needs `VENDOR_DOCUMENTS_DISK=media` with
an S3 test server, for example `moto_server -p 5055` (`MEDIA_ENDPOINT=http://127.0.0.1:5055`, any key, bucket made first):
`E2E_BASE_URL=http://localhost:3300 E2E_ARTISAN_CMD='php ../qc-backend/artisan' E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
