// Page-level auth decisions for proxy.ts (KAN-169), kept pure so they are unit tested.
// The whole portal is private: every page needs a signed-in vendor user except these.
import { APPLICATION_PATH, REGISTER_PATH, isRegistrationPage } from '@/lib/registration/pages';

/** Sign-in screens (the login page itself sends a signed-in user on to the portal). */
export const PUBLIC_PAGES = [
  '/login',
  '/forgot-password',
  '/reset-password',
  '/set-password'
] as const;

const matches = (pathname: string, prefixes: readonly string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const isPublicPage = (pathname: string) => matches(pathname, PUBLIC_PAGES);

export interface GuardInput {
  pathname: string;
  /** "?a=b" or "". */
  search: string;
  method: string;
  hasAccessToken: boolean;
  hasSessionFlag: boolean;
  /** Vendor registration (KAN-320): a separate session that opens only the own application. */
  hasApplicationSession: boolean;
}

/** Where to send a page request instead, or null to let it through. */
export function authRedirectFor(input: GuardInput): string | null {
  const { pathname, search, method, hasAccessToken, hasSessionFlag, hasApplicationSession } = input;
  // API routes answer for themselves (401 JSON), the browser never follows a redirect there.
  if (method !== 'GET' || pathname.startsWith('/api/')) return null;
  const here = `${pathname}${search}`;
  if (isPublicPage(pathname)) return null;
  if (isRegistrationPage(pathname)) {
    // The start page is public; the steps and the status page need the mobile code first.
    if (pathname !== REGISTER_PATH) {
      return hasApplicationSession ? null : `${REGISTER_PATH}?next=${encodeURIComponent(pathname)}`;
    }
    // Still signed in here: straight on. ?reason= means that session is over.
    return hasApplicationSession && !new URLSearchParams(search).has('reason')
      ? APPLICATION_PATH
      : null;
  }
  // Access token ran out (15 min) but the session lives: refresh, then come back here.
  if (!hasAccessToken && hasSessionFlag) {
    return `/api/auth/refresh?next=${encodeURIComponent(here)}`;
  }
  if (!hasAccessToken) {
    return here === '/' ? '/login' : `/login?next=${encodeURIComponent(here)}`;
  }
  return null;
}
