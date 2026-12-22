// A 401 from the backend proxy means the 15 min access token ran out (or the session ended).
// Go through the refresh route and back to this page; if the session is over, the proxy then
// sends the user to /login?next=<this page>. Screens never add their own 401 handling.
// The registration pages (KAN-320) have their own session without a refresh: ask for a new code.
import { isRegistrationPage } from '@/lib/registration/pages';
import { ApiError } from './api-error';

let leaving = false;

export function handleSessionExpired(error: unknown): void {
  if (!(error instanceof ApiError) || error.status !== 401 || leaving) return;
  if (typeof window === 'undefined') return;
  leaving = true;
  const here = `${window.location.pathname}${window.location.search}`;
  if (isRegistrationPage(window.location.pathname)) {
    window.location.assign(`/register?reason=ended&next=${encodeURIComponent(here)}`);
    return;
  }
  window.location.assign(`/api/auth/refresh?next=${encodeURIComponent(here)}`);
}
