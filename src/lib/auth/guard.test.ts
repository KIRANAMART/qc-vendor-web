import { describe, expect, it } from 'vitest';
import { authRedirectFor, isPublicPage } from './guard';

const page = (pathname: string, extra: Partial<Parameters<typeof authRedirectFor>[0]> = {}) =>
  authRedirectFor({
    pathname,
    search: '',
    method: 'GET',
    hasAccessToken: false,
    hasSessionFlag: false,
    hasApplicationSession: false,
    ...extra
  });

describe('authRedirectFor', () => {
  it('opens the registration start to everyone, the steps only with a registration session', () => {
    expect(page('/register')).toBeNull();
    expect(page('/register/bank')).toBe('/register?next=%2Fregister%2Fbank');
    expect(page('/application')).toBe('/register?next=%2Fapplication');
    const signedIn = { hasApplicationSession: true };
    expect(page('/register/bank', signedIn)).toBeNull();
    expect(page('/application', signedIn)).toBeNull();
  });

  it('sends an applicant who is still signed in from the start to the application', () => {
    const signedIn = { hasApplicationSession: true };
    expect(page('/register', signedIn)).toBe('/application');
    // The session ended or the vendor left: no loop.
    expect(page('/register', { ...signedIn, search: '?reason=ended' })).toBeNull();
  });

  it('never opens the portal with a registration session', () => {
    expect(page('/orders', { hasApplicationSession: true })).toBe('/login?next=%2Forders');
  });

  it('sends a signed-out visitor of any portal page to /login with next', () => {
    expect(page('/')).toBe('/login');
    expect(page('/staff', { search: '?q=vi' })).toBe('/login?next=%2Fstaff%3Fq%3Dvi');
    expect(page('/orders')).toBe('/login?next=%2Forders');
  });

  it('refreshes first when the access token ran out but the session flag is there', () => {
    expect(page('/staff', { hasSessionFlag: true })).toBe('/api/auth/refresh?next=%2Fstaff');
  });

  it('lets signed-in users, sign-in screens and API calls through', () => {
    expect(page('/staff', { hasAccessToken: true })).toBeNull();
    for (const p of ['/login', '/forgot-password', '/reset-password', '/set-password']) {
      expect(page(p)).toBeNull();
    }
    expect(page('/api/backend/vendor/v1/access/staff')).toBeNull();
    expect(page('/staff', { method: 'POST' })).toBeNull();
  });

  it('only exact sign-in paths are public', () => {
    expect(isPublicPage('/login')).toBe(true);
    expect(isPublicPage('/loginx')).toBe(false);
    expect(isPublicPage('/staff')).toBe(false);
  });
});
