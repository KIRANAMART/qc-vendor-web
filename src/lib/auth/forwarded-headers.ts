// KAN-175: headers the vendor portal passes on when it calls the backend for a browser (same rule as
// qc-admin-web KAN-170/173 and qc-customer-web KAN-174). The backend sees the vendor web pod (through
// Kong) as its client, so without these every store would share one IP: the per-IP limits (20 logins a
// minute, 20 password links an hour) would block all vendors together, and sessions and the audit log
// would show the pod's IP and "node" instead of the person's device.
// The backend trusts X-Forwarded-For only from the cluster network (TRUSTED_PROXIES, KAN-170).
import { headers } from 'next/headers';

const IP = /^[0-9a-fA-F:.]{2,45}$/;

/**
 * Browser IP: the LAST X-Forwarded-For entry, the one our ingress (Traefik) added. Earlier entries
 * come from the client and could be made up to dodge the login limits.
 */
export function browserIp(incoming: Headers): string | null {
  const hops = (incoming.get('x-forwarded-for') ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  const ip = hops.at(-1) ?? incoming.get('x-real-ip')?.trim();
  return ip && IP.test(ip) ? ip : null;
}

/** X-Forwarded-For (browser IP), User-Agent and X-Request-Id of the request being handled, if any. */
export function forwardedHeadersFrom(incoming: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const ip = browserIp(incoming);
  if (ip) out['X-Forwarded-For'] = ip;
  const userAgent = incoming.get('user-agent');
  if (userAgent) out['User-Agent'] = userAgent.slice(0, 255);
  const requestId = incoming.get('x-request-id');
  if (requestId) out['X-Request-Id'] = requestId;
  return out;
}

/** Same, read from the current route handler / server component request. */
export async function currentForwardedHeaders(): Promise<Record<string, string>> {
  try {
    return forwardedHeadersFrom(await headers());
  } catch {
    // Outside a request (unit tests, build time): nothing to forward.
    return {};
  }
}
