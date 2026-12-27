// Token refresh (KAN-169). The refresh cookie only reaches /api/auth/*.
// - GET  /api/auth/refresh?next=/staff  used by the proxy (expired 15 min access token on a page
//   load) and by client code after a 401: rotates the tokens and goes back to `next` (the
//   proxy then sends a signed-out visitor to /login).
// - POST /api/auth/refresh               the same for fetch callers: 204, or 401 + cookies cleared.
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { REFRESH_COOKIE, REMEMBER_COOKIE, safeNextPath } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { refreshOnce } from '@/lib/auth/refresh-once';
import { authErrorResponse, crossSite } from '@/lib/auth/route';
import { clearSessionCookies, isSameOriginJson, setSessionCookies } from '@/lib/auth/session';
import type { AuthTokens } from '@/lib/auth/types';

async function refreshTokens(): Promise<{ tokens: AuthTokens; remember: boolean } | AuthError> {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return new AuthError('INVALID_REFRESH_TOKEN', {
      message: 'Your session has ended. Sign in again.'
    });
  }
  try {
    const { tokens } = await refreshOnce(refreshToken, (token) => getAuthAdapter().refresh(token));
    return { tokens, remember: jar.has(REMEMBER_COOKIE) };
  } catch (e) {
    return e instanceof AuthError ? e : new AuthError('SERVER_ERROR');
  }
}

/** A refused token ends the session; an outage or too many calls keep it for the next try. */
const endsSession = ({ status }: AuthError) => status === 401 || status === 403;

export async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get('next'));
  const result = await refreshTokens();
  if (result instanceof AuthError && !endsSession(result)) {
    // Backend down: show the login page with a message instead of a redirect loop.
    const to = `/login?next=${encodeURIComponent(next)}&reason=unavailable`;
    return new NextResponse(null, { status: 303, headers: { Location: to } });
  }
  // Relative Location: inside Docker req.url is http://0.0.0.0:3000, not the browser's URL.
  const res = new NextResponse(null, { status: 303, headers: { Location: next } });
  if (result instanceof AuthError) clearSessionCookies(res);
  else setSessionCookies(res, result.tokens, result.remember);
  return res;
}

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) return crossSite();
  const result = await refreshTokens();
  if (result instanceof AuthError) {
    const res = authErrorResponse(result);
    if (endsSession(result)) clearSessionCookies(res);
    return res;
  }
  const res = new NextResponse(null, { status: 204 });
  setSessionCookies(res, result.tokens, result.remember);
  return res;
}
