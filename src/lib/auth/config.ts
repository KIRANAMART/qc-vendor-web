// Vendor auth settings (KAN-169). Read only on the server (route handlers, proxy, server components).

/** Access token (15 min), sent to every page so server components know who is signed in. */
export const ACCESS_COOKIE = 'qc_vnd_at';
/** Refresh token (7 days, or 30 with "Remember me"), only sent to /api/auth/*. */
export const REFRESH_COOKIE = 'qc_vnd_rt';
export const REFRESH_COOKIE_PATH = '/api/auth';
/**
 * "Has a session" flag, no secret inside. Lets the proxy see that an expired access token can be
 * refreshed (the refresh cookie itself never reaches page requests).
 */
export const SESSION_FLAG_COOKIE = 'qc_vnd_s';

export type AuthMode = 'mock' | 'laravel';

type Env = Record<string, string | undefined>;

export function getAuthMode(env: Env = process.env): AuthMode {
  const mode = env.AUTH_MODE ?? 'mock';
  if (mode !== 'mock' && mode !== 'laravel') {
    throw new Error(`AUTH_MODE must be "mock" or "laravel", got "${mode}"`);
  }
  if (mode === 'mock' && env.APP_ENV === 'production') {
    throw new Error('AUTH_MODE=mock is not allowed when APP_ENV=production');
  }
  return mode;
}

/** Only allow redirects back into this portal (blocks open redirects like ?next=https://evil.com). */
export function safeNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return fallback;
  }
  return next;
}

/** "Remember me" was ticked: refreshed cookies keep their 30-day lifetime. Only sent to /api/auth/*. */
export const REMEMBER_COOKIE = 'qc_vnd_rm';
