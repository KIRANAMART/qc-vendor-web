// Typed /vendor/v1 client for client components (KAN-169, same pattern as qc-admin-web KAN-58).
// It calls this app's proxy route /api/backend/vendor/v1/..., which adds the access token from
// the httpOnly cookie on the server, so the browser gets full types but never sees a token or
// the backend URL. Server code uses createBackendClient() from ./backend instead.
import { createVendorApiClient, type VendorApiClient } from '@kiranamart/api-vendor';

export const BROWSER_API_BASE = '/api/backend/vendor/v1';

let client: VendorApiClient | undefined;

export function browserApi(): VendorApiClient {
  // Absolute URL on the current origin (fetch's Request needs one outside a real browser too).
  const baseUrl =
    typeof window === 'undefined'
      ? BROWSER_API_BASE
      : new URL(BROWSER_API_BASE, window.location.origin).toString();
  // Look up fetch per call (not once at creation), so wrappers and test stubs are honoured.
  client ??= createVendorApiClient({ baseUrl, fetch: (request) => globalThis.fetch(request) });
  return client;
}
