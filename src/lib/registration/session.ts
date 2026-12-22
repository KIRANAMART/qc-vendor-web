// The applicant's session (KAN-320). The backend token (qcvp_...) opens only the applicant's own
// application, never the portal. It lives in an httpOnly cookie; the browser code never sees it.
import type { NextResponse } from 'next/server';

export const APPLICATION_COOKIE = 'qc_vnd_app';

const cookie = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' };

/** Kept until the session's last day; the backend ends it earlier, after 8 hours without a request. */
export function setApplicationCookie(res: NextResponse, token: string, expiresAt: string): void {
  const seconds = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000);
  res.cookies.set(APPLICATION_COOKIE, token, { ...cookie, maxAge: Math.max(0, seconds) });
}

export function clearApplicationCookie(res: NextResponse): void {
  res.cookies.set(APPLICATION_COOKIE, '', { ...cookie, maxAge: 0 });
}
