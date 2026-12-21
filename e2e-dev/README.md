# Dev end-to-end test: vendor login and staff (KAN-175)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://vendor.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/vendor/v1`.
Not part of CI: it creates two new test stores with `php artisan identity:create-vendor-owner` in the API pod
and reads the set-password / reset links from the backend logs (`SMS_DRIVER=log`, `MAIL_MAILER=log`), all with
kubectl. No accounts or passwords needed. Test data: mobiles `6xxxxxxxxx`, emails `e2e-...@kiranamart.test`.

Covers: owner sets a password from the invite and logs in (httpOnly cookies, silent refresh); owner adds a packer,
the packer logs in, has no Staff menu and gets 403 on the staff pages and the staff API; store B can't find, open or
change store A's staff (404); forgot password by SMS **and email**, link works once; a deactivated packer is signed
out at once.

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md)
```bash
pnpm test:e2e:dev            # report: playwright-report-dev/index.html
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://vendor.130-210-93-66.sslip.io` | vendor web to test |
| `E2E_ARTISAN_CMD` | `kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan` | runs artisan on the backend |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

Limits: one run uses 6 of the 20 password-link requests per IP per hour, so at most 3 runs an hour.
The test needs `MAIL_MAILER=log`: with Brevo on, run it against a local backend.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `VENDOR_INVITE_URL=http://localhost:3300/set-password`,
`VENDOR_PASSWORD_RESET_URL=http://localhost:3300/reset-password`) and the vendor web started on port 3300 with
`AUTH_MODE=laravel VENDOR_API_URL=http://127.0.0.1:8001`:
`E2E_BASE_URL=http://localhost:3300 E2E_ARTISAN_CMD='php ../qc-backend/artisan' E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
