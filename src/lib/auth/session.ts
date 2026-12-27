// Server-side session helpers (KAN-169). Cookies are httpOnly, so JavaScript in the browser can
// never read the tokens (nothing goes to localStorage).
import { cookies } from 'next/headers';
import { forbidden, redirect } from 'next/navigation';
import type { NextRequest, NextResponse } from 'next/server';
import { cache } from 'react';
import { getAuthAdapter } from './adapters';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REMEMBER_COOKIE,
  SESSION_FLAG_COOKIE
} from './config';
import { can } from './permissions';
import type { AuthTokens, VendorUser } from './types';

const baseCookie = {
  httpOnly: true,
  // Browsers accept Secure cookies on http://localhost, so this stays on everywhere.
  secure: true,
  sameSite: 'lax' as const
};

/**
 * Without "Remember me" the refresh cookie lives only until the browser closes (and the backend
 * ends the session after 8 h idle); with it, until the refresh token expires (30 days).
 */
export function setSessionCookies(res: NextResponse, tokens: AuthTokens, remember: boolean): void {
  const now = Math.floor(Date.now() / 1000);
  const keep = remember ? { maxAge: Math.max(0, tokens.refreshExpiresAt - now) } : {};
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    path: '/',
    maxAge: Math.max(0, tokens.accessExpiresAt - now)
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    path: REFRESH_COOKIE_PATH,
    ...keep
  });
  res.cookies.set(SESSION_FLAG_COOKIE, '1', { ...baseCookie, path: '/', ...keep });
  if (remember) {
    res.cookies.set(REMEMBER_COOKIE, '1', { ...baseCookie, path: REFRESH_COOKIE_PATH, ...keep });
  } else {
    res.cookies.set(REMEMBER_COOKIE, '', { ...baseCookie, path: REFRESH_COOKIE_PATH, maxAge: 0 });
  }
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, '', { ...baseCookie, path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { ...baseCookie, path: REFRESH_COOKIE_PATH, maxAge: 0 });
  res.cookies.set(REMEMBER_COOKIE, '', { ...baseCookie, path: REFRESH_COOKIE_PATH, maxAge: 0 });
  res.cookies.set(SESSION_FLAG_COOKIE, '', { ...baseCookie, path: '/', maxAge: 0 });
}

/** The signed-in vendor user for this request (asked once per request), or null when signed out. */
const findVendorUser = cache(async (): Promise<VendorUser | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return token ? getAuthAdapter().me(token) : null;
});

/** The same for the sign-in page and our own routes: null also when the backend can't tell. */
export async function getCurrentVendorUser(): Promise<VendorUser | null> {
  try {
    return await findVendorUser();
  } catch {
    return null;
  }
}

/**
 * Portal pages: the user, or a redirect to /login?next=<this page>. When the backend is down or
 * refuses for now (too many calls), the user is still signed in: src/app/error.tsx (KAN-383).
 */
export async function requireVendorUser(path = '/'): Promise<VendorUser> {
  const user = await findVendorUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}&reason=expired`);
  return user;
}

/** A page only some roles may open: 403 page for the others (the menu hides it already). */
export async function requirePermission(permission: string, path: string): Promise<VendorUser> {
  const user = await requireVendorUser(path);
  if (!can(user, permission)) forbidden();
  return user;
}

/**
 * Basic CSRF guard for state-changing auth endpoints: the request must come from this origin and
 * carry JSON (a cross-site HTML form can do neither). The Origin is compared with the host the
 * browser used (Host, or X-Forwarded-Host behind an ingress), not req.nextUrl: in Docker Next
 * sees http://0.0.0.0:3000 (same rule as qc-admin-web).
 */
export function isSameOriginJson(req: NextRequest | Request): boolean {
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return false;
  return isSameOrigin(req);
}

export function isSameOrigin(req: NextRequest | Request): boolean {
  const origin = req.headers.get('origin');
  const forwarded = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwarded || req.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
