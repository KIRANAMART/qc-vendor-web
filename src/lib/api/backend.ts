// Typed client for the backend /vendor/v1 API (KAN-46). Types come from @kiranamart/api-vendor,
// generated from qc-backend's openapi/vendor-v1.json: never write backend types or fetch calls by hand.
// Server-side only (route handlers, server components): VENDOR_API_URL is not exposed to the browser.
import { createVendorApiClient, type VendorApiClient } from '@kiranamart/api-vendor';

type Env = Record<string, string | undefined>;

/** http://localhost:8001 + /vendor/v1, without a trailing slash. */
export function vendorApiBaseUrl(env: Env = process.env): string {
  const host = (env.VENDOR_API_URL ?? 'http://localhost:8001').replace(/\/+$/, '');
  return `${host}/vendor/v1`;
}

export function createBackendClient(
  options: { env?: Env; fetch?: (request: Request) => Promise<Response> } = {}
): VendorApiClient {
  return createVendorApiClient({
    baseUrl: vendorApiBaseUrl(options.env),
    ...(options.fetch ? { fetch: options.fetch } : {})
  });
}
