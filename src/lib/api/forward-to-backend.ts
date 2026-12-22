// Server side of the browser client (KAN-169): forwards /api/backend/vendor/v1/<path> to
// VENDOR_API_URL/vendor/v1/<path> with the access token from the httpOnly cookie. Only the
// /vendor/v1 group is reachable, and only safe headers go in either direction. With
// AUTH_MODE=mock the in-memory mock backend answers instead (no qc-backend needed).
import { getAuthMode } from '@/lib/auth/config';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { forwardedHeadersFrom } from '@/lib/auth/forwarded-headers';
import { APPLICATION_COOKIE } from '@/lib/registration/session';
import { vendorApiBaseUrl } from './backend';
import { mockBackend } from './mock-backend';
import { mockRegistration } from './mock-registration';
import { problem } from './problem';

type Env = Record<string, string | undefined>;

const REQUEST_HEADERS = ['accept', 'content-type', 'accept-language', 'idempotency-key'];
const RESPONSE_HEADERS = [
  'content-type',
  'x-request-id',
  'retry-after',
  'x-ratelimit-limit',
  'x-ratelimit-remaining'
];
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const BODYLESS = new Set(['GET', 'HEAD']);

/** Vendor registration (KAN-320): these two need no login. */
const PUBLIC_CALLS = new Set(['GET stores/cities', 'POST partners/registration/otp/request']);

/** Which httpOnly cookie holds the token for this path; null = no login needed. */
function cookieFor(method: string, path: string): string | null {
  if (PUBLIC_CALLS.has(`${method} ${path}`)) return null;
  // The applicant's own session: it opens only this application, never the portal.
  if (/^partners\/(application|registration)(\/|$)/.test(path)) return APPLICATION_COOKIE;
  return ACCESS_COOKIE;
}

export interface ForwardOptions {
  env?: Env;
  fetch?: typeof fetch;
  /** X-Request-Id set by src/proxy.ts, so one id follows the call into the backend. */
  requestId?: string;
  /**
   * Our own route handlers only (src/app/api/registration): the code check answers with a token,
   * which must go into a cookie and never to the browser.
   */
  registrationSession?: boolean;
}

export async function forwardToBackend(
  req: Request,
  segments: string[],
  options: ForwardOptions = {}
): Promise<Response> {
  // The client's baseUrl is /api/backend/vendor/v1, so the path must start with vendor/v1.
  // Each segment must be a plain name: no "." or ".." that could climb out of /vendor/v1.
  const [group, version, ...rest] = segments;
  const safe = rest.every((s) => SAFE_SEGMENT.test(s) && s !== '.' && s !== '..');
  if (group !== 'vendor' || version !== 'v1' || rest.length === 0 || !safe) {
    return problem(404, 'NOT_FOUND', 'Not found.');
  }
  const path = rest.join('/');
  const cookie = cookieFor(req.method, path);
  const startsSession = path === 'partners/registration/otp/verify';
  if (cookie && path.startsWith('partners/registration/') && !options.registrationSession) {
    return problem(404, 'NOT_FOUND', 'Not found.');
  }
  const token = cookie ? readCookie(req.headers.get('cookie'), cookie) : undefined;
  if (cookie && !token && !startsSession) {
    return problem(401, 'UNAUTHENTICATED', 'Your session has ended. Please sign in again.');
  }
  const requestId = options.requestId ?? req.headers.get('x-request-id');

  if (getAuthMode(options.env ?? process.env) === 'mock') {
    const id = requestId ?? crypto.randomUUID();
    return cookie === ACCESS_COOKIE
      ? mockBackend(req, rest, token ?? '', id)
      : mockRegistration(req, rest, token, id);
  }

  const url = new URL(`${vendorApiBaseUrl(options.env)}/${path}`);
  url.search = new URL(req.url).search;

  const headers = new Headers({ Accept: 'application/json' });
  for (const name of REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Browser IP and device (KAN-175), else the backend sees this pod and "node" for every vendor.
  for (const [name, value] of Object.entries(forwardedHeadersFrom(req.headers))) {
    headers.set(name, value);
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (requestId) headers.set('X-Request-Id', requestId);

  let upstream: Response;
  try {
    upstream = await (options.fetch ?? fetch)(url, {
      method: req.method,
      headers,
      body: BODYLESS.has(req.method) ? undefined : await req.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual'
    });
  } catch {
    return problem(502, 'BACKEND_UNAVAILABLE', 'The backend is not reachable right now.', {
      requestId
    });
  }

  const out = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

function readCookie(header: string | null, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name && value.length) return decodeURIComponent(value.join('='));
  }
  return undefined;
}
